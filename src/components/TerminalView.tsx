import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { useStore } from '../store/sessionStore'
import type { Theme } from '../types'
import '@xterm/xterm/css/xterm.css'

function buildTheme(t: Theme) {
  if (t === 'porsche') return {
    background: '#F2EDE3', foreground: '#1A1008',
    cursor: '#9D0620', cursorAccent: '#F2EDE3',
    // Dark anchors — ANSI "black" must be dark to be readable on cream
    black: '#1E1410',  brightBlack: '#6A5040',
    red: '#8A1818',    brightRed: '#B02020',
    green: '#1A5535',  brightGreen: '#2A7A50',
    yellow: '#8A5A10', brightYellow: '#B07820',
    blue: '#1A4070',   brightBlue: '#2A6090',
    magenta: '#4A3068',brightMagenta: '#6A5090',
    cyan: '#1A5050',   brightCyan: '#2A7070',
    white: '#C4B4A0',  brightWhite: '#E4D8CC',
    selectionBackground: 'rgba(157,6,32,0.18)'
  }
  if (t === 'dark') return {
    background: '#0d0d0d', foreground: '#e8e8e8',
    cursor: '#E8B800', cursorAccent: '#0d0d0d',
    black: '#1c1c1c',  brightBlack: '#585858',
    red: '#b84848',    brightRed: '#e05555',
    green: '#4e9e6e',  brightGreen: '#60bb85',
    yellow: '#b89040', brightYellow: '#d4aa55',
    blue: '#4e82b8',   brightBlue: '#6aa0d8',
    magenta: '#8878b8',brightMagenta: '#a090d0',
    cyan: '#489098',   brightCyan: '#60aab5',
    white: '#b0b0b0',  brightWhite: '#e8e8e8',
    selectionBackground: 'rgba(232,184,0,0.22)'
  }
  if (t === 'light') return {
    background: '#ffffff', foreground: '#0d0d0d',
    cursor: '#9A7000', cursorAccent: '#ffffff',
    black: '#c0c0c0',  brightBlack: '#888888',
    red: '#8a2e2e',    brightRed: '#b84040',
    green: '#2e7d52',  brightGreen: '#3d9966',
    yellow: '#8a6a20', brightYellow: '#b88830',
    blue: '#2e5c8a',   brightBlue: '#4070aa',
    magenta: '#5858a0',brightMagenta: '#7070b8',
    cyan: '#3a7080',   brightCyan: '#4a8898',
    white: '#505050',  brightWhite: '#0d0d0d',
    selectionBackground: 'rgba(154,112,0,0.18)'
  }
  // basic — matches Claude's native dark UI + standard ANSI terminal palette
  return {
    background: '#0d0d0d', foreground: '#e8e8e8',
    cursor: '#D97757', cursorAccent: '#0d0d0d',
    black: '#1c1c1c',  brightBlack: '#585858',
    red: '#b84848',    brightRed: '#e05555',
    green: '#4e9e6e',  brightGreen: '#60bb85',
    yellow: '#b89040', brightYellow: '#d4aa55',
    blue: '#4e82b8',   brightBlue: '#6aa0d8',
    magenta: '#8878b8',brightMagenta: '#a090d0',
    cyan: '#489098',   brightCyan: '#60aab5',
    white: '#b0b0b0',  brightWhite: '#e8e8e8',
    selectionBackground: 'rgba(217,119,87,0.22)'
  }
}

// ── Module-level terminal cache ──────────────────────────────────────────────
// Survives React remounts — preserves xterm buffer when sessions move between panes.

interface CacheEntry {
  term: Terminal
  fit: FitAddon
  el: HTMLDivElement
  onOutput: (id: string, data: string) => void
  ro: ResizeObserver
  rafId: number | null
}

const cache = new Map<string, CacheEntry>()

export function evictTerminal(id: string) {
  const e = cache.get(id)
  if (!e) return
  if (e.rafId !== null) cancelAnimationFrame(e.rafId)
  e.ro.disconnect()
  if (window.beehive) window.beehive.off('session:output', e.onOutput)
  e.term.dispose()
  if (e.el.parentElement) e.el.parentElement.removeChild(e.el)
  cache.delete(id)
}

// ── Component ────────────────────────────────────────────────────────────────

export default function TerminalView({ sessionId }: { sessionId: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const theme        = useStore(s => s.theme)
  const termFontSize = useStore(s => s.termFontSize)

  // Sync theme to cached terminal instance when theme changes
  useEffect(() => {
    const e = cache.get(sessionId)
    if (e) e.term.options.theme = buildTheme(theme)
  }, [theme, sessionId])

  // Sync font size + refit + resize PTY when zoom changes
  useEffect(() => {
    const e = cache.get(sessionId)
    if (!e) return
    e.term.options.fontSize = termFontSize
    e.fit.fit()
    localStorage.setItem('termFontSize', String(termFontSize))
    if (window.beehive) window.beehive.sessions.resize(sessionId, e.term.cols, e.term.rows)
  }, [termFontSize, sessionId])

  // Mount: attach (or create-then-attach) the persistent terminal DOM node
  useEffect(() => {
    if (!containerRef.current) return
    const container = containerRef.current

    const existing = cache.get(sessionId)
    if (existing) {
      // Session moved to a different pane — reattach preserved DOM node (buffer intact)
      container.appendChild(existing.el)
      // Small delay lets the container fully layout before fitting
      setTimeout(() => {
        existing.fit.fit()
        existing.term.refresh(0, existing.term.rows - 1)
        if (window.beehive) {
          window.beehive.sessions.resize(sessionId, existing.term.cols, existing.term.rows)
        }
        existing.term.scrollToBottom()
      }, 30)
    } else {
      // First mount for this session — create terminal
      const el = document.createElement('div')
      el.style.cssText = 'width:100%;height:100%;position:relative;'
      container.appendChild(el)

      const term = new Terminal({
        theme: buildTheme(useStore.getState().theme),
        fontFamily: "'JetBrains Mono', 'Menlo', monospace",
        fontSize: useStore.getState().termFontSize,
        lineHeight: 1.75,
        cursorBlink: true,
        allowTransparency: false,
        scrollback: 5000
      })
      const fit = new FitAddon()
      term.loadAddon(fit)
      term.open(el)
      fit.fit()

      term.onData(data => {
        if (window.beehive) window.beehive.sessions.write(sessionId, data)
      })

      const onOutput = (id: string, data: string) => {
        if (id === sessionId) term.write(data)
      }
      if (window.beehive) window.beehive.on('session:output', onOutput)

      // cacheEntry is set immediately after ro is created; by the time any
      // ResizeObserver callback fires (next resize event), it is always non-null.
      let cacheEntry: CacheEntry | null = null
      const ro = new ResizeObserver(() => {
        if (!cacheEntry) return
        if (cacheEntry.rafId !== null) cancelAnimationFrame(cacheEntry.rafId)
        cacheEntry.rafId = requestAnimationFrame(() => {
          if (!cacheEntry) return
          cacheEntry.rafId = null
          fit.fit()
          term.refresh(0, term.rows - 1)
          if (window.beehive) window.beehive.sessions.resize(sessionId, term.cols, term.rows)
        })
      })
      ro.observe(el)

      cacheEntry = { term, fit, el, onOutput, ro, rafId: null }
      cache.set(sessionId, cacheEntry)
    }

    return () => {
      // Unmount: detach DOM node but keep in cache — buffer is preserved
      const e = cache.get(sessionId)
      if (e && container.contains(e.el)) container.removeChild(e.el)
    }
  }, [sessionId])

  return (
    <div
      ref={containerRef}
      className="flex-1"
      style={{ overflow: 'hidden', background: 'var(--bg)', padding: '10px 6px 6px 6px' }}
    />
  )
}
