export const WALRUS_TESTNET_PUBLISHER = 'https://publisher.walrus-testnet.walrus.space'
export const WALRUS_TESTNET_AGGREGATOR = 'https://aggregator.walrus-testnet.walrus.space'
export const WALRUS_MAINNET_AGGREGATOR = 'https://aggregator.walrus-mainnet.walrus.space'

export interface WalrusHttpConfig {
  publisherUrl?: string
  aggregatorUrl?: string
  fetchImpl?: typeof fetch
}

export interface WalrusStoreResult {
  status: 'newlyCreated' | 'alreadyCertified'
  blobId: string
  blobObjectId: string | null
  endEpoch: number | null
  blobUrl: string
}

function trimSlashes(url: string): string {
  return url.replace(/\/+$/, '')
}

function httpFetch(config: WalrusHttpConfig): typeof fetch {
  return config.fetchImpl ?? fetch
}

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function parseStoreResponse(info: unknown, aggregatorUrl: string): WalrusStoreResult {
  if (typeof info !== 'object' || info === null) throw new Error('Walrus publisher returned a non-object response')
  const response = info as {
    alreadyCertified?: { blobId?: unknown; endEpoch?: unknown }
    newlyCreated?: {
      blobObject?: {
        blobId?: unknown
        id?: unknown
        storage?: { endEpoch?: unknown }
      }
    }
  }
  if (response.alreadyCertified && typeof response.alreadyCertified.blobId === 'string') {
    const blobId = response.alreadyCertified.blobId
    return {
      status: 'alreadyCertified',
      blobId,
      blobObjectId: null,
      endEpoch: optionalNumber(response.alreadyCertified.endEpoch),
      blobUrl: `${aggregatorUrl}/v1/blobs/${encodeURIComponent(blobId)}`,
    }
  }
  const blobObject = response.newlyCreated?.blobObject
  if (blobObject && typeof blobObject.blobId === 'string') {
    const blobId = blobObject.blobId
    return {
      status: 'newlyCreated',
      blobId,
      blobObjectId: typeof blobObject.id === 'string' ? blobObject.id : null,
      endEpoch: optionalNumber(blobObject.storage?.endEpoch),
      blobUrl: `${aggregatorUrl}/v1/blobs/${encodeURIComponent(blobId)}`,
    }
  }
  throw new Error('Walrus publisher returned an unrecognized response shape')
}

/** Store bytes through a Walrus HTTP publisher. Public unauthenticated publishers exist only on testnet. */
export async function storeWalrusBlob(
  bytes: Uint8Array,
  config: WalrusHttpConfig & { epochs?: number; permanent?: boolean } = {},
): Promise<WalrusStoreResult> {
  const publisher = trimSlashes(config.publisherUrl ?? WALRUS_TESTNET_PUBLISHER)
  const aggregator = trimSlashes(config.aggregatorUrl ?? WALRUS_TESTNET_AGGREGATOR)
  const epochs = Math.max(1, Math.floor(config.epochs ?? 1))
  const permanent = config.permanent === true
  const response = await httpFetch(config)(`${publisher}/v1/blobs?epochs=${epochs}${permanent ? '&permanent=true' : ''}`, {
    method: 'PUT',
    body: bytes as BodyInit,
  })
  const text = await response.text()
  if (!response.ok) {
    throw new Error(`Walrus store failed with HTTP ${response.status}: ${text.slice(0, 500)}`)
  }
  try {
    return parseStoreResponse(JSON.parse(text), aggregator)
  } catch (error) {
    throw new Error(`Walrus store response could not be parsed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Read bytes through a Walrus HTTP aggregator. */
export async function readWalrusBlob(blobId: string, config: WalrusHttpConfig = {}): Promise<Uint8Array> {
  if (!/^[A-Za-z0-9_-]{20,}$/.test(blobId)) throw new Error('Invalid Walrus blob id')
  const aggregator = trimSlashes(config.aggregatorUrl ?? WALRUS_TESTNET_AGGREGATOR)
  const response = await httpFetch(config)(`${aggregator}/v1/blobs/${encodeURIComponent(blobId)}`)
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`Walrus read failed with HTTP ${response.status}: ${text.slice(0, 500)}`)
  }
  return new Uint8Array(await response.arrayBuffer())
}
