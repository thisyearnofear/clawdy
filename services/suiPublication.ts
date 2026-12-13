import { SuiGrpcClient } from '@mysten/sui/grpc'
import { Transaction } from '@mysten/sui/transactions'
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519'

export type SuiProofNetwork = 'testnet' | 'mainnet'

export { CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID } from './proofNetworks'

const SHA256_HEX = /^[0-9a-f]{64}$/

export interface ProofAnchorInput {
  packageId: string
  artifactSha256: string
  checkpointSha256: string
  weightsHash: string
  walrusBlobId: string
  schemaVersion: string
  createdAtMs: number
}

export interface ProofAnchorDryRun {
  ok: boolean
  gasMist: string | null
  computationCostMist: string | null
  storageCostMist: string | null
  storageRebateMist: string | null
  gasPaymentMocked: boolean
  error: string | null
}

export function sha256HexToBytes(hex: string): Uint8Array {
  if (!SHA256_HEX.test(hex)) throw new Error('expected a lowercase SHA-256 hex digest')
  const bytes = new Uint8Array(32)
  for (let index = 0; index < 32; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

export function suiClientForNetwork(network: SuiProofNetwork): SuiGrpcClient {
  return new SuiGrpcClient({
    network,
    baseUrl: `https://fullnode.${network}.sui.io:443`,
  })
}

export function proofPublisherFromSecret(secretKey: string): Ed25519Keypair {
  return Ed25519Keypair.fromSecretKey(secretKey)
}

/** Build the compact Move anchor call. Full evidence stays in Walrus; only digests/metadata land on Sui. */
export function buildProofAnchorTransaction(input: ProofAnchorInput): Transaction {
  if (!/^0x[0-9a-fA-F]{64}$/.test(input.packageId)) throw new Error('invalid proof package id')
  if (!/^[A-Za-z0-9_-]{20,}$/.test(input.walrusBlobId)) throw new Error('invalid Walrus blob id')
  if (!Number.isSafeInteger(input.createdAtMs) || input.createdAtMs < 0) throw new Error('invalid anchor timestamp')
  const artifact = sha256HexToBytes(input.artifactSha256)
  const checkpoint = sha256HexToBytes(input.checkpointSha256)
  const tx = new Transaction()
  tx.moveCall({
    target: `${input.packageId}::proof_registry::anchor_proof`,
    arguments: [
      tx.pure.vector('u8', [...artifact]),
      tx.pure.vector('u8', [...checkpoint]),
      tx.pure.string(input.weightsHash),
      tx.pure.string(input.walrusBlobId),
      tx.pure.string(input.schemaVersion),
      tx.pure.u64(input.createdAtMs),
    ],
  })
  return tx
}

function gasMist(gas: { computationCost: string; storageCost: string; storageRebate: string; nonRefundableStorageFee: string }): bigint {
  return BigInt(gas.computationCost) + BigInt(gas.storageCost) + BigInt(gas.nonRefundableStorageFee) - BigInt(gas.storageRebate)
}

/** Simulate the anchor transaction before any write. The caller treats this as a cost gate, not as optional telemetry. */
export async function dryRunProofAnchor(client: SuiGrpcClient, sender: string, input: ProofAnchorInput): Promise<ProofAnchorDryRun> {
  const transaction = buildProofAnchorTransaction(input)
  transaction.setSender(sender)
  const result = await client.simulateTransaction({
    transaction,
    include: { effects: true, balanceChanges: true },
  })
  if (result.$kind === 'FailedTransaction') {
    return {
      ok: false,
      gasMist: null,
      computationCostMist: null,
      storageCostMist: null,
      storageRebateMist: null,
      gasPaymentMocked: result.gasPaymentMocked,
      error: result.FailedTransaction.status.error?.message ?? 'anchor simulation failed',
    }
  }
  const gas = result.Transaction.effects?.gasUsed
  return {
    ok: true,
    gasMist: gas ? gasMist(gas).toString() : null,
    computationCostMist: gas?.computationCost ?? null,
    storageCostMist: gas?.storageCost ?? null,
    storageRebateMist: gas?.storageRebate ?? null,
    gasPaymentMocked: result.gasPaymentMocked,
    error: null,
  }
}

export interface ProofAnchorResult {
  digest: string
  proofObjectId: string | null
  gasMist: string | null
}

/** Execute the anchor after Walrus bytes are certified and readable. */
export async function executeProofAnchor(client: SuiGrpcClient, keypair: Ed25519Keypair, input: ProofAnchorInput): Promise<ProofAnchorResult> {
  const transaction = buildProofAnchorTransaction(input)
  const result = await keypair.signAndExecuteTransaction({ transaction, client })
  if (result.$kind === 'FailedTransaction') {
    throw new Error(result.FailedTransaction.status.error?.message ?? 'anchor transaction failed')
  }
  const effects = result.Transaction.effects
  const proofObject = effects?.changedObjects.find(change =>
    change.idOperation === 'Created' && change.outputOwner?.$kind === 'Immutable',
  )
  return {
    digest: result.Transaction.digest,
    proofObjectId: proofObject?.objectId ?? null,
    gasMist: effects?.gasUsed ? gasMist(effects.gasUsed).toString() : null,
  }
}
