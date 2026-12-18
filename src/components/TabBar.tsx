import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { SessionState } from '../types'
import type { Pane } from '../store/sessionStore'

const PRESET_LABELS: Record<string, string> = {
  research: 'Deep Research', lint: 'Vault Doctor', tasks: 'Tasks', diary: 'Journal', blank: 'Blank',
  'weekly-summary': 'Weekly Review', prd: 'Project Spec', counsel: 'Counsel',
  terminal: 'Terminal', vanilla: 'Vanilla'
}

interface TabBarProps {
  pane: Pane
  tabs: SessionState[]
  activeId: string | null
  onSelect: (id: string) => void
  onClose:  (id: string) => void
  onKill:   (id: string) => void
  onReorder: (fromId: string, toId: string) => void
  onSidebarDrop: (id: string) => void
  onNewSession: () => void
  onDragStart: (id: string, pane: Pane) => void
  onDrop: (targetPane: Pane) => void
}

export default function TabBar({
  pane, tabs, activeId, onSelect, onClose, onKill, onReorder, onSidebarDrop, onNewSession, onDragStart, onDrop
}: TabBarProps) {
  const [dragOver, setDragOver] = useState(false)
  // Track which tab the dragged item is currently over, for the drop indicator
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const handleTabDrop = (fromId: string, toId: string) => {
    const isSamePane = tabs.some(t => t.id === fromId)
    if (isSamePane) {
      onReorder(fromId, toId)
    } else {
      onSidebarDrop(fromId)
    }
  }

  return (
    <div
      className="flex items-center flex-shrink-0"
      style={{
        height: 24,
        background: 'var(--s1)',
        borderBottom: '1px solid var(--b2)',
        overflowX: 'auto',
        overflowY: 'hidden',
        scrollbarWidth: 'none',
        position: 'relative',
        outline: dragOver ? '2px solid var(--red-bd)' : 'none',
        outlineOffset: -2
      }}
      onDragOver={e => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setDragOver(true)
      }}
      onDragLeave={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDragOver(false)
          setDragOverId(null)
        }
      }}
      onDrop={e => {
        e.preventDefault(); e.stopPropagation()
        setDragOver(false)
        setDragOverId(null)
        const sid = e.dataTransfer.getData('sessionId')
        const isTabDrag = e.dataTransfer.getData('fromTab') === 'true'
        if (!sid) return
        if (!isTabDrag) { onSidebarDrop(sid); return }
        // Dropped on empty tab bar area — if we have a tracked dragOverId use it,
        // otherwise append to end
        if (dragOverId && dragOverId !== sid) {
          handleTabDrop(sid, dragOverId)
        } else if (!dragOverId) {
          // Append to end: reorder to after the last tab
          const last = tabs[tabs.length - 1]
          if (last && last.id !== sid) handleTabDrop(sid, last.id)
          else onDrop(pane)
        }
      }}
    >
      {tabs.map(session => (
        <Tab
          key={session.id}
          session={session}
          active={session.id === activeId}
          onSelect={() => onSelect(session.id)}
          onClose={() => onClose(session.id)}
          onKill={() => onKill(session.id)}
          onDragStart={() => onDragStart(session.id, pane)}
          dragOverId={dragOverId}
          onTabDragEnter={() => setDragOverId(session.id)}
          onTabDragLeave={() => setDragOverId(prev => prev === session.id ? null : prev)}
          onDropOnTab={fromId => handleTabDrop(fromId, session.id)}
        />
      ))}

      {/* New session + */}
      <button
        onClick={onNewSession}
        title="New session in this pane"
        style={{
          flexShrink: 0,
          width: 22, height: 22,
          margin: '0 1px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'none', border: 'none',
          borderRadius: 2, cursor: 'pointer',
          color: 'var(--t4)',
          transition: 'color 80ms'
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--t2)' }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--t4)' }}
      >
        <Plus size={11} strokeWidth={2} />
      </button>
    </div>
  )
}

// ── Single Tab ───────────────────────────────────────────────────────────────

interface TabProps {
  session: SessionState
  active: boolean
  onSelect: () => void
  onClose: () => void
  onKill: () => void
  onDragStart: () => void
  onDropOnTab: (fromId: string) => void
  dragOverId: string | null
  onTabDragEnter: () => void
  onTabDragLeave: () => void
}

function Tab({ session, active, onSelect, onClose, onKill, onDragStart, onDropOnTab, dragOverId, onTabDragEnter, onTabDragLeave }: TabProps) {
  const [hovered, setHovered] = useState(false)
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null)
  const label = session.label || PRESET_LABELS[session.preset] || session.preset
  const isDropTarget = dragOverId === session.id

  return (
    <div
      draggable
      onDragStart={e => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('sessionId', session.id)
        e.dataTransfer.setData('fromTab', 'true')
        onDragStart()
      }}
      onDragEnter={e => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        onTabDragEnter()
      }}
      onDragOver={e => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        e.stopPropagation()
      }}
      onDragLeave={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) onTabDragLeave()
      }}
      onDrop={e => {
        e.preventDefault(); e.stopPropagation()
        onTabDragLeave()
        const fromId = e.dataTransfer.getData('sessionId')
        if (fromId && fromId !== session.id) onDropOnTab(fromId)
      }}
      onClick={onSelect}
      onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY }) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 4,
        height: 24, padding: '0 7px',
        flexShrink: 0, cursor: 'pointer',
        background: active ? 'var(--bg)' : 'transparent',
        borderRight: '1px solid var(--b2)',
        borderLeft: '2px solid transparent',
        borderBottom: active ? '2px solid var(--red)' : '2px solid transparent',
        transition: 'background 80ms',
        position: 'relative',
        maxWidth: 180, minWidth: 70,
        userSelect: 'none'
      }}
    >
      {/* Drop insertion line — appears at left edge when this tab is the drop target */}
      {isDropTarget && (
        <div style={{
          position: 'absolute', left: 0, top: 3, bottom: 3, width: 2,
          background: 'var(--red)', borderRadius: 1,
          boxShadow: '0 0 5px var(--red)',
          zIndex: 2
        }} />
      )}

      {/* Status pip */}
      <div style={{
        width: 4, height: 4, borderRadius: '50%', flexShrink: 0,
        background: session.status === 'idle' ? 'var(--t4)' : 'var(--ok)'
      }} />

      {/* Label */}
      <span style={{
        fontSize: 11,
        fontWeight: active ? 500 : 400,
        color: active ? 'var(--t1)' : 'var(--t3)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        flex: 1,
        letterSpacing: '-0.01em',
        transition: 'color 80ms'
      }}>
        {label}
      </span>

      {/* Context % */}
      {session.contextPercent > 0 && (
        <span style={{
          fontSize: 9.5, fontFamily: 'monospace',
          color: session.contextPercent >= 90 ? 'var(--err)'
               : session.contextPercent >= 80 ? 'var(--wrn)'
               : 'var(--t4)',
          flexShrink: 0
        }}>
          {session.contextPercent}%
        </span>
      )}

      {/* × — detaches from pane (does not kill); kill is right-click only */}
      <button
          onClick={e => { e.stopPropagation(); onClose() }}
          style={{
            width: 12, height: 12, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: 'none',
            borderRadius: 2, cursor: 'pointer',
            color: hovered || active ? 'var(--t3)' : 'transparent',
            padding: 0,
            transition: 'color 80ms, background 80ms'
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--t1)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = hovered || active ? 'var(--t3)' : 'transparent' }}
        >
          <X size={8} strokeWidth={2.5} />
        </button>

      {/* Right-click context menu */}
      {ctxMenu && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000 }} onClick={e => { e.stopPropagation(); setCtxMenu(null) }} />
          <div style={{
            position: 'fixed', left: ctxMenu.x, top: ctxMenu.y,
            zIndex: 1001, background: 'var(--s3)', border: '1px solid var(--b3)',
            borderRadius: 3, boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            padding: '4px 0', minWidth: 140
          }}>
            <button
              onClick={e => { e.stopPropagation(); onClose(); setCtxMenu(null) }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--red-bg)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '6px 12px', background: 'none', border: 'none',
                fontSize: 11.5, fontFamily: 'inherit', cursor: 'pointer',
                color: 'var(--t2)', letterSpacing: '-0.01em'
              }}
            >
              Detach from pane
            </button>
            <button
              onClick={e => { e.stopPropagation(); onKill(); setCtxMenu(null) }}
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
    </div>
  )
}
