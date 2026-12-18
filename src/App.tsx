import { useEffect, useRef, useState } from 'react'
import { useStore } from './store/sessionStore'
import Toolbar from './components/Toolbar'
import { evictTerminal } from './components/TerminalView'
import Sidebar from './components/Sidebar'
import MainPanel from './components/MainPanel'
import NewSessionModal from './components/NewSessionModal'
import SettingsPanel from './components/SettingsPanel'
import Toast from './components/Toast'

const SIDEBAR_MIN = 160   // below this threshold → snap collapse
const SIDEBAR_MAX = 480
const SIDEBAR_DEFAULT = 224

export default function App() {
  const {
    theme, setSessions, setNewSessionOpen, setTargetPane,
    sidebarCollapsed, setSidebarCollapsed,
    sidebarWidth, setSidebarWidth
  } = useStore()

  const [dragging, setDragging] = useState(false)
  const dragStartX = useRef(0)
  const dragStartW = useRef(SIDEBAR_DEFAULT)

  // Apply theme attribute whenever it changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // Merge sessions from main process on mount.
  // If the main process has running sessions (e.g. hot-reload), use those.
  // Otherwise leave persisted (offline) sessions intact so the user sees their history.
  useEffect(() => {
    if (window.beehive) {
      window.beehive.sessions.list().then(running => {
        if (running.length > 0) setSessions(running)
      })
    }
  }, [setSessions])

  // IPC listeners for session state pushed from main process
  useEffect(() => {
    if (!window.beehive) return
    const { updateSession, removeSession, addChildSession } = useStore.getState()

    // Strip `label` from ongoing state patches — label is only set on creation and
    // by the user's own rename action. Without this, every context%/recap update
    // resets a user-renamed tab back to the auto-generated name.
    const onState  = (id: string, patch: object) => {
      const { label: _label, ...rest } = patch as Record<string, unknown>
      updateSession(id, rest as never)
    }
    const onKilled = (id: string) => {
      // Advisor sessions are never killed via this event (they use session:state instead)
      // Only top-level sessions reach here
      evictTerminal(id)
      removeSession(id)
    }
    // Process ended on its own (e.g. Claude Code's folder-trust prompt answered "No, exit").
    // Keep the tab, mark it ended and show why, instead of removing it like a crash.
    const onExited = (id: string, info: unknown) => {
      evictTerminal(id)
      updateSession(id, { status: 'offline', exitInfo: info } as never)
    }
    const onChildAdded = (childSession: unknown) => addChildSession(childSession as never)

    window.beehive.on('session:state',       onState)
    window.beehive.on('session:killed',      onKilled)
    window.beehive.on('session:exited',      onExited)
    window.beehive.on('counsel:child-added', onChildAdded)

    return () => {
      window.beehive.off('session:state',       onState)
      window.beehive.off('session:killed',      onKilled)
      window.beehive.off('session:exited',      onExited)
      window.beehive.off('counsel:child-added', onChildAdded)
    }
  }, [])

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey)) return

      if (e.key === 'n' && !e.shiftKey) {
        e.preventDefault()
        setTargetPane('left')
        setNewSessionOpen(true)
      }
      if (e.key === 'n' && e.shiftKey) {
        e.preventDefault()
        window.beehive?.window.new()
      }
      if (e.key === '=' || e.key === '+') {
        e.preventDefault()
        useStore.setState(s => ({ termFontSize: Math.min(24, (s as never as { termFontSize: number }).termFontSize + 1) }))
      }
      if (e.key === '-') {
        e.preventDefault()
        useStore.setState(s => ({ termFontSize: Math.max(8, (s as never as { termFontSize: number }).termFontSize - 1) }))
      }
      if (e.key === '0') {
        e.preventDefault()
        useStore.setState({ termFontSize: 12.5 } as never)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setNewSessionOpen, setTargetPane])

  // Sidebar drag-to-resize — document-level so mouse can leave handle
  useEffect(() => {
    if (!dragging) return

    const onMove = (e: MouseEvent) => {
      const delta = e.clientX - dragStartX.current
      const next  = dragStartW.current + delta
      if (next < SIDEBAR_MIN) {
        setSidebarCollapsed(true)
        setSidebarWidth(SIDEBAR_DEFAULT) // reset for next expand
      } else {
        if (sidebarCollapsed) setSidebarCollapsed(false)
        setSidebarWidth(Math.min(SIDEBAR_MAX, next))
      }
    }

    const onUp = () => setDragging(false)

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup',   onUp)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup',   onUp)
    }
  }, [dragging, sidebarCollapsed, setSidebarCollapsed, setSidebarWidth])

  const handleDragHandleDown = (e: React.MouseEvent) => {
    e.preventDefault()
    dragStartX.current = e.clientX
    dragStartW.current = sidebarCollapsed ? 0 : sidebarWidth
    setDragging(true)
    if (sidebarCollapsed) setSidebarCollapsed(false)
  }

  const EASE = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
  const widthTransition = dragging ? 'none' : `width 220ms ${EASE}`

  return (
    <div className="flex flex-col h-full">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — always mounted, width collapses to 0 on hide */}
        <div style={{
          flexShrink: 0,
          width: sidebarCollapsed ? 0 : sidebarWidth,
          minWidth: 0,
          height: '100%',
          overflow: 'hidden',
          transition: widthTransition,
        }}>
          <Sidebar />
        </div>

        {/* Drag handle */}
        <div
          onMouseDown={!sidebarCollapsed ? handleDragHandleDown : undefined}
          style={{
            width: sidebarCollapsed ? 0 : 8,
            height: '100%',
            flexShrink: 0,
            cursor: sidebarCollapsed ? 'default' : 'col-resize',
            background: dragging ? 'var(--red-bg)' : 'transparent',
            borderLeft: sidebarCollapsed ? 'none' : `1px solid ${dragging ? 'var(--red-bd)' : 'var(--b3)'}`,
            transition: `width 220ms ${EASE}, border-color 80ms, background 80ms`,
            overflow: 'hidden',
            zIndex: 10,
            position: 'relative',
          }}
          onMouseEnter={e => {
            if (!dragging && !sidebarCollapsed) {
              (e.currentTarget as HTMLElement).style.borderLeftColor = 'var(--red-bd)'
              ;(e.currentTarget as HTMLElement).style.background = 'var(--red-bg)'
            }
          }}
          onMouseLeave={e => {
            if (!dragging && !sidebarCollapsed) {
              (e.currentTarget as HTMLElement).style.borderLeftColor = 'var(--b3)'
              ;(e.currentTarget as HTMLElement).style.background = 'transparent'
            }
          }}
        >
          {/* Grip dots — visible on hover */}
          {!sidebarCollapsed && (
            <div className="beehive-sidebar-grip" aria-hidden="true">
              <span /><span /><span />
            </div>
          )}
        </div>

        <MainPanel />
      </div>
      <NewSessionModal />
      <SettingsPanel />
      <Toast />
    </div>
  )
}
