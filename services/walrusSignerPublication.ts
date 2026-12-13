import { walrus, type WriteBlobStep } from '@mysten/walrus'
import type { Signer } from '@mysten/sui/cryptography'
import { suiClientForNetwork, type SuiProofNetwork } from './suiPublication'

export const WALRUS_UPLOAD_RELAY_HOST: Record<SuiProofNetwork, string> = {
  testnet: 'https://upload-relay.testnet.walrus.space',
  mainnet: 'https://upload-relay.mainnet.walrus.space',
}

export const WALRUS_AGGREGATOR_HOST: Record<SuiProofNetwork, string> = {
  testnet: 'https://aggregator.walrus-testnet.walrus.space',
  mainnet: 'https://aggregator.walrus-mainnet.walrus.space',
}

export function walrusClientForNetwork(network: SuiProofNetwork, maxTipMist: number) {
  return suiClientForNetwork(network).$extend(walrus({
    uploadRelay: {
      host: WALRUS_UPLOAD_RELAY_HOST[network],
      sendTip: { max: maxTipMist },
      timeout: 600_000,
    },
    storageNodeClientOptions: {
      timeout: 60_000,
    },
  }))
}

export type WalrusSuiClient = ReturnType<typeof walrusClientForNetwork>

export interface WalrusCostEstimate {
  storageCost: string
  writeCost: string
  totalCost: string
}

/** Exact current-chain Walrus storage/write cost in WAL base units for the unencoded byte count. */
export async function estimateWalrusCost(client: WalrusSuiClient, byteLength: number, epochs: number): Promise<WalrusCostEstimate> {
  const cost = await client.walrus.storageCost(byteLength, epochs)
  return {
    storageCost: cost.storageCost.toString(),
    writeCost: cost.writeCost.toString(),
    totalCost: cost.totalCost.toString(),
  }
}

export interface SignedWalrusWriteResult {
  blobId: string
  blobObjectId: string | null
  endEpoch: number | null
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** Write one raw proof blob through the public upload relay, with crash-recoverable step callbacks. */
export async function writeWalrusBlobSigned(args: {
  client: WalrusSuiClient
  bytes: Uint8Array
  signer: Signer
  epochs: number
  owner?: string
  resume?: WriteBlobStep
  onStep?: (step: WriteBlobStep) => void | Promise<void>
  /** Testnet storage nodes often lag behind the registration event; giving them a short propagation window avoids false not-registered failures. */
  postRegistrationDelayMs?: number
}): Promise<SignedWalrusWriteResult> {
  const flow = args.client.walrus.writeBlobFlow({ blob: args.bytes, resume: args.resume })
  const steps = flow.run({
    deletable: false,
    epochs: args.epochs,
    signer: args.signer,
    owner: args.owner ?? args.signer.toSuiAddress(),
  })[Symbol.asyncIterator]()
  for (;;) {
    const { done, value: step } = await steps.next()
    if (done) break
    await args.onStep?.(step)
    if (step.step === 'registered') await sleep(args.postRegistrationDelayMs ?? 20_000)
  }
  const result = await flow.getBlob()
  return {
    blobId: result.blobId,
    blobObjectId: result.blobObject.id,
    endEpoch: typeof result.blobObject.storage.end_epoch === 'number' ? result.blobObject.storage.end_epoch : null,
  }
}

/** Total SUI/WAL balances relevant to the publication wallet. WAL is identified by coin type suffix to avoid hardcoding a network-dependent package address. */
export async function publicationBalances(client: WalrusSuiClient, owner: string): Promise<{ suiMist: string; walBaseUnits: string }> {
  const [{ balance: sui }, balances] = await Promise.all([
    client.getBalance({ owner }),
    client.listBalances({ owner, limit: 100 }),
  ])
  const wal = balances.balances.find(balance => balance.coinType.endsWith('::wal::WAL'))
  return {
    suiMist: sui.balance,
    walBaseUnits: wal?.balance ?? '0',
  }
}
