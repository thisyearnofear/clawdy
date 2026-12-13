#!/usr/bin/env tsx
import { readFileSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { resolve } from 'node:path'
import { ARENA_WORLD } from '../services/arenaCourse'
import { buildAgentProofPack, sha256Hex } from '../services/agentProof'
import { importCheckpointJson } from '../services/checkpointStorage'
import { buildLadderContext, runPublicCertificationMatch } from '../services/ladderRunner'
import { encodeProofArtifact } from '../services/proofArtifact'
import { SEASON_0_BASE_CHECKPOINT } from '../services/policyModel'
import { SEASON_0_STARTER_CHECKPOINT } from '../services/starterCheckpoint'

function usage(): never {
  console.error('Usage: npx tsx scripts/create-proof-pack.ts <output.json.gz> [subject-checkpoint.json] [seed]')
  process.exit(2)
}

function gitCommit(): string | null {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

async function main() {
  const output = process.argv[2]
  if (!output || output.startsWith('-')) usage()
  const subjectPath = process.argv[3]
  const seed = process.argv[4] === undefined ? 777 : Number(process.argv[4])
  if (!Number.isSafeInteger(seed) || seed < 0) throw new Error('seed must be a nonnegative integer')

  const subject = subjectPath
    ? importCheckpointJson(readFileSync(subjectPath, 'utf8'))
    : SEASON_0_STARTER_CHECKPOINT
  const opponent = SEASON_0_BASE_CHECKPOINT
  const colliderBytes = new Uint8Array(readFileSync(resolve(process.cwd(), 'public/terrain/sandstone-basin.glb')))
  const context = await buildLadderContext(colliderBytes)
  const match = runPublicCertificationMatch(
    { checkpoint: subject },
    { checkpoint: opponent },
    context.rushBase,
    seed,
  )
  const built = await buildAgentProofPack({
    subject,
    opponent,
    match,
    context: {
      seed,
      createdAt: new Date().toISOString(),
      commitSha: gitCommit(),
      colliderSha256: ARENA_WORLD.colliderSha256,
    },
  })
  const artifact = await encodeProofArtifact(built.canonical)
  writeFileSync(output, artifact)
  console.log(`wrote ${output}`)
  console.log(`artifact sha256: ${await sha256Hex(artifact)}`)
  console.log(`canonical pack sha256: ${built.canonicalPackSha256}`)
  console.log(`bytes: ${artifact.byteLength} compressed (${new TextEncoder().encode(built.canonical).byteLength} canonical JSON)`)
  console.log(`certification: subject ${match.banked.a}, opponent ${match.banked.b}, winner ${match.winner ?? 'tie'}`)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
