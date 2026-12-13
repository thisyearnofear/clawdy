import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { getFaucetHost, requestSuiFromFaucetV3 } from '@mysten/sui/faucet'
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519'
import { publicationBalances, walrusClientForNetwork } from '../services/walrusSignerPublication'
import { exchangeTestnetSuiForWal } from '../services/walrusTestnetExchange'

/**
 * Prepare a dedicated low-value testnet proof publisher. The private key is
 * written outside the repo with owner-only permissions and is never printed.
 * Usage:
 *   npx tsx scripts/prepare-testnet-proof-wallet.ts
 * Optional env:
 *   PROOF_TESTNET_KEY_FILE=/path/to/key
 *   PROOF_TESTNET_EXCHANGE_MIST=50000000
 */

const keyFile = process.env.PROOF_TESTNET_KEY_FILE ?? join(homedir(), '.clawdy', 'proof-testnet-ed25519.key')
const exchangeMist = BigInt(process.env.PROOF_TESTNET_EXCHANGE_MIST ?? '50000000')
const minimumSui = exchangeMist + BigInt(30_000_000)
const minimumWal = BigInt(2_000_000)

function loadOrCreateKeypair(): { keypair: Ed25519Keypair; created: boolean } {
  if (existsSync(keyFile)) {
    return { keypair: Ed25519Keypair.fromSecretKey(readFileSync(keyFile, 'utf8').trim()), created: false }
  }
  const keypair = Ed25519Keypair.generate()
  mkdirSync(join(keyFile, '..'), { recursive: true })
  writeFileSync(keyFile, `${keypair.getSecretKey()}\n`, { mode: 0o600 })
  chmodSync(keyFile, 0o600)
  return { keypair, created: true }
}

async function main() {
  const { keypair, created } = loadOrCreateKeypair()
  const address = keypair.toSuiAddress()
  const client = walrusClientForNetwork('testnet', 1_000_000)
  let balances = await publicationBalances(client, address)

  if (BigInt(balances.suiMist) < minimumSui) {
    await requestSuiFromFaucetV3({ host: getFaucetHost('testnet'), recipient: address })
    // Faucet finality is usually quick, but poll rather than assuming the object is already indexed.
    for (let attempt = 0; attempt < 12; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1500))
      balances = await publicationBalances(client, address)
      if (BigInt(balances.suiMist) >= minimumSui) break
    }
  }

  let exchange: Awaited<ReturnType<typeof exchangeTestnetSuiForWal>> | null = null
  if (BigInt(balances.walBaseUnits) < minimumWal) {
    exchange = await exchangeTestnetSuiForWal({ client: client as never, keypair, amountMist: exchangeMist })
    for (let attempt = 0; attempt < 8; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1000))
      balances = await publicationBalances(client, address)
      if (BigInt(balances.walBaseUnits) >= minimumWal) break
    }
  }

  console.log(JSON.stringify({
    address,
    keyFile,
    keyCreated: created,
    exchange,
    balances,
    note: 'private key was not printed; keep the key file outside the repository',
  }, null, 2))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
