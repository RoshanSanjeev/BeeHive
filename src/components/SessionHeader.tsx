import { useState, useRef, useCallback } from 'react'
import type { CSSProperties } from 'react'
import { AlertTriangle, Pencil } from 'lucide-react'
import { useStore } from '../store/sessionStore'
import { evictTerminal } from './TerminalView'
import { showToast } from './Toast'
import type { SessionState } from '../types'

const PRESET_LABELS: Record<string, string> = {
  research: 'RESEARCH', lint: 'LINT', tasks: 'TASKS',
  diary: 'DIARY', vanilla: 'VANILLA', counsel: 'COUNSEL', terminal: 'TERMINAL'
}

// ── CounselBar — question input for Counsel sessions ──────────────────────────

function CounselBar({ sessionId }: { sessionId: string }) {
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)

  const ask = async () => {
    const q = question.trim()
    if (!q || asking || !window.beehive?.counsel) return
    setAsking(true)
    try {
      await window.beehive.counsel.ask(sessionId, q)
      setQuestion('')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div
      className="flex items-center gap-2 flex-shrink-0 px-4"
      style={{ height: 30, background: 'var(--s2)', borderBottom: '1px solid var(--b2)' }}
    >
      <span style={{ fontSize: 9, fontFamily: 'monospace', color: 'var(--t4)', letterSpacing: '0.06em', flexShrink: 0 }}>
        ASK
      </span>
      <input
        value={question}
        onChange={e => setQuestion(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && ask()}
        placeholder="Pose a question to the council…"
        disabled={asking}
        style={{
          flex: 1, height: 26, padding: '0 10px',
          background: 'var(--bg)', border: '1px solid var(--b2)',
          borderRadius: 2, color: 'var(--t1)', fontSize: 11.5,
          fontFamily: 'inherit', outline: 'none',
          opacity: asking ? 0.6 : 1
        }}
      />
      <button
        onClick={ask}
        disabled={!question.trim() || asking}
        style={{
          height: 26, padding: '0 10px', flexShrink: 0,
          background: !question.trim() || asking ? 'none' : 'var(--red)',
          border: `1px solid ${!question.trim() || asking ? 'var(--b2)' : 'var(--red)'}`,
          borderRadius: 2,
          color: !question.trim() || asking ? 'var(--t4)' : 'var(--bg)',
          fontSize: 11, fontFamily: 'inherit', cursor: !question.trim() || asking ? 'default' : 'pointer',
          transition: 'background 80ms, border-color 80ms, color 80ms'
        }}
      >
        {asking ? '…' : 'Ask →'}
      </button>
    </div>
  )
}

function barColor(pct: number) {
  if (pct < 65) return 'var(--ok)'
  if (pct < 82) return 'var(--wrn)'
  return 'var(--err)'
}

export default function SessionHeader({ session, onKill }: { session: SessionState; onKill?: () => void }) {
  const { removeSession, updateSession, replaceSession } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [relaunching, setRelaunching] = useState(false)
  const [killPending, setKillPending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const killTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pct = session.contextPercent
  const isWarning  = pct >= 80 && pct < 90
  const isCritical = pct >= 90
  const isOffline  = session.status === 'offline'

  const doKill = useCallback(() => {
    if (killTimer.current) clearTimeout(killTimer.current)
    setKillPending(false)
    if (onKill) { onKill(); return }
    // Evict terminals for this session and any child advisors
    const children = useStore.getState().sessions.filter(s => s.parentId === session.id)
    children.forEach(c => evictTerminal(c.id))
    evictTerminal(session.id)
    if (window.beehive) window.beehive.sessions.kill(session.id)
    removeSession(session.id)
  }, [onKill, removeSession, session.id])

  const handleKill = () => {
    if (killPending) {
      doKill()
    } else {
      setKillPending(true)
      killTimer.current = setTimeout(() => setKillPending(false), 2500)
    }
  }

  const handleRelaunch = async () => {
    if (!window.beehive || relaunching) return
    setRelaunching(true)
    try {
      const cols = Math.floor((window.innerWidth - 224) / 8.5)
      const rows = Math.floor((window.innerHeight - 110) / 21)
      const newSession = await window.beehive.sessions.create({
        preset: session.preset,
        label: session.label,
        workingDir: session.workingDir,
        cols, rows
      })
      replaceSession(session.id, newSession)
      // Evict old terminal AFTER store update so new TerminalView registers first
      setTimeout(() => evictTerminal(session.id), 100)
    } catch {
      showToast('Could not relaunch session — is claude installed?')
    } finally {
      setRelaunching(false)
    }
  }

  const startEdit = () => {
    setDraft(session.label || session.lastRecap || '')
    setEditing(true)
    setTimeout(() => { inputRef.current?.select() }, 0)
  }

  const commitEdit = () => {
    const trimmed = draft.trim()
    if (trimmed) updateSession(session.id, { label: trimmed })
    setEditing(false)
  }

  const tag = PRESET_LABELS[session.preset]
    ? `[ ${PRESET_LABELS[session.preset]} ]`
    : `[ ${session.preset.slice(0, 8).toUpperCase()} ]`

  return (
    <>
      <div
        className="flex items-center gap-[6px] flex-shrink-0 px-3"
        style={{ height: 24, background: 'var(--s1)', borderBottom: '1px solid var(--b2)', position: 'relative' }}
      >
        {/* Pencil */}
        <button
          onClick={startEdit}
          title="Rename session"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 12, height: 12, flexShrink: 0,
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--t4)', borderRadius: 2, padding: 0,
            transition: 'color 80ms'
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--t2)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--t4)' }}
        >
          <Pencil size={9} strokeWidth={2} />
        </button>

        {/* Editable name */}
        <div className="flex-1 overflow-hidden min-w-0">
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={e => {
                if (e.key === 'Enter') commitEdit()
                if (e.key === 'Escape') setEditing(false)
              }}
              style={{
                width: '100%', minWidth: 0,
                fontSize: 11, fontWeight: 500, color: 'var(--t1)',
                background: 'var(--bg)', border: '1px solid var(--red-bd)',
                borderRadius: 2, padding: '0 5px', height: 18,
                letterSpacing: '-0.015em', fontFamily: 'inherit', outline: 'none'
              }}
            />
          ) : (
            <span
              onClick={startEdit}
              title="Click to rename"
              style={{
                display: 'block',
                fontSize: 11, fontWeight: 500, color: isOffline ? 'var(--t3)' : 'var(--t1)',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                letterSpacing: '-0.015em', cursor: 'text',
              }}
            >
              {session.label || session.lastRecap || 'Starting…'}
            </span>
          )}
        </div>

        {/* Context % + bar */}
        <div className="flex items-center gap-[5px] flex-shrink-0">
          {(isWarning || isCritical) && (
            <AlertTriangle size={9} strokeWidth={2} style={{ color: isCritical ? 'var(--err)' : 'var(--wrn)', flexShrink: 0 }} />
          )}
          <span style={{
            fontSize: 9.5, fontFamily: 'monospace',
            color: isCritical ? 'var(--err)' : isWarning ? 'var(--wrn)' : 'var(--t4)',
          }}>
            {pct}%
          </span>
          <div style={{ width: 36, height: 1, background: 'var(--b3)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${pct}%`, background: barColor(pct), transition: 'width 3s ease' }} />
          </div>
        </div>

        {isOffline ? (
          <button
            onClick={handleRelaunch}
            disabled={relaunching}
            style={{ ...btnStyle, color: 'var(--red)', borderColor: 'var(--red-bd)', opacity: relaunching ? 0.5 : 1 }}
            title="Reopen this session with a new PTY"
          >
            {relaunching ? '…' : 'Relaunch'}
          </button>
        ) : (
          <button
            onClick={handleKill}
            style={{
              ...btnStyle, color: 'var(--err)',
              borderColor: killPending ? 'rgba(122,24,24,0.55)' : 'rgba(122,24,24,0.18)',
              background: killPending ? 'rgba(157,6,32,0.1)' : 'none',
              fontWeight: killPending ? 600 : 400,
            }}
            onMouseEnter={e => { if (!killPending) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(122,24,24,0.5)' }}
            onMouseLeave={e => { if (!killPending) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(122,24,24,0.18)' }}
          >
            {killPending ? 'Kill?' : 'Kill'}
          </button>
        )}
      </div>

      {/* CounselBar — shown for live counsel sessions only */}
      {session.preset === 'counsel' && !isOffline && <CounselBar sessionId={session.id} />}

      {/* Context warning banner */}
      {isCritical && (
        <div style={{
          height: 24,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          background: 'rgba(122,24,24,0.12)',
          borderBottom: '1px solid rgba(122,24,24,0.2)',
          flexShrink: 0
        }}>
          <AlertTriangle size={10} strokeWidth={2} style={{ color: 'var(--err)' }} />
          <span style={{ fontSize: 10, color: 'var(--err)', fontFamily: 'monospace', letterSpacing: '0.02em' }}>
            Context {pct}% — approaching limit. Consider starting a new session soon.
          </span>
        </div>
      )}
    </>
  )
}

const btnStyle: CSSProperties = {
  height: 18, padding: '0 7px',
  background: 'none', border: '1px solid var(--b2)',
  borderRadius: 2, color: 'var(--t3)',
  fontSize: 9.5, fontFamily: 'inherit', cursor: 'pointer',
  letterSpacing: '-0.01em', transition: 'color 80ms, border-color 80ms'
}

