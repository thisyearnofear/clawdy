import { describe, expect, it } from 'vitest'
import { parseResumableWriteBlobStep, proofChainConfigFromEnv, proofChainConfigured, resumableWriteBlobStepJson } from '../proofChain'
import { buildProofAnchorTransaction, CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID, sha256HexToBytes } from '../suiPublication'

const PACKAGE = `0x${'11'.repeat(32)}`
const DIGEST_A = '00'.repeat(32)
const DIGEST_B = '11'.repeat(32)
const BLOB = 'A'.repeat(43)

describe('proof chain helpers', () => {
  it('converts only exact lowercase SHA-256 hex digests to bytes', () => {
    expect([...sha256HexToBytes(DIGEST_A)]).toHaveLength(32)
    expect(() => sha256HexToBytes(('ab'.repeat(32)).toUpperCase())).toThrow('SHA-256')
    expect(() => sha256HexToBytes('00'.repeat(31))).toThrow('SHA-256')
    expect(() => sha256HexToBytes(`0x${DIGEST_A}`)).toThrow('SHA-256')
  })

  it('builds the minimal proof_registry anchor call', () => {
    const tx = buildProofAnchorTransaction({
      packageId: PACKAGE,
      artifactSha256: DIGEST_A,
      checkpointSha256: DIGEST_B,
      weightsHash: 'weights-hash',
      walrusBlobId: BLOB,
      schemaVersion: 'clawdy-proof-pack.v1',
      createdAtMs: 123,
    })
    const command = tx.getData().commands[0]
    expect(command).toMatchObject({
      $kind: 'MoveCall',
      MoveCall: {
        package: PACKAGE,
        module: 'proof_registry',
        function: 'anchor_proof',
      },
    })
  })

  it('rejects malformed anchor metadata before chain submission', () => {
    expect(() => buildProofAnchorTransaction({
      packageId: '0x123',
      artifactSha256: DIGEST_A,
      checkpointSha256: DIGEST_B,
      weightsHash: 'weights-hash',
      walrusBlobId: BLOB,
      schemaVersion: 'clawdy-proof-pack.v1',
      createdAtMs: 123,
    })).toThrow('package')
    expect(() => buildProofAnchorTransaction({
      packageId: PACKAGE,
      artifactSha256: DIGEST_A,
      checkpointSha256: DIGEST_B,
      weightsHash: 'weights-hash',
      walrusBlobId: 'not a blob id!',
      schemaVersion: 'clawdy-proof-pack.v1',
      createdAtMs: 123,
    })).toThrow('blob')
  })

  it('uses the deployed network package by default', () => {
    const testnet = proofChainConfigFromEnv({}, CLAWDY_PROOF_TESTNET_PACKAGE_ID, CLAWDY_PROOF_MAINNET_PACKAGE_ID)
    expect(testnet.network).toBe('testnet')
    expect(testnet.packageId).toBe(CLAWDY_PROOF_TESTNET_PACKAGE_ID)
    expect(testnet.maxUploadTipMist).toBe(1_000_000)
    expect(proofChainConfigured(testnet)).toBe(false)
    const mainnet = proofChainConfigFromEnv({ PROOF_PUBLICATION_NETWORK: 'mainnet' }, CLAWDY_PROOF_TESTNET_PACKAGE_ID, CLAWDY_PROOF_MAINNET_PACKAGE_ID)
    expect(mainnet.packageId).toBe(CLAWDY_PROOF_MAINNET_PACKAGE_ID)
    expect(mainnet.maxUploadTipMist).toBe(5_000_000)
  })

  it('parses cost and epoch caps with conservative bounds', () => {
    const config = proofChainConfigFromEnv({
      PROOF_PUBLICATION_WALRUS_EPOCHS: '5',
      PROOF_PUBLICATION_MAX_WAL_COST: '123456789',
      PROOF_PUBLICATION_MAX_UPLOAD_TIP_MIST: '1000',
      PROOF_PUBLICATION_MAX_ESTIMATED_SUI_MIST: '2000000',
      PROOF_PUBLISHER_PRIVATE_KEY: 'secret-shape-not-used-here',
    }, CLAWDY_PROOF_TESTNET_PACKAGE_ID)
    expect(config.walrusEpochs).toBe(5)
    expect(config.maxWalCostBaseUnits).toBe(BigInt(123456789))
    expect(config.maxUploadTipMist).toBe(1000)
    expect(config.maxEstimatedSuiMist).toBe(BigInt(2000000))
    expect(proofChainConfigured(config)).toBe(true)
    expect(() => proofChainConfigFromEnv({ PROOF_PUBLICATION_WALRUS_EPOCHS: '0' }, CLAWDY_PROOF_TESTNET_PACKAGE_ID)).toThrow('integer')
  })

  it('persists only resumable Walrus write steps and validates their blob id', () => {
    const encoded = { step: 'encoded', blobId: BLOB }
    const certified = { step: 'certified', blobId: BLOB }
    expect(resumableWriteBlobStepJson(encoded as never)).toBe(JSON.stringify(encoded))
    expect(resumableWriteBlobStepJson(certified as never)).toBeNull()
    expect(parseResumableWriteBlobStep(JSON.stringify(encoded))).toMatchObject({ step: 'encoded', blobId: BLOB })
    expect(() => parseResumableWriteBlobStep(JSON.stringify(certified))).toThrow('resume step')
    expect(() => parseResumableWriteBlobStep(JSON.stringify({ step: 'encoded', blobId: 'bad!' }))).toThrow('blob id')
  })
})
