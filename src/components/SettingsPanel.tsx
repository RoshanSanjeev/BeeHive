import { useStore } from '../store/sessionStore'
import type { Theme } from '../types'
import { X, ExternalLink } from 'lucide-react'

const PORSCHE_IG = 'https://www.instagram.com/p/DY5Qsd6CfZz/?img_index=2'

const THEMES: { id: Theme; name: string; sub: string; swatches: string[]; link?: string }[] = [
  {
    id: 'dark',
    name: 'Dark',
    sub: 'Black base + bright yellow',
    swatches: ['#0d0d0d', '#141414', '#F5C200', '#e8e8e8']
  },
  {
    id: 'light',
    name: 'Light',
    sub: 'White base + amber accent',
    swatches: ['#ffffff', '#f5f5f5', '#B09018', '#0d0d0d']
  },
  {
    id: 'porsche',
    name: "Roshan's Colorway",
    sub: 'Porsche 911 GT3 RS — Sonderwunsch',
    swatches: ['#F2EDE3', '#EAE4D8', '#9D0620', '#1A1008'],
    link: PORSCHE_IG
  },
]

export default function SettingsPanel() {
  const { settingsOpen, setSettingsOpen, theme, setTheme, defaultDir, setDefaultDir, setNewSessionOpen } = useStore()

  if (!settingsOpen) return null

  return (
    <div
      className="fixed inset-0 flex items-start justify-end"
      style={{ zIndex: 60, background: 'var(--overlay-bg)' }}
      onClick={e => { if (e.target === e.currentTarget) setSettingsOpen(false) }}
    >
      <div style={{
        width: 320, height: '100%',
        background: 'var(--s1)',
        borderLeft: '1px solid var(--b2)',
        display: 'flex', flexDirection: 'column'
      }}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 flex-shrink-0" style={{ height: 48, borderBottom: '1px solid var(--b2)' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--t1)', letterSpacing: '-0.01em' }}>
            Settings
          </span>
          <button
            onClick={() => setSettingsOpen(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)', display: 'flex', alignItems: 'center' }}
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: 12 }}>
            Colorway
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {THEMES.map(t => (
              <div
                key={t.id}
                onClick={() => setTheme(t.id)}
                style={{
                  padding: '12px 14px',
                  border: `1px solid ${theme === t.id ? 'var(--red-bd)' : 'var(--b2)'}`,
                  borderRadius: 2,
                  background: theme === t.id ? 'var(--red-bg)' : 'var(--s2)',
                  cursor: 'pointer',
                  transition: 'border-color 80ms, background 80ms'
                }}
              >
                {/* Swatches */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                  {t.swatches.map((c, i) => (
                    <div key={i} style={{
                      width: 18, height: 18, borderRadius: 2,
                      background: c,
                      border: '1px solid rgba(128,80,40,0.15)'
                    }} />
                  ))}
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--t1)', marginBottom: 2, letterSpacing: '-0.01em' }}>
                      {t.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--t3)' }}>
                      {t.sub}
                    </div>
                  </div>

                  {/* Instagram reference link — only on the Porsche card */}
                  {t.link && (
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        if (window.beehive?.shell) {
                          window.beehive.shell.openExternal(t.link!)
                        } else {
                          window.open(t.link, '_blank')
                        }
                      }}
                      title="View the Porsche that inspired this colorway"
                      style={{
                        flexShrink: 0,
                        display: 'flex', alignItems: 'center', gap: 4,
                        background: 'none',
                        border: '1px solid var(--b2)',
                        borderRadius: 2,
                        height: 22, padding: '0 7px',
                        color: 'var(--t3)',
                        fontSize: 9.5,
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                        letterSpacing: '0.02em',
                        transition: 'color 80ms, border-color 80ms'
                      }}
                      onMouseEnter={e => {
                        const el = e.currentTarget as HTMLElement
                        el.style.color = 'var(--red)'
                        el.style.borderColor = 'var(--red-bd)'
                      }}
                      onMouseLeave={e => {
                        const el = e.currentTarget as HTMLElement
                        el.style.color = 'var(--t3)'
                        el.style.borderColor = 'var(--b2)'
                      }}
                    >
                      <ExternalLink size={9} strokeWidth={2} />
                      Inspo
                    </button>
                  )}
                </div>

                {theme === t.id && (
                  <div style={{ marginTop: 6, fontSize: 9.5, fontFamily: 'monospace', color: 'var(--red)', letterSpacing: '0.04em' }}>
                    [ ACTIVE ]
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, borderTop: '1px solid var(--b1)', paddingTop: 16 }}>
            <div style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: 10 }}>
              Default directory
            </div>
            <input
              value={defaultDir}
              onChange={e => setDefaultDir(e.target.value)}
              style={{
                width: '100%', height: 30, padding: '0 10px',
                background: 'var(--s2)', border: '1px solid var(--b2)',
                borderRadius: 2, color: 'var(--t1)',
                fontSize: 11, fontFamily: 'monospace', outline: 'none'
              }}
            />
          </div>

          <div style={{ marginTop: 24, borderTop: '1px solid var(--b1)', paddingTop: 16 }}>
            <div style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: 10 }}>
              Agents
            </div>
            <p style={{ fontSize: 11, color: 'var(--t3)', marginBottom: 12, lineHeight: 1.55 }}>
              Create and edit custom agent presets with their own initial prompts and working directories.
            </p>
            <button
              onClick={() => { setSettingsOpen(false); setNewSessionOpen(true) }}
              style={{
                width: '100%', height: 30, padding: '0 12px',
                background: 'var(--s2)', border: '1px solid var(--b2)',
                borderRadius: 2, color: 'var(--t2)',
                fontSize: 11.5, fontFamily: 'inherit', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'border-color 80ms, color 80ms'
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement
                el.style.color = 'var(--red)'; el.style.borderColor = 'var(--red-bd)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement
                el.style.color = 'var(--t2)'; el.style.borderColor = 'var(--b2)'
              }}
            >
              + Configure agents
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
