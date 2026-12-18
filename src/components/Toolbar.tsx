import { useState } from 'react'
import { Settings } from 'lucide-react'
import { useStore } from '../store/sessionStore'
import HexLogo from './HexLogo'
import AboutModal from './AboutModal'

function IconSidebarToggle() {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" fill="none">
      <rect x="0.6" y="0.6" width="14.8" height="11.8" rx="1.8" stroke="currentColor" strokeWidth="1.2"/>
      <line x1="5.2" y1="0.6" x2="5.2" y2="12.4" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  )
}

export default function Toolbar() {
  const { setNewSessionOpen, setSettingsOpen, sidebarCollapsed, setSidebarCollapsed, sidebarWidth } = useStore()
  const [aboutOpen, setAboutOpen] = useState(false)

  return (
    <>
    <div
      style={{
        display: 'flex',
        height: 34,
        background: 'var(--s1)',
        borderBottom: '1px solid var(--b2)',
        userSelect: 'none',
        flexShrink: 0,
        WebkitAppRegion: 'drag'
      } as React.CSSProperties}
    >
      {/* Left section — matches sidebar width; collapse button lives here */}
      <div
        style={{
          flexShrink: 0,
          width: sidebarCollapsed ? 0 : sidebarWidth,
          minWidth: 0,
          overflow: 'hidden',
          borderRight: sidebarCollapsed ? 'none' : '1px solid var(--b2)',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          paddingLeft: sidebarCollapsed ? 0 : 80,
          justifyContent: 'flex-end',
          paddingRight: sidebarCollapsed ? 0 : 8,
          transition: 'width 220ms cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          WebkitAppRegion: 'no-drag'
        } as React.CSSProperties}
      >
        {!sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(true)}
            title="Hide sidebar"
            style={{
              width: 22, height: 22, padding: 0,
              background: 'none', border: 'none',
              borderRadius: 4, color: 'var(--t4)',
              cursor: 'pointer', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'color 120ms, background 120ms'
            }}
            onMouseEnter={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t2)'
              ;(e.currentTarget as HTMLElement).style.background = 'var(--s3)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t4)'
              ;(e.currentTarget as HTMLElement).style.background = 'none'
            }}
          >
            <IconSidebarToggle />
          </button>
        )}
      </div>

      {/* Right section — main toolbar */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 12,
          paddingRight: 12,
          minWidth: 0
        }}
      >
        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {/* Expand button — only visible when sidebar is collapsed */}
          {sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(false)}
              title="Show sidebar"
              style={{
                width: 22, height: 22, padding: 0,
                background: 'none', border: 'none',
                borderRadius: 4, color: 'var(--t3)',
                cursor: 'pointer', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginLeft: 68,  /* clear traffic lights (80 - 12 section padding) */
                transition: 'color 120ms, background 120ms'
              }}
              onMouseEnter={e => {
                ;(e.currentTarget as HTMLElement).style.color = 'var(--t1)'
                ;(e.currentTarget as HTMLElement).style.background = 'var(--s3)'
              }}
              onMouseLeave={e => {
                ;(e.currentTarget as HTMLElement).style.color = 'var(--t3)'
                ;(e.currentTarget as HTMLElement).style.background = 'none'
              }}
            >
              <IconSidebarToggle />
            </button>
          )}
          <HexLogo />
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.02em' }}>
            <span style={{ color: 'var(--logo)' }}>Bee</span><span style={{ color: 'var(--logo-accent)' }}>Hive</span>
          </span>
        </div>

        <div
          className="flex items-center gap-3"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button
            onClick={() => window.beehive?.window.new()}
            title="New Window (⌘⇧N)"
            style={{
              height: 22, padding: '0 8px',
              background: 'none', border: '1px solid var(--b2)',
              borderRadius: 2, color: 'var(--t3)', cursor: 'pointer',
              fontSize: 10.5, fontFamily: 'inherit', letterSpacing: '-0.01em',
              transition: 'color 80ms, border-color 80ms'
            }}
            onMouseEnter={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t1)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b3)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t3)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b2)'
            }}
          >
            ⌘⇧N
          </button>
          <button
            onClick={() => setAboutOpen(true)}
            style={{
              height: 22, padding: '0 8px',
              background: 'none', border: '1px solid var(--b2)',
              borderRadius: 2, color: 'var(--t3)', cursor: 'pointer',
              fontSize: 10.5, fontFamily: 'inherit', letterSpacing: '-0.01em',
              transition: 'color 80ms, border-color 80ms'
            }}
            onMouseEnter={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t1)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b3)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t3)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b2)'
            }}
          >
            About
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 22, height: 22,
              background: 'none', border: '1px solid var(--b2)',
              borderRadius: 2, color: 'var(--t3)', cursor: 'pointer',
              transition: 'color 80ms, border-color 80ms'
            }}
            onMouseEnter={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t1)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b3)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLElement).style.color = 'var(--t3)'
              ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--b2)'
            }}
          >
            <Settings size={11} strokeWidth={1.5} />
          </button>
          <button
            onClick={() => setNewSessionOpen(true)}
            style={{
              height: 22, padding: '0 9px',
              background: 'var(--red)', color: 'var(--bg)',
              border: 'none', borderRadius: 2,
              fontSize: 11, fontWeight: 500, fontFamily: 'inherit',
              cursor: 'pointer', letterSpacing: '-0.015em',
              transition: 'background 80ms'
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--red-hi)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--red)' }}
          >
            New session
          </button>
        </div>
      </div>
    </div>
    <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  )
}
