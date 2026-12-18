import { useState, useRef, useEffect, useCallback } from 'react'
import { PanelGroup, Panel, PanelResizeHandle } from 'react-resizable-panels'
import { useStore } from '../store/sessionStore'
import type { Pane } from '../store/sessionStore'
import TabBar from './TabBar'
import SessionHeader from './SessionHeader'
import TopicTimeline from './TopicTimeline'
import TerminalView, { evictTerminal } from './TerminalView'
import type { SessionState } from '../types'

const PAGE_SIZE = 6

// Row 1: Vanilla | Deep Research   Row 2: Terminal | Counsel   Row 3: Vault Doctor | Weekly Review   Row 4: Project Spec | Journal
const QUICK_LAUNCH = [
  { id: 'vanilla',        tag: '[ VANILLA ]',  label: 'Vanilla',       hint: 'Raw claude · no initial context',         initialPrompt: undefined as string | undefined },
  { id: 'research',       tag: '[ RESEARCH ]', label: 'Deep Research', hint: 'Vault + web · sourced · filed back',      initialPrompt: undefined as string | undefined },
  { id: 'terminal',       tag: '[ TERMINAL ]', label: 'Terminal',      hint: 'Raw shell · no claude',                   initialPrompt: undefined as string | undefined },
  { id: 'counsel',        tag: '[ COUNSEL ]',  label: 'Counsel',       hint: '5 advisors · chairman synthesis',         initialPrompt: undefined as string | undefined },
  { id: 'lint',           tag: '[ DOCTOR ]',   label: 'Vault Doctor',  hint: 'Stale claims · conflicts · broken links', initialPrompt: undefined as string | undefined },
  { id: 'weekly-summary', tag: '[ WEEKLY ]',   label: 'Weekly Review', hint: 'GTD review · vault · sessions · GitHub',  initialPrompt: undefined as string | undefined },
  { id: 'prd',            tag: '[ SPEC ]',     label: 'Project Spec',  hint: 'One-page spec · appetite · no-gos',       initialPrompt: undefined as string | undefined },
  { id: 'diary',          tag: '[ JOURNAL ]',  label: 'Journal',       hint: 'Session transcripts → work journal',      initialPrompt: undefined as string | undefined },
]

const PRESET_DETAIL: Record<string, string> = {
  vanilla:          'Blank Claude Code session with no initial instructions. Use this for ad-hoc questions, debugging, or any task where you want a clean context window.',
  research:         'Checks your vault first, then researches the gaps on the web with source verification and confidence levels. Files the findings back into the vault so research compounds.',
  terminal:         'Raw zsh shell with no Claude running. Use for direct command execution, git operations, scripts, or anything requiring pure terminal access.',
  counsel:          'Spawns 5 parallel advisors — Product Strategist, Engineer, Skeptic, User Advocate, and Optimist — each analyzing your question independently. A chairman synthesizes them into one recommendation.',
  lint:             'Vault health check: flags stale claims, contradictions and missing pages first, then broken links and orphans. Writes a dated report with a prioritized fix list.',
  'weekly-summary': 'GTD-style weekly review (get clear, get current, get creative) built from your vault notes, Claude Code sessions, git and GitHub activity.',
  prd:              'Turns an idea into a one-page Shape Up–style spec: appetite, problem, solution sketch, no-gos, rabbit holes and first steps. Saved to the vault.',
  diary:            'Reads recent Claude Code session transcripts and writes a factual day-by-day work journal into the vault — no manual logging.',
}

// ── Shared preset card with ⓘ info button ─────────────────────────────────────

function PresetQuickCard({
  id, tag, label, hint, onClick, size = 'large'
}: {
  id: string; tag: string; label: string; hint: string; onClick: () => void; size?: 'large' | 'small'
}) {
  const [infoOpen, setInfoOpen] = useState(false)
  const [tipPos, setTipPos] = useState({ top: 0, right: 0 })
  const iRef = useRef<HTMLDivElement>(null)
  const detail = PRESET_DETAIL[id]
  const infoText = detail || hint

  const handleInfoClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setInfoOpen(prev => {
      if (!prev && iRef.current) {
        const r = iRef.current.getBoundingClientRect()
        setTipPos({ top: r.bottom + 6, right: window.innerWidth - r.right })
      }
      return !prev
    })
  }, [])

  // Close when clicking anywhere outside
  useEffect(() => {
    if (!infoOpen) return
    const close = () => setInfoOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [infoOpen])

  return (
    <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <button
        onClick={onClick}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = 'var(--red-bd)'; el.style.background = 'var(--red-bg)'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = 'var(--b2)'; el.style.background = 'var(--s1)'
        }}
        style={{
          width: '100%', flex: 1,
          padding: size === 'large' ? '10px 12px' : '8px 10px',
          background: 'var(--s1)',
          border: '1px solid var(--b2)', borderRadius: 2,
          cursor: 'pointer', textAlign: 'left',
          transition: 'border-color 80ms, background 80ms', fontFamily: 'inherit'
        }}
      >
        <div style={{ fontSize: size === 'large' ? 9.5 : 9, fontFamily: 'monospace', color: 'var(--t3)', marginBottom: 3, letterSpacing: '0.04em' }}>{tag}</div>
        <div style={{ fontSize: size === 'large' ? 12 : 11, fontWeight: 500, color: 'var(--t1)', letterSpacing: '-0.01em' }}>{label}</div>
      </button>

      {/* ⓘ info button — click to toggle; tooltip uses position:fixed to escape overflow:auto clip */}
      {infoText && (
        <>
          <div
            ref={iRef}
            onClick={handleInfoClick}
            style={{
              position: 'absolute', top: 5, right: 5, zIndex: 10,
              width: 13, height: 13, borderRadius: '50%',
              background: infoOpen ? 'var(--t3)' : 'var(--b2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: 8,
              color: infoOpen ? 'var(--bg)' : 'var(--t4)',
              fontStyle: 'italic', fontWeight: 700, fontFamily: 'serif',
              transition: 'background 80ms, color 80ms', userSelect: 'none'
            }}
          >
            i
          </div>
          {infoOpen && (
            <div
              onClick={e => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: tipPos.top,
                right: tipPos.right,
                width: 220,
                background: 'var(--s3)',
                border: '1px solid var(--b3)',
                borderRadius: 3,
                padding: '8px 10px',
                fontSize: 10.5,
                color: 'var(--t2)',
                lineHeight: 1.6,
                zIndex: 9999,
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              }}
            >
              {infoText}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Centered launch grid (single layout, no sessions) ─────────────────────────

function CenteredEmptyState() {
  const { customAgents, addSession, defaultDir, setTargetPane, setNewSessionOpen, agentOrder, setAgentOrder, defaultModel, defaultEffort, setDefaultModel, setDefaultEffort } = useStore()
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const allItems = [
    ...QUICK_LAUNCH,
    ...customAgents.map(a => ({ id: a.id, tag: a.tag, label: a.name, hint: a.desc, initialPrompt: a.initialPrompt }))
  ]
  const ordered = agentOrder.length > 0 ? (() => {
    const map = new Map(allItems.map(i => [i.id, i]))
    const r = agentOrder.filter(id => map.has(id)).map(id => map.get(id)!)
    allItems.forEach(i => { if (!agentOrder.includes(i.id)) r.push(i) })
    return r
  })() : allItems

  const handleReorder = (fromId: string, toId: string) => {
    const from = ordered.findIndex(i => i.id === fromId)
    const to   = ordered.findIndex(i => i.id === toId)
    if (from === -1 || to === -1 || from === to) return
    const next = [...ordered]; const [mv] = next.splice(from, 1); next.splice(to, 0, mv)
    setAgentOrder(next.map(i => i.id))
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6" style={{ background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--t4)', letterSpacing: '0.12em', marginBottom: 8 }}>
          [ BEEHIVE ]
        </div>
        <div style={{ fontSize: 12, color: 'var(--t3)', letterSpacing: '-0.01em' }}>
          No active sessions — launch one below or press ⌘N
        </div>
      </div>

      <div style={{ width: 380 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: '1fr', gap: 6, maxHeight: 360, overflowY: 'auto' }}>
          {ordered.map(p => (
            <div
              key={p.id}
              draggable
              onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; setDraggedId(p.id) }}
              onDragOver={e => { e.preventDefault(); if (p.id !== draggedId) setDragOverId(p.id) }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverId(null) }}
              onDrop={e => { e.preventDefault(); if (draggedId && p.id !== draggedId) handleReorder(draggedId, p.id); setDraggedId(null); setDragOverId(null) }}
              onDragEnd={() => { setDraggedId(null); setDragOverId(null) }}
              style={{
                opacity: draggedId === p.id ? 0.08 : 1,
                outline: dragOverId === p.id ? '2px dashed var(--red-bd)' : 'none',
                outlineOffset: -2, borderRadius: 2, transition: 'opacity 150ms',
                height: '100%', display: 'flex', flexDirection: 'column'
              }}
            >
              <div style={{ opacity: dragOverId === p.id ? 0.25 : 1, transition: 'opacity 120ms', height: '100%', display: 'flex', flexDirection: 'column' }}>
              <PresetQuickCard
                id={p.id} tag={p.tag} label={p.label} hint={p.hint}
                onClick={() => { setTargetPane('left'); launchQuick(p.id, defaultDir, addSession, 'left', setTargetPane, p.initialPrompt, defaultModel, defaultEffort) }}
                size="large"
              />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Model + Effort row — applies to all quick-launch clicks ─── */}
      <div className="flex items-center gap-2" style={{ width: 380 }}>
        <select
          value={defaultModel}
          onChange={e => setDefaultModel(e.target.value)}
          style={{
            flex: 1, height: 26, padding: '0 8px',
            background: 'var(--s2)', border: '1px solid var(--b2)', borderRadius: 2,
            color: 'var(--t2)', fontSize: 10.5, fontFamily: 'inherit', cursor: 'pointer'
          }}
        >
          <option value="">Default</option>
          <option value="claude-opus-4-8">Opus 4.8</option>
          <option value="claude-sonnet-4-6">Sonnet 4.6</option>
          <option value="claude-sonnet-4-6[1m]">Sonnet 4.6 · 1M ctx (recommended)</option>
          <option value="claude-haiku-4-5-20251001">Haiku 4.5</option>
        </select>
        <select
          value={defaultEffort}
          onChange={e => setDefaultEffort(e.target.value)}
          style={{
            width: 100, height: 26, padding: '0 8px',
            background: 'var(--s2)', border: '1px solid var(--b2)', borderRadius: 2,
            color: 'var(--t2)', fontSize: 10.5, fontFamily: 'inherit', cursor: 'pointer'
          }}
        >
          <option value="">Effort</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="xhigh">XHigh</option>
          <option value="max">Max</option>
        </select>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => { setTargetPane('left'); setNewSessionOpen(true) }}
          style={{
            height: 28, padding: '0 14px', background: 'var(--red)', border: 'none',
            borderRadius: 2, color: 'var(--bg)', fontSize: 11.5, fontWeight: 500,
            fontFamily: 'inherit', cursor: 'pointer', letterSpacing: '-0.01em'
          }}
        >
          New session →
        </button>
        <button
          onClick={() => { setTargetPane('left'); setNewSessionOpen(true) }}
          style={{
            height: 28, padding: '0 12px', background: 'none',
            border: '1px solid var(--b2)', borderRadius: 2,
            color: 'var(--t3)', fontSize: 11, fontFamily: 'inherit', cursor: 'pointer'
          }}
        >
          Configure →
        </button>
      </div>
    </div>
  )
}

// ── Drag helpers — use dataTransfer so sidebar drags also work ───────────────

function getDragSession(e: React.DragEvent): string | null {
  return e.dataTransfer.getData('sessionId') || null
}

// ── Pane empty state — full drop zone ────────────────────────────────────────

function PaneEmpty({ pane }: { pane: Pane }) {
  const { addSession, defaultDir, setTargetPane, setNewSessionOpen, moveToPane,
          sessions, leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
          customAgents, agentOrder, setAgentOrder,
          defaultModel, defaultEffort } = useStore()
  const [dropOver, setDropOver] = useState(false)
  const [tileDraggedId, setTileDraggedId] = useState<string | null>(null)
  const [tileDragOverId, setTileDragOverId] = useState<string | null>(null)
  const allPanedIds = new Set([...leftTabs, ...rightTabs, ...bottomLeftTabs, ...bottomRightTabs])
  const detachedCount = sessions.filter(s => !s.parentId && !allPanedIds.has(s.id)).length

  const paneAllItems = [
    ...QUICK_LAUNCH,
    ...customAgents.map(a => ({ id: a.id, tag: a.tag, label: a.name, hint: a.desc, initialPrompt: a.initialPrompt }))
  ]
  const paneOrdered = agentOrder.length > 0 ? (() => {
    const map = new Map(paneAllItems.map(i => [i.id, i]))
    const r = agentOrder.filter(id => map.has(id)).map(id => map.get(id)!)
    paneAllItems.forEach(i => { if (!agentOrder.includes(i.id)) r.push(i) })
    return r
  })() : paneAllItems

  const handleQuick = (presetId: string, initialPrompt?: string) => {
    setTargetPane(pane)
    launchQuick(presetId, defaultDir, addSession, pane, setTargetPane, initialPrompt, defaultModel, defaultEffort)
  }

  const handleTileReorder = (fromId: string, toId: string) => {
    const from = paneOrdered.findIndex(i => i.id === fromId)
    const to   = paneOrdered.findIndex(i => i.id === toId)
    if (from === -1 || to === -1 || from === to) return
    const next = [...paneOrdered]; const [mv] = next.splice(from, 1); next.splice(to, 0, mv)
    setAgentOrder(next.map(i => i.id))
  }

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center gap-5"
      style={{
        background: dropOver ? 'var(--red-bg)' : 'var(--bg)',
        border: dropOver ? '2px dashed var(--red-bd)' : '2px dashed transparent',
        transition: 'background 120ms, border-color 120ms',
        position: 'relative',
      }}
      onDragOver={e => {
        if (e.dataTransfer.types.includes('fromsidebar')) { e.preventDefault(); setDropOver(true) }
      }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropOver(false) }}
      onDrop={e => {
        e.preventDefault()
        setDropOver(false)
        const id = getDragSession(e)
        if (id) moveToPane(id, pane)
      }}
    >
      {dropOver ? (
        <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--red)', letterSpacing: '0.10em', pointerEvents: 'none' }}>
          [ DROP TO MOVE HERE ]
        </div>
      ) : (
        <>
          <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--t4)', letterSpacing: '0.10em' }}>
            [ EMPTY PANE ]
          </div>
          {detachedCount > 0 && (
            <div style={{ fontSize: 10, color: 'var(--t4)', letterSpacing: '-0.01em' }}>
              {detachedCount} session{detachedCount > 1 ? 's' : ''} in sidebar — click to restore
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: '1fr', gap: 5, width: 300, maxHeight: 280, overflowY: 'auto' }}>
            {paneOrdered.map(p => (
              <div
                key={p.id}
                draggable
                onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; setTileDraggedId(p.id) }}
                onDragOver={e => { e.preventDefault(); e.stopPropagation(); if (p.id !== tileDraggedId) setTileDragOverId(p.id) }}
                onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setTileDragOverId(null) }}
                onDrop={e => { e.preventDefault(); e.stopPropagation(); if (tileDraggedId && p.id !== tileDraggedId) handleTileReorder(tileDraggedId, p.id); setTileDraggedId(null); setTileDragOverId(null) }}
                onDragEnd={() => { setTileDraggedId(null); setTileDragOverId(null) }}
                style={{
                  opacity: tileDraggedId === p.id ? 0.08 : 1,
                  outline: tileDragOverId === p.id ? '2px dashed var(--red-bd)' : 'none',
                  outlineOffset: -2, borderRadius: 2, transition: 'opacity 150ms',
                  height: '100%', display: 'flex', flexDirection: 'column'
                }}
              >
                <div style={{ opacity: tileDragOverId === p.id ? 0.25 : 1, transition: 'opacity 120ms', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <PresetQuickCard
                  id={p.id} tag={p.tag} label={p.label} hint={p.hint}
                  onClick={() => handleQuick(p.id, p.initialPrompt)}
                  size="small"
                />
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => { setTargetPane(pane); setNewSessionOpen(true) }}
            style={{
              height: 26, padding: '0 12px', background: 'none',
              border: '1px solid var(--b2)', borderRadius: 2,
              color: 'var(--t3)', fontSize: 11, fontFamily: 'inherit', cursor: 'pointer'
            }}
          >
            Configure →
          </button>
        </>
      )}
    </div>
  )
}

// ── Pane column ──────────────────────────────────────────────────────────────

interface PaneColProps {
  pane: Pane
  tabs: SessionState[]
  activeId: string | null
  onDragStart: (id: string, pane: Pane) => void
  onDrop: (targetPane: Pane) => void
}

function PaneCol({ pane, tabs, activeId, onDragStart, onDrop }: PaneColProps) {
  const { setLeftActive, setRightActive, setBottomLeftActive, setBottomRightActive,
          removeSession, detachFromPane, setTargetPane, setNewSessionOpen, moveToPane, reorderPane } = useStore()
  const active = tabs.find(s => s.id === activeId)
  const [sidebarDragOver, setSidebarDragOver] = useState(false)

  const handleSelect = (id: string) => {
    if (pane === 'left')             setLeftActive(id)
    else if (pane === 'right')       setRightActive(id)
    else if (pane === 'bottomLeft')  setBottomLeftActive(id)
    else                             setBottomRightActive(id)
  }

  const handleDetach = (id: string) => { detachFromPane(id) }

  const handleKill = (id: string) => {
    if (window.beehive) window.beehive.sessions.kill(id)
    evictTerminal(id)
    removeSession(id)
  }

  const handleSidebarDrop = (sid: string) => {
    moveToPane(sid, pane)
    setSidebarDragOver(false)
  }

  const handleNewSession = () => {
    setTargetPane(pane)
    setNewSessionOpen(true)
  }

  const isSidebarDrag = (e: React.DragEvent) =>
    e.dataTransfer.types.some(t => t.toLowerCase() === 'fromsidebar')

  return (
    <div
      className="flex flex-col h-full min-w-0"
      style={{ background: 'var(--bg)', position: 'relative' }}
      onDragEnter={e => { if (isSidebarDrag(e)) setSidebarDragOver(true) }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSidebarDragOver(false) }}
    >
      <TabBar
        pane={pane}
        tabs={tabs}
        activeId={activeId}
        onSelect={handleSelect}
        onClose={handleDetach}
        onKill={handleKill}
        onReorder={(from, to) => reorderPane(pane, from, to)}
        onSidebarDrop={handleSidebarDrop}
        onNewSession={handleNewSession}
        onDragStart={onDragStart}
        onDrop={onDrop}
      />

      {/* Full-pane overlay when a sidebar session is being dragged over a populated pane */}
      {sidebarDragOver && active && (
        <div
          style={{
            position: 'absolute', top: 24, left: 0, right: 0, bottom: 0,
            background: 'var(--red-bg)', border: '2px dashed var(--red-bd)',
            zIndex: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: 'all'
          }}
          onDragOver={e => e.preventDefault()}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSidebarDragOver(false) }}
          onDrop={e => {
            e.preventDefault()
            const sid = e.dataTransfer.getData('sessionId')
            if (sid) handleSidebarDrop(sid)
          }}
        >
          <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--red)', letterSpacing: '0.08em', pointerEvents: 'none' }}>
            [ ADD TO PANE ]
          </div>
        </div>
      )}

      {active ? (
        <div
          className="flex flex-col flex-1 min-h-0"
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault()
            const sid = e.dataTransfer.getData('sessionId')
            if (sid && sid !== activeId) { moveToPane(sid, pane); return }
            onDrop(pane)
          }}
        >
          <SessionHeader session={active} onKill={() => handleKill(active.id)} />
          <TopicTimeline topics={active.topics} />
          {active.status === 'offline' ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3" style={{ background: 'var(--bg)' }}>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--t4)', letterSpacing: '0.10em' }}>[ SESSION ENDED ]</div>
              <div style={{ fontSize: 11, color: 'var(--t3)', letterSpacing: '-0.01em', maxWidth: 520, textAlign: 'center', lineHeight: 1.6 }}>
                {exitMessage(active.exitInfo)}
              </div>
              {active.exitInfo?.tail && (
                <pre style={{
                  maxWidth: '80%', maxHeight: 220, overflow: 'auto', margin: 0, padding: '8px 12px',
                  fontSize: 10.5, fontFamily: 'monospace', color: 'var(--t3)', whiteSpace: 'pre-wrap',
                  border: '1px solid var(--t4)', borderRadius: 6
                }}>{active.exitInfo.tail}</pre>
              )}
            </div>
          ) : (
            <TerminalView sessionId={active.id} />
          )}
        </div>
      ) : (
        <PaneEmpty pane={pane} />
      )}
    </div>
  )
}

function exitMessage(info: SessionState['exitInfo']): string {
  if (!info) return 'This session is from a previous run — use Relaunch to restore it'
  if (info.reason === 'trust')
    return 'Claude Code closed because this folder isn\'t trusted yet. Click Relaunch, then press ↓ to highlight "Yes, I trust this folder" and press Enter. You only need to do this once per folder.'
  if (info.reason === 'not-found')
    return 'The claude command wasn\'t found in your login shell. Install Claude Code (npm i -g @anthropic-ai/claude-code) or add it to your PATH in ~/.zprofile, then click Relaunch.'
  return `The session ended (exit code ${info.exitCode}). Its last output is below — click Relaunch to start it again.`
}

// ── Main panel ───────────────────────────────────────────────────────────────

export default function MainPanel() {
  const {
    sessions,
    leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
    leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId,
    layoutMode, setLayoutMode,
    setNewSessionOpen, addSession, defaultDir, moveToPane, setTargetPane
  } = useStore()

  const dragRef = useRef<{ id: string; pane: Pane } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dropZoneHover, setDropZoneHover] = useState(false)
  const [quadHover, setQuadHover] = useState<'bottomLeft' | 'bottomRight' | null>(null)

  const leftSessions       = leftTabs.map(id => sessions.find(s => s.id === id)).filter(Boolean) as SessionState[]
  const rightSessions      = rightTabs.map(id => sessions.find(s => s.id === id)).filter(Boolean) as SessionState[]
  const bottomLeftSessions = bottomLeftTabs.map(id => sessions.find(s => s.id === id)).filter(Boolean) as SessionState[]
  const bottomRightSessions = bottomRightTabs.map(id => sessions.find(s => s.id === id)).filter(Boolean) as SessionState[]

  const handleDragStart = (id: string, pane: Pane) => {
    dragRef.current = { id, pane }
    setIsDragging(true)
  }

  const handleDrop = (targetPane: Pane) => {
    // Accept both tab-bar drags (dragRef) and sidebar drags (dataTransfer resolved upstream)
    if (!dragRef.current) return
    const { id, pane: srcPane } = dragRef.current
    dragRef.current = null
    setIsDragging(false)
    setDropZoneHover(false)
    if (srcPane !== targetPane) moveToPane(id, targetPane)
  }

  const handleDragEnd = () => {
    dragRef.current = null
    setIsDragging(false)
    setDropZoneHover(false)
    setQuadHover(null)
  }

  const handleQuadDrop = (e: React.DragEvent, targetPane: 'bottomLeft' | 'bottomRight') => {
    e.preventDefault()
    setLayoutMode('quad')
    setQuadHover(null)
    setIsDragging(false)
    setDropZoneHover(false)
    const id = e.dataTransfer.getData('sessionId')
    if (id) {
      moveToPane(id, targetPane)
      dragRef.current = null
    } else if (dragRef.current) {
      moveToPane(dragRef.current.id, targetPane)
      dragRef.current = null
    }
  }

  // Reset drag state when any drag ends (including sidebar drags that bypass handleDragEnd)
  useEffect(() => {
    const reset = () => {
      setIsDragging(false)
      setDropZoneHover(false)
      setQuadHover(null)
      dragRef.current = null
    }
    document.addEventListener('dragend', reset)
    return () => document.removeEventListener('dragend', reset)
  }, [])

  // Detect sidebar drags (not tab drags) entering the panel so split zone becomes visible
  const onPanelDragEnter = (e: React.DragEvent) => {
    if (e.dataTransfer.types.some(t => t.toLowerCase() === 'fromsidebar')) {
      setIsDragging(true)
    }
  }

  // ── Quad layout (2×2) ────────────────────────────────────────────────────────
  // Note: layout checks come FIRST so selecting a layout when no sessions shows
  // the correct multi-pane empty-pane structure (PaneCol → PaneEmpty).
  if (layoutMode === 'quad') {
    return (
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minWidth: 0 }} onDragEnd={handleDragEnd} onDragEnter={onPanelDragEnter}>
        <PanelGroup direction="horizontal" style={{ flex: 1 }}>
          <Panel minSize={20} defaultSize={50}>
            <PanelGroup direction="vertical">
              <Panel minSize={15} defaultSize={50}>
                <PaneCol pane="left" tabs={leftSessions} activeId={leftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
              </Panel>
              <PanelResizeHandle className="beehive-resize-handle-h" />
              <Panel minSize={15} defaultSize={50}>
                <PaneCol pane="bottomLeft" tabs={bottomLeftSessions} activeId={bottomLeftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
              </Panel>
            </PanelGroup>
          </Panel>
          <PanelResizeHandle className="beehive-resize-handle" />
          <Panel minSize={20} defaultSize={50}>
            <PanelGroup direction="vertical">
              <Panel minSize={15} defaultSize={50}>
                <PaneCol pane="right" tabs={rightSessions} activeId={rightActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
              </Panel>
              <PanelResizeHandle className="beehive-resize-handle-h" />
              <Panel minSize={15} defaultSize={50}>
                <PaneCol pane="bottomRight" tabs={bottomRightSessions} activeId={bottomRightActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
    )
  }

  // ── Thirds layout (left | right | bottomLeft) ────────────────────────────────
  if (layoutMode === 'thirds') {
    return (
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minWidth: 0 }} onDragEnd={handleDragEnd} onDragEnter={onPanelDragEnter}>
        <PanelGroup direction="horizontal" style={{ flex: 1 }}>
          <Panel minSize={15} defaultSize={33}>
            <PaneCol pane="left" tabs={leftSessions} activeId={leftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
          </Panel>
          <PanelResizeHandle className="beehive-resize-handle" />
          <Panel minSize={15} defaultSize={34}>
            <PaneCol pane="right" tabs={rightSessions} activeId={rightActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
          </Panel>
          <PanelResizeHandle className="beehive-resize-handle" />
          <Panel minSize={15} defaultSize={33}>
            <PaneCol pane="bottomLeft" tabs={bottomLeftSessions} activeId={bottomLeftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
          </Panel>
        </PanelGroup>
      </div>
    )
  }

  // ── Half layout (left | right) ───────────────────────────────────────────────
  if (layoutMode === 'half') {
    return (
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minWidth: 0, position: 'relative' }} onDragEnd={handleDragEnd} onDragEnter={onPanelDragEnter}>
        <PanelGroup direction="horizontal" style={{ flex: 1 }}>
          <Panel minSize={20} defaultSize={50}>
            <PaneCol pane="left" tabs={leftSessions} activeId={leftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
          </Panel>
          <PanelResizeHandle className="beehive-resize-handle" />
          <Panel minSize={20} defaultSize={50}>
            <PaneCol pane="right" tabs={rightSessions} activeId={rightActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />
          </Panel>
        </PanelGroup>
        {isDragging && (
          <>
            <div
              style={{
                position: 'absolute', left: 0, bottom: 0, height: '30%', width: '50%',
                background: quadHover === 'bottomLeft' ? 'var(--red-bg)' : 'rgba(157,6,32,0.06)',
                borderTop: `2px dashed ${quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--red-bd)'}`,
                borderRight: `1px dashed ${quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--red-bd)'}`,
                zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 120ms, border-color 120ms', cursor: 'copy'
              }}
              onDragOver={e => { e.preventDefault(); setQuadHover('bottomLeft') }}
              onDragLeave={() => setQuadHover(null)}
              onDrop={e => handleQuadDrop(e, 'bottomLeft')}
            >
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--t4)', letterSpacing: '0.06em', pointerEvents: 'none' }}>[ 4-PANE ↙ ]</div>
            </div>
            <div
              style={{
                position: 'absolute', right: 0, bottom: 0, height: '30%', width: '50%',
                background: quadHover === 'bottomRight' ? 'var(--red-bg)' : 'rgba(157,6,32,0.06)',
                borderTop: `2px dashed ${quadHover === 'bottomRight' ? 'var(--red)' : 'var(--red-bd)'}`,
                borderLeft: `1px dashed ${quadHover === 'bottomRight' ? 'var(--red)' : 'var(--red-bd)'}`,
                zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 120ms, border-color 120ms', cursor: 'copy'
              }}
              onDragOver={e => { e.preventDefault(); setQuadHover('bottomRight') }}
              onDragLeave={() => setQuadHover(null)}
              onDrop={e => handleQuadDrop(e, 'bottomRight')}
            >
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: quadHover === 'bottomRight' ? 'var(--red)' : 'var(--t4)', letterSpacing: '0.06em', pointerEvents: 'none' }}>[ 4-PANE ↘ ]</div>
            </div>
          </>
        )}
      </div>
    )
  }

  // ── Single pane ──────────────────────────────────────────────────────────────
  // Show centered launch grid when no sessions exist in single layout
  if (sessions.length === 0) return <CenteredEmptyState />

  return (
    <div
      style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}
      onDragEnd={handleDragEnd}
      onDragEnter={onPanelDragEnter}
    >
      <PaneCol pane="left" tabs={leftSessions} activeId={leftActiveId} onDragStart={handleDragStart} onDrop={handleDrop} />

      {/* Right-edge drag-to-split zone — stops before bottom to leave room for quad zones */}
      {isDragging && (
        <div
          style={{
            position: 'absolute', right: 0, top: 24, bottom: '30%', width: '30%',
            background: dropZoneHover ? 'var(--red-bg)' : 'rgba(157,6,32,0.06)',
            borderLeft: `2px dashed ${dropZoneHover ? 'var(--red)' : 'var(--red-bd)'}`,
            zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 120ms, border-color 120ms',
            cursor: 'copy'
          }}
          onDragOver={e => { e.preventDefault(); setDropZoneHover(true) }}
          onDragLeave={() => setDropZoneHover(false)}
          onDrop={e => {
            e.preventDefault()
            setLayoutMode('half')
            const id = e.dataTransfer.getData('sessionId')
            if (id) {
              moveToPane(id, 'right')
              setIsDragging(false)
              setDropZoneHover(false)
              dragRef.current = null
            } else {
              handleDrop('right')
            }
          }}
        >
          <div style={{ fontSize: 10, fontFamily: 'monospace', color: dropZoneHover ? 'var(--red)' : 'var(--t4)', letterSpacing: '0.06em', pointerEvents: 'none' }}>
            [ SPLIT RIGHT ]
          </div>
        </div>
      )}

      {/* Bottom quad drop zones */}
      {isDragging && (
        <>
          <div
            style={{
              position: 'absolute', left: 0, bottom: 0, height: '30%', width: '50%',
              background: quadHover === 'bottomLeft' ? 'var(--red-bg)' : 'rgba(157,6,32,0.06)',
              borderTop: `2px dashed ${quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--red-bd)'}`,
              borderRight: `1px dashed ${quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--red-bd)'}`,
              zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 120ms, border-color 120ms', cursor: 'copy'
            }}
            onDragOver={e => { e.preventDefault(); setQuadHover('bottomLeft') }}
            onDragLeave={() => setQuadHover(null)}
            onDrop={e => handleQuadDrop(e, 'bottomLeft')}
          >
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: quadHover === 'bottomLeft' ? 'var(--red)' : 'var(--t4)', letterSpacing: '0.06em', pointerEvents: 'none' }}>[ 4-PANE ↙ ]</div>
          </div>
          <div
            style={{
              position: 'absolute', right: 0, bottom: 0, height: '30%', width: '50%',
              background: quadHover === 'bottomRight' ? 'var(--red-bg)' : 'rgba(157,6,32,0.06)',
              borderTop: `2px dashed ${quadHover === 'bottomRight' ? 'var(--red)' : 'var(--red-bd)'}`,
              borderLeft: `1px dashed ${quadHover === 'bottomRight' ? 'var(--red)' : 'var(--red-bd)'}`,
              zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 120ms, border-color 120ms', cursor: 'copy'
            }}
            onDragOver={e => { e.preventDefault(); setQuadHover('bottomRight') }}
            onDragLeave={() => setQuadHover(null)}
            onDrop={e => handleQuadDrop(e, 'bottomRight')}
          >
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: quadHover === 'bottomRight' ? 'var(--red)' : 'var(--t4)', letterSpacing: '0.06em', pointerEvents: 'none' }}>[ 4-PANE ↘ ]</div>
          </div>
        </>
      )}
    </div>
  )
}

async function launchQuick(
  presetId: string,
  defaultDir: string,
  addSession: (s: SessionState) => void,
  pane: Pane,
  setTargetPane: (p: Pane) => void,
  initialPrompt?: string,
  model?: string,
  effort?: string
) {
  setTargetPane(pane)
  if (!window.beehive) {
    addSession({
      id: crypto.randomUUID(), label: presetId, preset: presetId,
      workingDir: defaultDir, contextPercent: 0, contextLabel: '0k/200k',
      lastRecap: '', autoMode: true, status: 'running',
      createdAt: Date.now(), topics: ['Starting…']
    })
    return
  }
  const cols = Math.floor((window.innerWidth - 224) / 8.5)
  const rows = Math.floor((window.innerHeight - 110) / 21)
  try {
    const session = await window.beehive.sessions.create({
      preset: presetId, workingDir: defaultDir, cols, rows, initialPrompt,
      model: model || undefined,
      effort: effort || undefined
    })
    addSession(session)
  } catch { /* user can use modal for error feedback */ }
}
