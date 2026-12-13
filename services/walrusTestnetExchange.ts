import { TESTNET_WALRUS_PACKAGE_CONFIG } from '@mysten/walrus'
import type { SuiGrpcClient } from '@mysten/sui/grpc'
import type { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519'
import { coinWithBalance, Transaction } from '@mysten/sui/transactions'
import { parseStructTag } from '@mysten/sui/utils'

/**
 * Official testnet SUI→WAL exchange flow used by `walrus get-wal`.
 * This helper is deliberately testnet-only: mainnet WAL must be acquired by the
 * operator through a real venue/transfer after an explicit budget approval.
 */
export async function exchangeTestnetSuiForWal(args: {
  client: SuiGrpcClient
  keypair: Ed25519Keypair
  amountMist: bigint
  exchangeId?: string
}): Promise<{ digest: string; exchangeId: string; amountMist: string }> {
  if (args.amountMist <= BigInt(0)) throw new Error('exchange amount must be positive')
  const exchangeId = args.exchangeId ?? TESTNET_WALRUS_PACKAGE_CONFIG.exchangeIds?.[0]
  if (!exchangeId) throw new Error('no testnet WAL exchange object configured')
  const exchange = await args.client.getObject({ objectId: exchangeId })
  const type = exchange.object?.type
  if (!type) throw new Error('testnet WAL exchange object is unavailable')
  const exchangePackageId = parseStructTag(type).address

  const tx = new Transaction()
  const wal = tx.moveCall({
    package: exchangePackageId,
    module: 'wal_exchange',
    function: 'exchange_all_for_wal',
    arguments: [
      tx.object(exchangeId),
      coinWithBalance({ balance: args.amountMist }),
    ],
  })
  tx.transferObjects([wal], args.keypair.toSuiAddress())
  const result = await args.keypair.signAndExecuteTransaction({ transaction: tx, client: args.client })
  if (result.$kind === 'FailedTransaction') {
    throw new Error(result.FailedTransaction.status.error?.message ?? 'testnet WAL exchange failed')
  }
  return { digest: result.Transaction.digest, exchangeId, amountMist: args.amountMist.toString() }
}
