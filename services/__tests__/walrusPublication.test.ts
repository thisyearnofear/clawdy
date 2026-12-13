import { describe, expect, it } from 'vitest'
import { readWalrusBlob, storeWalrusBlob } from '../walrusPublication'

function response(body: unknown, init: { ok?: boolean; status?: number } = {}): Response {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    text: async () => text,
    arrayBuffer: async () => new TextEncoder().encode(text).buffer as ArrayBuffer,
  } as Response
}

describe('Walrus HTTP publication boundary', () => {
  it('parses a newly-created store response and builds the aggregator URL', async () => {
    const requests: string[] = []
    const result = await storeWalrusBlob(new Uint8Array([1, 2, 3]), {
      epochs: 2,
      publisherUrl: 'https://publisher.example/',
      aggregatorUrl: 'https://aggregator.example/',
      fetchImpl: async input => {
        requests.push(String(input))
        return response({
          newlyCreated: {
            blobObject: {
              blobId: 'blob-abc',
              id: '0xobject',
              storage: { endEpoch: 42 },
            },
          },
        }) as Response
      },
    })
    expect(requests).toEqual(['https://publisher.example/v1/blobs?epochs=2'])
    expect(result).toEqual({
      status: 'newlyCreated',
      blobId: 'blob-abc',
      blobObjectId: '0xobject',
      endEpoch: 42,
      blobUrl: 'https://aggregator.example/v1/blobs/blob-abc',
    })
  })

  it('parses an already-certified response without requiring an object id', async () => {
    const result = await storeWalrusBlob(new Uint8Array([1]), {
      fetchImpl: async () => response({ alreadyCertified: { blobId: 'blob-existing', endEpoch: 7 } }) as Response,
    })
    expect(result.status).toBe('alreadyCertified')
    expect(result.blobId).toBe('blob-existing')
    expect(result.endEpoch).toBe(7)
  })

  it('fails unrecognized or unsuccessful store responses honestly', async () => {
    await expect(storeWalrusBlob(new Uint8Array([1]), {
      fetchImpl: async () => response({ unexpected: true }) as Response,
    })).rejects.toThrow('unrecognized response')
    await expect(storeWalrusBlob(new Uint8Array([1]), {
      fetchImpl: async () => response('nope', { ok: false, status: 503 }) as Response,
    })).rejects.toThrow('HTTP 503')
  })

  it('reads blob bytes and rejects malformed blob ids before any network request', async () => {
    const fetchImpl = async () => response('blob-bytes') as Response
    await expect(readWalrusBlob('bad id!', { fetchImpl })).rejects.toThrow('Invalid Walrus blob id')
    const bytes = await readWalrusBlob('valid_blob-id-1234567890', { fetchImpl })
    expect(new TextDecoder().decode(bytes)).toBe('blob-bytes')
  })
})
