import { useState } from 'react'
import type { CSSProperties } from 'react'
import { useStore } from '../store/sessionStore'
import type { LayoutMode } from '../store/sessionStore'
import SessionRow from './SessionRow'

// ── Layout thumbnails ─────────────────────────────────────────────────────────

function IconSingle({ active }: { active: boolean }) {
  const c = active ? 'var(--red)' : 'var(--b3)'
  return (
    <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
      <rect x="1" y="1" width="30" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
    </svg>
  )
}

function IconHalf({ active }: { active: boolean }) {
  const c = active ? 'var(--red)' : 'var(--b3)'
  return (
    <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
      <rect x="1" y="1" width="13" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="18" y="1" width="13" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
    </svg>
  )
}

function IconThirds({ active }: { active: boolean }) {
  const c = active ? 'var(--red)' : 'var(--b3)'
  return (
    <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
      <rect x="1"  y="1" width="8" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="12" y="1" width="8" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="23" y="1" width="8" height="18" rx="1.5" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
    </svg>
  )
}

function IconQuad({ active }: { active: boolean }) {
  const c = active ? 'var(--red)' : 'var(--b3)'
  return (
    <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
      <rect x="1"  y="1"  width="13" height="8"  rx="1" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="18" y="1"  width="13" height="8"  rx="1" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="1"  y="11" width="13" height="8"  rx="1" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
      <rect x="18" y="11" width="13" height="8"  rx="1" stroke={c} strokeWidth="1.5" fill={active ? 'var(--red-bg)' : 'none'} />
    </svg>
  )
}

// ── Layout picker popover ─────────────────────────────────────────────────────

const LAYOUTS: { mode: LayoutMode; label: string; Icon: React.FC<{ active: boolean }> }[] = [
  { mode: 'single', label: 'Single',  Icon: IconSingle },
  { mode: 'half',   label: '½ Split', Icon: IconHalf },
  { mode: 'thirds', label: 'Thirds',  Icon: IconThirds },
  { mode: 'quad',   label: 'Quad',    Icon: IconQuad },
]

function LayoutPicker({ current, onClose }: { current: LayoutMode; onClose: () => void }) {
  const { setLayoutMode } = useStore()

  const pick = (mode: LayoutMode) => {
    setLayoutMode(mode)
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 98 }} onClick={onClose} />
      <div style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        right: 0,
        zIndex: 99,
        background: 'var(--s3)',
        border: '1px solid var(--b3)',
        borderRadius: 4,
        padding: '10px 12px',
        boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
        width: 192,
      }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.10em', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: 9 }}>
          Layout
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {LAYOUTS.map(({ mode, label, Icon }) => (
            <button
              key={mode}
              onClick={() => pick(mode)}
              style={pickerBtn(current === mode)}
              title={label}
            >
              <Icon active={current === mode} />
              <span style={pickerLabel}>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

const pickerBtn = (active: boolean): CSSProperties => ({
  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
  padding: '7px 8px',
  background: active ? 'var(--red-bg)' : 'var(--s2)',
  border: `1px solid ${active ? 'var(--red-bd)' : 'var(--b2)'}`,
  borderRadius: 3, cursor: 'pointer',
  transition: 'background 80ms, border-color 80ms',
  fontFamily: 'inherit'
})

const pickerLabel: CSSProperties = {
  fontSize: 9, color: 'var(--t3)', letterSpacing: '0.02em', whiteSpace: 'nowrap'
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const { sessions, layoutMode, setNewSessionOpen } = useStore()
  const [layoutOpen, setLayoutOpen] = useState(false)

  return (
    <div
      className="flex flex-col"
      style={{
        width: '100%',
        minWidth: 0,
        height: '100%',
        background: 'var(--s1)',
        overflow: 'hidden'
      }}
    >
      {/* Header row — Sessions label + layout button on far right */}
      <div
        className="flex items-center flex-shrink-0 px-[14px]"
        style={{ height: 36, borderBottom: '1px solid var(--b1)', position: 'relative' }}
      >
        <span style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em', textTransform: 'uppercase', color: 'var(--t3)' }}>
          Sessions
        </span>

        {/* Right controls */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>

        {/* Layout picker trigger */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setLayoutOpen(o => !o)}
            title="Change layout"
            style={{
              height: 24, padding: '0 9px',
              background: layoutOpen || layoutMode !== 'single' ? 'var(--red-bg)' : 'none',
              border: `1px solid ${layoutOpen || layoutMode !== 'single' ? 'var(--red-bd)' : 'var(--b2)'}`,
              borderRadius: 3,
              color: layoutOpen || layoutMode !== 'single' ? 'var(--red)' : 'var(--t3)',
              fontSize: 11, fontFamily: 'inherit', fontWeight: 500,
              cursor: 'pointer', letterSpacing: '-0.01em',
              display: 'flex', alignItems: 'center', gap: 5,
              transition: 'color 80ms, border-color 80ms, background 80ms'
            }}
          >
            {layoutMode === 'single'  ? <IconSingle active={false} />
            : layoutMode === 'half'   ? <IconHalf active={false} />
            : layoutMode === 'thirds' ? <IconThirds active={false} />
            : <IconQuad active={false} />}
            Layout
          </button>
          {layoutOpen && (
            <LayoutPicker current={layoutMode} onClose={() => setLayoutOpen(false)} />
          )}
        </div>

        </div>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
        {sessions.length === 0 ? (
          <div className="px-4 pt-6" style={{ fontSize: 11, color: 'var(--t3)', lineHeight: 1.6 }}>
            No active sessions.
            <br />
            Launch one to get started.
          </div>
        ) : (
          sessions.filter(s => !s.parentId).map(s => <SessionRow key={s.id} session={s} />)
        )}
      </div>

      {/* Footer */}
      <div style={{ borderTop: '1px solid var(--b2)', padding: '10px 14px', flexShrink: 0 }}>
        <button
          onClick={() => setNewSessionOpen(true)}
          className="w-full flex items-center justify-center gap-[5px]"
          style={{
            height: 28,
            background: 'none',
            border: '1px solid var(--b2)',
            borderRadius: 2,
            color: 'var(--t3)',
            fontSize: 11.5,
            fontFamily: 'inherit',
            cursor: 'pointer',
            letterSpacing: '-0.01em',
            transition: 'color 80ms, border-color 80ms, background 80ms'
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement
            el.style.color = 'var(--t1)'
            el.style.background = 'rgba(128,80,40,0.04)'
            el.style.borderColor = 'var(--b3)'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement
            el.style.color = 'var(--t3)'
            el.style.background = 'none'
            el.style.borderColor = 'var(--b2)'
          }}
        >
          <span style={{ color: 'var(--red)', fontSize: 14, lineHeight: 1, fontWeight: 300 }}>+</span>
          New session
        </button>
      </div>
    </div>
  )
}
