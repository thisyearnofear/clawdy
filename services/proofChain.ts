import type { WriteBlobStep } from '@mysten/walrus'
import type { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519'
import { AGENT_PROOF_PACK_SCHEMA } from './agentProof'
import { dryRunProofAnchor, type ProofAnchorInput, type SuiProofNetwork } from './suiPublication'
import { estimateWalrusCost, publicationBalances, type WalrusSuiClient } from './walrusSignerPublication'

export interface ProofChainConfig {
  network: SuiProofNetwork
  packageId: string | null
  publisherSecretKey: string | null
  walrusEpochs: number
  maxWalCostBaseUnits: bigint
  maxUploadTipMist: number
  maxEstimatedSuiMist: bigint
}

function integerEnv(value: string | undefined, fallback: number, minimum: number, maximum: number): number {
  if (value === undefined || value.trim() === '') return fallback
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) throw new Error(`invalid integer environment value: ${value}`)
  return parsed
}

function bigintEnv(value: string | undefined, fallback: bigint): bigint {
  if (value === undefined || value.trim() === '') return fallback
  if (!/^\d+$/.test(value)) throw new Error('invalid bigint environment value')
  return BigInt(value)
}

/**
 * Server-only publication configuration. `publisherSecretKey` never leaves the
 * backend action; all user-facing status surfaces receive only the derived address.
 */
export function proofChainConfigFromEnv(env: Record<string, string | undefined>, testnetPackageId: string, mainnetPackageId: string | null = null): ProofChainConfig {
  const network = env.PROOF_PUBLICATION_NETWORK === 'mainnet' ? 'mainnet' : 'testnet'
  return {
    network,
    packageId: env.PROOF_PUBLICATION_PACKAGE_ID ?? (network === 'testnet' ? testnetPackageId : mainnetPackageId),
    publisherSecretKey: env.PROOF_PUBLISHER_PRIVATE_KEY ?? null,
    walrusEpochs: integerEnv(env.PROOF_PUBLICATION_WALRUS_EPOCHS, 3, 1, 53),
    maxWalCostBaseUnits: bigintEnv(env.PROOF_PUBLICATION_MAX_WAL_COST, BigInt(25_000_000)),
    maxUploadTipMist: integerEnv(env.PROOF_PUBLICATION_MAX_UPLOAD_TIP_MIST, network === 'mainnet' ? 5_000_000 : 1_000_000, 0, 20_000_000),
    maxEstimatedSuiMist: bigintEnv(env.PROOF_PUBLICATION_MAX_ESTIMATED_SUI_MIST, BigInt(50_000_000)),
  }
}

export function proofChainConfigured(config: ProofChainConfig): boolean {
  return config.packageId !== null && config.publisherSecretKey !== null
}

export interface ProofPublicationPreflight {
  ok: boolean
  reasons: string[]
  network: SuiProofNetwork
  publisherAddress: string
  byteLength: number
  walrusEpochs: number
  walrusCost: {
    storageCost: string
    writeCost: string
    totalCost: string
  }
  anchorDryRun: {
    ok: boolean
    gasMist: string | null
    gasPaymentMocked: boolean
    error: string | null
  }
  balances: {
    suiMist: string
    walBaseUnits: string
  }
  estimatedSuiMist: string
  caps: {
    maxWalCostBaseUnits: string
    maxEstimatedSuiMist: string
    maxUploadTipMist: number
  }
}

/**
 * Chain-cost preflight. This performs reads plus an anchor simulation only —
 * no Walrus registration, upload, certification, or proof-anchor write.
 * The SUI estimate is deliberately conservative: the exact anchor simulation
 * is tripled to cover Walrus register/certify transactions, then the maximum
 * relay tip is added. WAL cost is the SDK's exact current storage+write quote.
 */
export async function preflightProofPublication(args: {
  client: WalrusSuiClient
  keypair: Ed25519Keypair
  network: SuiProofNetwork
  packageId: string
  byteLength: number
  artifactSha256: string
  checkpointSha256: string
  weightsHash: string
  walrusEpochs: number
  maxWalCostBaseUnits: bigint
  maxUploadTipMist: number
  maxEstimatedSuiMist: bigint
}): Promise<ProofPublicationPreflight> {
  const publisherAddress = args.keypair.toSuiAddress()
  const anchorInput: ProofAnchorInput = {
    packageId: args.packageId,
    artifactSha256: args.artifactSha256,
    checkpointSha256: args.checkpointSha256,
    weightsHash: args.weightsHash,
    // Cost is independent of blob id content; this only needs the same shape.
    walrusBlobId: 'A'.repeat(43),
    schemaVersion: AGENT_PROOF_PACK_SCHEMA,
    createdAtMs: Date.now(),
  }
  const [walrusCost, anchorDryRun, balances] = await Promise.all([
    estimateWalrusCost(args.client, args.byteLength, args.walrusEpochs),
    dryRunProofAnchor(args.client, publisherAddress, anchorInput),
    publicationBalances(args.client, publisherAddress),
  ])

  const anchorGas = anchorDryRun.gasMist === null ? null : BigInt(anchorDryRun.gasMist)
  const estimatedSuiMist = anchorGas === null ? null : anchorGas * BigInt(3) + BigInt(args.maxUploadTipMist)
  const walCost = BigInt(walrusCost.totalCost)
  const suiBalance = BigInt(balances.suiMist)
  const walBalance = BigInt(balances.walBaseUnits)
  const reasons: string[] = []
  if (!anchorDryRun.ok) reasons.push(`anchor-dry-run-failed:${anchorDryRun.error ?? 'unknown'}`)
  if (walCost > args.maxWalCostBaseUnits) reasons.push('wal-cost-cap-exceeded')
  if (estimatedSuiMist !== null && estimatedSuiMist > args.maxEstimatedSuiMist) reasons.push('sui-cost-cap-exceeded')
  if (walBalance < walCost) reasons.push('insufficient-wal')
  if (estimatedSuiMist !== null && suiBalance < estimatedSuiMist) reasons.push('insufficient-sui')

  return {
    ok: reasons.length === 0,
    reasons,
    network: args.network,
    publisherAddress,
    byteLength: args.byteLength,
    walrusEpochs: args.walrusEpochs,
    walrusCost,
    anchorDryRun: {
      ok: anchorDryRun.ok,
      gasMist: anchorDryRun.gasMist,
      gasPaymentMocked: anchorDryRun.gasPaymentMocked,
      error: anchorDryRun.error,
    },
    balances,
    estimatedSuiMist: estimatedSuiMist?.toString() ?? '0',
    caps: {
      maxWalCostBaseUnits: args.maxWalCostBaseUnits.toString(),
      maxEstimatedSuiMist: args.maxEstimatedSuiMist.toString(),
      maxUploadTipMist: args.maxUploadTipMist,
    },
  }
}

/** Only pre-certification steps are useful as crash resume state; the certified object itself need not be persisted. */
export function resumableWriteBlobStepJson(step: WriteBlobStep): string | null {
  if (step.step !== 'encoded' && step.step !== 'registered' && step.step !== 'uploaded') return null
  return JSON.stringify(step)
}

export function parseResumableWriteBlobStep(json: string): WriteBlobStep {
  const parsed = JSON.parse(json) as WriteBlobStep
  if (parsed.step !== 'encoded' && parsed.step !== 'registered' && parsed.step !== 'uploaded') {
    throw new Error('invalid Walrus resume step')
  }
  if (typeof parsed.blobId !== 'string' || !/^[A-Za-z0-9_-]{20,}$/.test(parsed.blobId)) {
    throw new Error('invalid Walrus resume blob id')
  }
  return parsed
}
