import type { Metadata } from 'next'
import { ProofPageClient } from '../../../components/proof/ProofPageClient'

export const metadata: Metadata = {
  title: 'Clawdy proof — verify the training receipt',
  description: 'Independently verify a Clawdy agent-training proof pack stored on Walrus and anchored on Sui.',
}

export default async function ProofPage({ params }: { params: Promise<{ proofId: string }> }) {
  const { proofId } = await params
  return <ProofPageClient proofId={proofId} />
}
