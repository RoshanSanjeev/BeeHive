import { useState, useRef } from 'react'
import { useStore } from '../store/sessionStore'
import type { SessionState } from '../types'
import { evictTerminal } from './TerminalView'

const PRESET_LABELS: Record<string, string> = {
  research: 'RESEARCH', lint: 'DOCTOR', tasks: 'TASKS',
  diary: 'JOURNAL', counsel: 'COUNSEL', vanilla: 'VANILLA', terminal: 'TERMINAL',
  'weekly-summary': 'WEEKLY',
  prd: 'SPEC'
}

function barColor(pct: number) {
  if (pct < 65) return 'var(--ok)'
  if (pct < 82) return 'var(--wrn)'
  return 'var(--err)'
}

function ExpandArrow({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="8" height="8" viewBox="0 0 8 8" fill="none"
      style={{ transition: 'transform 120ms', transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', flexShrink: 0 }}
    >
      <path d="M2 1.5L5.5 4L2 6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export default function SessionRow({ session, depth = 0 }: { session: SessionState; depth?: number }) {
  const { leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId, focusSession, sessions, removeSession, reorderSession } = useStore()
  const [expanded, setExpanded] = useState(true)
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null)
  const [dropOver, setDropOver] = useState(false)
  const [killPending, setKillPending] = useState(false)
  const killTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const killSession = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (window.beehive) window.beehive.sessions.kill(session.id)
    evictTerminal(session.id)
    removeSession(session.id)
    setCtxMenu(null)
  }

  const handleKillClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (killPending) {
      if (killTimer.current) clearTimeout(killTimer.current)
      killSession(e)
    } else {
      setKillPending(true)
      killTimer.current = setTimeout(() => setKillPending(false), 2500)
    }
  }

  const isActive = leftActiveId === session.id || rightActiveId === session.id
    || bottomLeftActiveId === session.id || bottomRightActiveId === session.id

  const children = sessions.filter(s => s.parentId === session.id)
  const hasChildren = children.length > 0
  const isChild = !!session.parentId

  const indentLeft = 16 + depth * 14

  return (
    <>
      <div
        draggable={!isChild}
        onDragStart={isChild ? undefined : e => {
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('sessionId', session.id)
          e.dataTransfer.setData('fromSidebar', 'true')
        }}
        onDragOver={e => { if (!isChild) { e.preventDefault(); setDropOver(true) } }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropOver(false) }}
        onDrop={e => {
          e.preventDefault()
          setDropOver(false)
          const fromId = e.dataTransfer.getData('sessionId')
          if (fromId && fromId !== session.id && !isChild) reorderSession(fromId, session.id)
        }}
        onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY }) }}
        onClick={() => focusSession(session.id)}
        style={{
          paddingTop: isChild ? 7 : 10,
          paddingBottom: isChild ? 7 : 10,
          paddingRight: 14,
          paddingLeft: indentLeft,
          borderLeft: `2px solid ${isActive ? 'var(--red)' : 'transparent'}`,
          borderTop: dropOver ? '2px solid var(--red)' : '2px solid transparent',
          borderBottom: '1px solid var(--b1)',
          cursor: 'pointer',
          background: isActive ? 'var(--red-bg)' : isChild ? 'var(--s1)' : 'transparent',
          transition: 'background 80ms, border-left-color 80ms',
          display: 'flex', flexDirection: 'column',
        }}
        onMouseEnter={e => {
          if (!isActive) (e.currentTarget as HTMLElement).style.background = isChild ? 'rgba(80,55,30,0.05)' : 'rgba(80,55,30,0.03)'
        }}
        onMouseLeave={e => {
          if (!isActive) (e.currentTarget as HTMLElement).style.background = isChild ? 'var(--s1)' : 'transparent'
        }}
      >
        {/* Top row */}
        <div className="flex items-center gap-[5px] mb-[3px]">
          {/* Expand arrow — only for sessions with children */}
          {hasChildren ? (
            <button
              onClick={e => { e.stopPropagation(); setExpanded(o => !o) }}
              style={{
                width: 14, height: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--t3)', flexShrink: 0, padding: 0, borderRadius: 2,
                marginLeft: -4
              }}
              title={expanded ? 'Collapse advisors' : 'Expand advisors'}
            >
              <ExpandArrow expanded={expanded} />
            </button>
          ) : (
            <div style={{ width: isChild ? 0 : 10, flexShrink: 0 }} />
          )}

          <div style={{
            width: isChild ? 4 : 5, height: isChild ? 4 : 5, borderRadius: '50%', flexShrink: 0,
            background: session.status === 'offline' ? 'var(--t4)' : session.status === 'idle' ? 'var(--t4)' : 'var(--ok)',
            opacity: session.status === 'offline' ? 0.4 : 1
          }} />

          <span style={{
            fontSize: isChild ? 9 : 9.5,
            fontFamily: 'monospace',
            color: isActive ? 'var(--red)' : 'var(--t3)',
            letterSpacing: '0.03em'
          }}>
            [ {PRESET_LABELS[session.preset] ?? session.preset.toUpperCase()} ]
          </span>
          {!isChild && (
            <div className="flex items-center gap-[5px]" style={{ marginLeft: 'auto' }}>
              <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: 'var(--t3)' }}>
                {session.contextPercent}%
              </span>
              <div style={{ position: 'relative' }}>
                <button
                  onClick={handleKillClick}
                  title={killPending ? 'Click again to confirm kill' : 'Kill session'}
                  style={{
                    width: killPending ? 'auto' : 16,
                    minWidth: 16, height: 16,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: killPending ? 'rgba(157,6,32,0.12)' : 'none',
                    border: killPending ? '1px solid var(--red-bd)' : 'none',
                    cursor: 'pointer', borderRadius: 2, flexShrink: 0,
                    fontSize: killPending ? 9 : 12, lineHeight: 1,
                    padding: killPending ? '0 5px' : 0,
                    color: killPending ? 'var(--err)' : 'var(--t4)',
                    fontFamily: 'inherit', fontWeight: killPending ? 600 : 400,
                    transition: 'color 80ms, background 80ms',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={e => { if (!killPending) (e.currentTarget as HTMLElement).style.color = 'var(--err)' }}
                  onMouseLeave={e => { if (!killPending) (e.currentTarget as HTMLElement).style.color = 'var(--t4)' }}
                >
                  {killPending ? 'Kill?' : '×'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Title */}
        <div style={{
          fontSize: isChild ? 11 : 12,
          fontWeight: isActive ? 500 : 400,
          color: isActive ? 'var(--t1)' : isChild ? 'var(--t3)' : 'var(--t2)',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          letterSpacing: '-0.01em', lineHeight: 1.3,
          marginBottom: isChild ? 0 : 3,
          transition: 'color 80ms'
        }}>
          {session.label || session.lastRecap || 'Starting...'}
        </div>

        {/* Recap — top-level only */}
        {!isChild && session.lastRecap && (
          <div style={{
            fontSize: 10, color: 'var(--t3)', lineHeight: 1.45,
            fontStyle: 'italic', marginBottom: 7,
            display: '-webkit-box', WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical', overflow: 'hidden'
          }}>
            {session.lastRecap}
          </div>
        )}

        {/* Context bar — top-level only */}
        {!isChild && (
          <div style={{ height: 1, background: 'var(--b1)', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${session.contextPercent}%`,
              background: barColor(session.contextPercent),
              transition: 'width 2s ease'
            }} />
          </div>
        )}
      </div>

      {/* Right-click context menu */}
      {ctxMenu && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000 }} onClick={() => setCtxMenu(null)} />
          <div style={{
            position: 'fixed', left: ctxMenu.x, top: ctxMenu.y,
            zIndex: 1001, background: 'var(--s3)', border: '1px solid var(--b3)',
            borderRadius: 3, boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            padding: '4px 0', minWidth: 140
          }}>
            <button
              onClick={killSession}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(157,6,32,0.10)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '6px 12px', background: 'none', border: 'none',
                fontSize: 11.5, fontFamily: 'inherit', cursor: 'pointer',
                color: 'var(--err)', letterSpacing: '-0.01em'
              }}
            >
              Kill session
            </button>
          </div>
        </>
      )}

      {/* Child sessions (advisor tree) */}
      {hasChildren && expanded && children.map(child => (
        <SessionRow key={child.id} session={child} depth={depth + 1} />
      ))}
    </>
  )
}
