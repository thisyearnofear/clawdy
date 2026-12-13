'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ConvexError } from 'convex/values'
import { ArrowUpRight, Fingerprint, Loader2, ShieldCheck } from 'lucide-react'
import type { ConvexReactClient } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { exportCheckpointJson } from '../../services/checkpointStorage'
import { recordFunnelEvent } from '../../services/funnelLog'
import { getOrCreateGuestKey } from '../../services/guestIdentity'
import type { PolicyCheckpoint } from '../../services/policyModel'
import { useConvexClient } from '../ConvexClientProvider'
import styles from './ProofPublicationCard.module.css'

type ProofJob = {
  proofId: string
  checkpointId: string
  weightsHash: string
  checkpointSha256: string
  status: 'queued' | 'certifying' | 'uploading' | 'anchoring' | 'live' | 'failed'
  artifactSha256: string | null
  packBytes: number | null
  walrusBlobId: string | null
  walrusBlobObjectId: string | null
  walrusBlobUrl: string | null
  walrusEndEpoch: number | null
  suiNetwork: string | null
  suiPackageId: string | null
  suiTransactionDigest: string | null
  suiProofObjectId: string | null
  publisherAddress: string | null
  error: string | null
  createdAt: number
  updatedAt: number
}

type Availability = {
  configured: boolean
  network: 'testnet' | 'mainnet'
  packageId: string | null
}

const STATUS_COPY: Record<ProofJob['status'], string> = {
  queued: 'Queued for a fresh public certification race',
  certifying: 'Racing the frozen brain against the public house benchmark',
  uploading: 'Writing the evidence pack to Walrus',
  anchoring: 'Anchoring the canonical digest on Sui',
  live: 'Live — anyone can inspect the evidence',
  failed: 'Publication stopped before the proof went live',
}

const ERROR_COPY: Record<string, string> = {
  'proof-rate-limited': 'One publication at a time per browser. Try again in a few minutes.',
  'proof-global-cap': 'Today’s public proof budget is full. Try again tomorrow.',
  'proof-already-active': 'A proof is already being published for this browser.',
  'proof-chain-not-configured': 'Proof publication is not configured on this deployment yet.',
}

function errorCopy(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === 'string') return ERROR_COPY[error.data] ?? error.data
  if (error instanceof Error) return ERROR_COPY[error.message] ?? error.message
  return 'Proof publication failed. Try again.'
}

function storageKey(weightsHash: string): string {
  return `clawdy-proof-job-v1:${weightsHash}`
}

async function queryJob(convex: ConvexReactClient, proofId: string): Promise<ProofJob | null> {
  return await convex.query(api.proofs.get, { proofId }) as ProofJob | null
}

export function ProofPublicationCard({ checkpoint }: { checkpoint: PolicyCheckpoint }) {
  const convex = useConvexClient()
  const key = useMemo(() => storageKey(checkpoint.weightsHash), [checkpoint.weightsHash])
  const [proofId, setProofId] = useState<string | null>(() => (
    typeof window === 'undefined' ? null : window.localStorage.getItem(key)
  ))
  const [job, setJob] = useState<ProofJob | null>(null)
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recordedTerminal = useRef<string | null>(null)

  useEffect(() => {
    if (!convex) return
    let cancelled = false
    void convex.query(api.proofs.availability, {}).then(result => {
      if (!cancelled) setAvailability(result as Availability)
    }).catch(() => {
      if (!cancelled) setAvailability({ configured: false, network: 'testnet', packageId: null })
    })
    return () => { cancelled = true }
  }, [convex])

  useEffect(() => {
    if (!convex || !proofId) return
    let cancelled = false
    let timer: number | null = null
    const poll = async () => {
      try {
        const next = await queryJob(convex, proofId)
        if (cancelled) return
        setJob(next)
        if (next && (next.status === 'live' || next.status === 'failed')) {
          if (recordedTerminal.current !== `${next.proofId}:${next.status}`) {
            recordedTerminal.current = `${next.proofId}:${next.status}`
            recordFunnelEvent(`proof.publish.${next.status}`, next.proofId)
          }
          return
        }
      } catch {
        if (!cancelled) setError('Could not refresh proof status.')
      }
      if (!cancelled) timer = window.setTimeout(() => void poll(), 2500)
    }
    void poll()
    return () => {
      cancelled = true
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [convex, proofId])

  const publish = async () => {
    if (!convex || busy) return
    setBusy(true)
    setError(null)
    try {
      const result = await convex.action(api.proofRun.publish, {
        guestKey: getOrCreateGuestKey(),
        checkpointJson: exportCheckpointJson(checkpoint),
      }) as { proofId: string }
      setProofId(result.proofId)
      window.localStorage.setItem(key, result.proofId)
      recordFunnelEvent('proof.publish.start', checkpoint.weightsHash)
    } catch (cause) {
      const message = errorCopy(cause)
      setError(message)
      recordFunnelEvent('proof.publish.error', message)
    } finally {
      setBusy(false)
    }
  }

  const active = job !== null && job.status !== 'live' && job.status !== 'failed'
  const disabled = !convex || busy || active || job?.status === 'live' || availability?.configured === false

  return (
    <section className={styles.card} aria-label="Public proof publication">
      <div className={styles.headingRow}>
        <span className={styles.seal}><Fingerprint size={15} /></span>
        <div>
          <h3>Publish the receipt</h3>
          <p>Public evidence for this trained brain — no wallet, no account gate.</p>
        </div>
      </div>

      <p className={styles.disclosure}>
        Publishing is explicit and public: the checkpoint, public certification replay, result, and lineage hashes are written to Walrus; the exact artifact SHA-256 is anchored on Sui. Raw coaching notes, emails/account ids, hidden evaluation seeds, and secrets stay out.
      </p>

      {!convex && <p className={styles.offline}>Convex is offline in this build, so proof publication is unavailable.</p>}
      {convex && availability?.configured === false && (
        <p className={styles.offline}>Proof publication is not configured on this deployment yet.</p>
      )}

      <div className={styles.actionRow}>
        <button type="button" onClick={() => void publish()} disabled={disabled}>
          {busy || active ? <Loader2 size={14} className={styles.spin} /> : <ShieldCheck size={14} />}
          {job?.status === 'live' ? 'Proof live' : busy || active ? 'Publishing…' : 'Publish public proof'}
        </button>
        {job?.status === 'live' && (
          <a className={styles.proofLink} href={`/proof/${job.proofId}`}>
            Open proof <ArrowUpRight size={13} />
          </a>
        )}
      </div>

      {job && (
        <div className={styles.statusBox} data-state={job.status} role="status">
          <strong>{STATUS_COPY[job.status]}</strong>
          <span>
            {job.suiNetwork ?? availability?.network ?? 'testnet'} · proof <code>{job.proofId}</code>
            {job.artifactSha256 && <> · digest <code>{job.artifactSha256.slice(0, 18)}…</code></>}
          </span>
          {job.status === 'failed' && <span>{errorCopy(job.error ?? 'unknown')}</span>}
        </div>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  )
}
