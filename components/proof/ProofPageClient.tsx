'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, CircleDashed, Copy, ExternalLink, Fingerprint, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { useConvexClient } from '../ConvexClientProvider'
import { api } from '../../convex/_generated/api'
import type { AgentProofVerificationReport } from '../../services/proofVerification'
import styles from './ProofPage.module.css'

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

type ChainState = {
  state: 'idle' | 'running' | 'pass' | 'fail'
  detail: string
  publisher?: string | null
  previousTransaction?: string | null
}

type ArtifactState = {
  state: 'idle' | 'running' | 'pass' | 'fail'
  detail: string
  report: AgentProofVerificationReport | null
  schemaVersion: string | null
  subjectName: string | null
  resultLine: string | null
}

const STATUS_COPY: Record<ProofJob['status'], string> = {
  queued: 'Queued for certification',
  certifying: 'Server is re-running the public certification match',
  uploading: 'Evidence is being written to Walrus',
  anchoring: 'Digest is being anchored on Sui',
  live: 'Proof is live',
  failed: 'Publication failed before the proof went live',
}

function short(value: string | null | undefined, head = 12, tail = 8): string {
  if (!value) return '—'
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function CheckIcon({ state }: { state: 'idle' | 'running' | 'pass' | 'fail' }) {
  if (state === 'pass') return <CheckCircle2 size={16} />
  if (state === 'fail') return <XCircle size={16} />
  return <CircleDashed size={16} />
}

export function ProofPageClient({ proofId }: { proofId: string }) {
  const convex = useConvexClient()
  const [job, setJob] = useState<ProofJob | null | undefined>(undefined)
  const [artifact, setArtifact] = useState<ArtifactState>({ state: 'idle', detail: 'Waiting for a live proof', report: null, schemaVersion: null, subjectName: null, resultLine: null })
  const [chain, setChain] = useState<ChainState>({ state: 'idle', detail: 'Waiting for a live proof' })
  const [copied, setCopied] = useState<string | null>(null)
  const verifyStarted = useRef<string | null>(null)

  useEffect(() => {
    if (!convex) return
    let cancelled = false
    let timer: number | null = null
    const poll = async () => {
      try {
        const next = await convex.query(api.proofs.get, { proofId }) as ProofJob | null
        if (cancelled) return
        setJob(next)
        if (next && (next.status === 'live' || next.status === 'failed')) return
      } catch {
        if (!cancelled) setJob(null)
      }
      if (!cancelled) timer = window.setTimeout(() => void poll(), 2500)
    }
    void poll()
    return () => {
      cancelled = true
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [convex, proofId])

  useEffect(() => {
    if (!job || job.status !== 'live' || !job.walrusBlobUrl || !job.artifactSha256) return
    if (verifyStarted.current === job.proofId) return
    verifyStarted.current = job.proofId
    let cancelled = false

    const run = async () => {
      setArtifact({ state: 'running', detail: 'Downloading public evidence bytes from Walrus…', report: null, schemaVersion: null, subjectName: null, resultLine: null })
      setChain({ state: 'running', detail: 'Waiting for artifact verification before reading Sui…' })
      try {
        const [proofVerification, suiPublication, anchorVerification, proofArtifact] = await Promise.all([
          import('../../services/proofVerification'),
          import('../../services/suiPublication'),
          import('../../services/proofAnchorVerification'),
          import('../../services/proofArtifact'),
        ])
        const response = await fetch(job.walrusBlobUrl!)
        if (!response.ok) throw new Error(`Walrus read failed with HTTP ${response.status}`)
        const bytes = new Uint8Array(await response.arrayBuffer())
        const byteCheck = await proofVerification.verifyArtifactBytes(bytes, job.artifactSha256!)
        if (!byteCheck.passed) throw new Error(byteCheck.detail ?? 'Walrus bytes do not match the anchored artifact digest')
        const { parsed, encoding } = await proofArtifact.parseProofArtifact(bytes)

        if (!cancelled) {
          setArtifact({ state: 'running', detail: 'Re-running both recorded matches with the packed frozen checkpoints…', report: null, schemaVersion: null, subjectName: null, resultLine: null })
        }
        const report = await proofVerification.verifyAgentProofPack(parsed)
        const pack = report.pack
        const resultLine = pack
          ? `subject ${pack.certification.result.banked.subject} · opponent ${pack.certification.result.banked.opponent} · winner ${pack.certification.result.winner ?? 'draw'}`
          : null
        if (!cancelled) {
          setArtifact({
            state: report.passed ? 'pass' : 'fail',
            detail: report.passed ? `Walrus ${encoding} bytes and replay evidence verify locally` : 'One or more evidence checks failed',
            report,
            schemaVersion: pack?.schemaVersion ?? null,
            subjectName: pack?.subject.checkpoint.name ?? null,
            resultLine,
          })
        }

        if (!job.suiProofObjectId || !job.suiPackageId || !job.walrusBlobId || !pack) {
          if (!cancelled) setChain({ state: 'fail', detail: 'proof object id, package id, blob id, or parsed pack is missing' })
          return
        }
        if (!cancelled) setChain({ state: 'running', detail: 'Reading the immutable proof object from Sui…' })
        const client = suiPublication.suiClientForNetwork(job.suiNetwork === 'mainnet' ? 'mainnet' : 'testnet')
        const suiPackageId = job.suiPackageId
        const suiProofObjectId = job.suiProofObjectId
        const walrusBlobId = job.walrusBlobId
        const artifactSha256 = job.artifactSha256
        if (!suiPackageId || !suiProofObjectId || !walrusBlobId || !artifactSha256) throw new Error('proof chain metadata is incomplete')
        const chainReport = await anchorVerification.verifyProofAnchorOnChain(client, {
          packageId: suiPackageId,
          proofObjectId: suiProofObjectId,
          artifactSha256: artifactSha256,
          checkpointSha256: pack.subject.checkpointSha256,
          walrusBlobId,
          schemaVersion: pack.schemaVersion,
          transactionDigest: job.suiTransactionDigest,
        })
        if (!cancelled) {
          setChain({
            state: chainReport.passed ? 'pass' : 'fail',
            detail: chainReport.detail,
            publisher: chainReport.publisher,
            previousTransaction: chainReport.previousTransaction,
          })
        }
      } catch (error) {
        if (!cancelled) {
          const detail = error instanceof Error ? error.message : String(error)
          setArtifact(current => ({ ...current, state: current.state === 'pass' ? current.state : 'fail', detail }))
          setChain({ state: 'fail', detail: 'chain verification did not complete because artifact verification failed or the network read failed' })
        }
      }
    }
    void run()
    return () => { cancelled = true }
  }, [job])

  const overall = useMemo(() => {
    if (!job) return 'pending'
    if (job.status !== 'live') return job.status === 'failed' ? 'failed' : 'pending'
    if (artifact.state === 'fail' || chain.state === 'fail') return 'failed'
    if (artifact.state === 'pass' && chain.state === 'pass') return 'verified'
    return 'verifying'
  }, [artifact.state, chain.state, job])

  const copy = (label: string, value: string) => {
    void copyText(value).then(ok => {
      if (ok) {
        setCopied(label)
        window.setTimeout(() => setCopied(current => current === label ? null : current), 1200)
      }
    })
  }

  return (
    <main className={styles.page}>
      <div className={styles.backdropGrid} aria-hidden="true" />
      <header className={styles.header}>
        <Link href="/" className={styles.back}><ArrowLeft size={14} /> Train your own brain</Link>
        <div className={styles.titleBlock}>
          <span className={styles.eyebrow}><Fingerprint size={13} /> public agent evidence</span>
          <h1>Proof inspection</h1>
          <p>Recompute the evidence here — do not trust the badge.</p>
        </div>
        <div className={styles.overall} data-state={overall}>
          {overall === 'verified' ? <ShieldCheck size={22} /> : overall === 'failed' ? <ShieldAlert size={22} /> : <CircleDashed size={22} />}
          <span>{overall === 'verified' ? 'VERIFIED' : overall === 'failed' ? 'CHECK FAILED' : overall === 'verifying' ? 'VERIFYING' : 'PENDING'}</span>
        </div>
      </header>

      {!convex && (
        <section className={styles.panel}>
          <h2>Proof index unavailable</h2>
          <p>This build cannot reach the public proof index because Convex is not configured. If you have a Walrus blob id, use the CLI verifier directly.</p>
        </section>
      )}
      {convex && job === undefined && <section className={styles.panel}><p>Loading proof status…</p></section>}
      {convex && job === null && (
        <section className={styles.panel}>
          <h2>Proof not found</h2>
          <p>Either the id is wrong or this deployment cannot reach its proof index. If you have a Walrus blob id, use the CLI verifier directly.</p>
        </section>
      )}

      {job && (
        <>
          <section className={styles.heroPanel}>
            <div>
              <span className={styles.label}>Proof id</span>
              <button type="button" className={styles.copyValue} onClick={() => copy('proof', job.proofId)}>
                {job.proofId} <Copy size={12} /> {copied === 'proof' && <em>copied</em>}
              </button>
            </div>
            <div>
              <span className={styles.label}>Status</span>
              <strong>{STATUS_COPY[job.status]}</strong>
            </div>
            <div>
              <span className={styles.label}>Subject</span>
              <strong>{artifact.subjectName ?? short(job.checkpointId)}</strong>
            </div>
            <div>
              <span className={styles.label}>Network</span>
              <strong>{job.suiNetwork ?? '—'}</strong>
            </div>
          </section>

          {job.status !== 'live' && (
            <section className={styles.panel}>
              <h2>{job.status === 'failed' ? 'Publication did not complete' : 'Publication still running'}</h2>
              <p>{job.error ?? STATUS_COPY[job.status]}. The proof becomes inspectable only after Walrus readback and the Sui anchor both succeed.</p>
            </section>
          )}

          {job.status === 'live' && (
            <>
              <section className={styles.verificationGrid}>
                <article className={styles.checkPanel} data-state={artifact.state}>
                  <div className={styles.checkHead}><CheckIcon state={artifact.state} /><h2>Walrus artifact + replay</h2></div>
                  <p>{artifact.detail}</p>
                  {artifact.resultLine && <p className={styles.resultLine}>{artifact.resultLine}</p>}
                  <dl>
                    <div><dt>Artifact SHA-256</dt><dd><button type="button" onClick={() => copy('digest', job.artifactSha256!)}>{short(job.artifactSha256, 18, 10)} <Copy size={11} /></button></dd></div>
                    <div><dt>Checkpoint SHA-256</dt><dd>{short(job.checkpointSha256, 18, 10)}</dd></div>
                    <div><dt>Walrus blob</dt><dd>{short(job.walrusBlobId, 16, 10)}</dd></div>
                    <div><dt>Bytes</dt><dd>{job.packBytes?.toLocaleString() ?? '—'}</dd></div>
                  </dl>
                  {job.walrusBlobUrl && <a className={styles.external} href={job.walrusBlobUrl} target="_blank" rel="noreferrer">Open raw Walrus bytes <ExternalLink size={12} /></a>}
                </article>

                <article className={styles.checkPanel} data-state={chain.state}>
                  <div className={styles.checkHead}><CheckIcon state={chain.state} /><h2>Sui anchor</h2></div>
                  <p>{chain.detail}</p>
                  <dl>
                    <div><dt>Package</dt><dd>{short(job.suiPackageId, 14, 10)}</dd></div>
                    <div><dt>Proof object</dt><dd>{short(job.suiProofObjectId, 14, 10)}</dd></div>
                    <div><dt>Transaction</dt><dd>{short(chain.previousTransaction ?? job.suiTransactionDigest, 14, 10)}</dd></div>
                    <div><dt>Publisher</dt><dd>{short(chain.publisher ?? job.publisherAddress, 14, 10)}</dd></div>
                  </dl>
                </article>
              </section>

              <section className={styles.panel}>
                <h2>Independent checks</h2>
                {!artifact.report && <p>The verifier is downloading the artifact and re-running the frozen policies. This is intentionally heavier than reading a status flag.</p>}
                {artifact.report && (
                  <ol className={styles.checkList}>
                    {artifact.report.checks.map(check => (
                      <li key={check.id} data-pass={check.passed}>
                        <span>{check.passed ? 'PASS' : 'FAIL'}</span>
                        <div>
                          <strong>{check.label}</strong>
                          {check.detail && <small>{check.detail}</small>}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section className={styles.boundaryPanel}>
                <h2>What this proves — and what it does not</h2>
                <div>
                  <p><strong>Proven here:</strong> the Walrus bytes match the anchored artifact digest; embedded checkpoints match their SHA-256 digests; recorded actions re-simulate cleanly; packed frozen checkpoints reproduce both certification matches; the aggregate result matches; the immutable Sui object points at the same artifact, checkpoint, schema, and blob.</p>
                  <p><strong>Not proven:</strong> correct execution of the original training computation. Training lineage is public evidence and attestation, not zkML or trustless training proof.</p>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </main>
  )
}
