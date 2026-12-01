'use client'

import { useState } from 'react'
import { HelpCircle, Layers } from 'lucide-react'
import { useArenaStore } from '../../services/arenaStore'
import styles from '../environment/ArenaScene.module.css'
import { AccountChip } from './AccountChip'

export function BrandHeader({
  championName,
  onRenameChampion,
  onOpenHelp,
}: {
  championName: string
  /** Tamamon-style commitment: naming is the smallest loop that makes it yours. */
  onRenameChampion?: (name: string) => void
  onOpenHelp: () => void
}) {
  const activeCheckpoint = useArenaStore(state => state.activeCheckpoint)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(championName)
  const commit = () => {
    setEditing(false)
    if (draft !== championName) onRenameChampion?.(draft)
  }
  return (
    <header className={styles.header}>
      <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">C</span> CLAWDY</div>
      <div className={styles.headerActions}>
        <div className={styles.checkpointBadge} title={`${championName} · ${activeCheckpoint.name}${onRenameChampion ? ' — click the name to rename your champion' : ''}`}>
          <Layers size={13} />
          {editing ? (
            <input
              className={styles.promptInput}
              aria-label="Champion name"
              value={draft}
              maxLength={24}
              autoFocus
              onChange={e => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={e => {
                if (e.key === 'Enter') commit()
                if (e.key === 'Escape') { setDraft(championName); setEditing(false) }
              }}
            />
          ) : (
            <button
              type="button"
              className={styles.checkpointBadgeText}
              disabled={!onRenameChampion}
              onClick={() => { setDraft(championName); setEditing(true) }}
            >
              {championName} · {activeCheckpoint.name}
            </button>
          )}
        </div>
        <AccountChip />
        <button type="button" className={styles.helpButton} onClick={onOpenHelp} aria-label="Open help">
          <HelpCircle size={15} /> Help
        </button>
      </div>
    </header>
  )
}
