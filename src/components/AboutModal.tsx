import { useState } from 'react'
import { X } from 'lucide-react'
import HexLogo from './HexLogo'

interface Props { open: boolean; onClose: () => void }

const S = {
  section: { marginBottom: 24 } as React.CSSProperties,
  heading: {
    fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em',
    textTransform: 'uppercase' as const, color: 'var(--red)',
    marginBottom: 10, fontFamily: 'monospace'
  } as React.CSSProperties,
  body: { fontSize: 12, color: 'var(--t2)', lineHeight: 1.75 } as React.CSSProperties,
  row: { display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' } as React.CSSProperties,
  tag: {
    fontSize: 9, fontFamily: 'monospace', color: 'var(--red)',
    letterSpacing: '0.04em', flexShrink: 0, paddingTop: 2
  } as React.CSSProperties,
  kbd: {
    display: 'inline-block', fontSize: 10, fontFamily: 'monospace',
    color: 'var(--t2)', background: 'var(--s3)',
    border: '1px solid var(--b3)', borderRadius: 2,
    padding: '1px 5px', marginRight: 4
  } as React.CSSProperties,
  step: {
    fontSize: 12, color: 'var(--t2)', lineHeight: 1.7,
    display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start'
  } as React.CSSProperties,
  num: {
    fontSize: 9, fontFamily: 'monospace', color: 'var(--red)',
    flexShrink: 0, paddingTop: 2, minWidth: 16
  } as React.CSSProperties,
  code: {
    display: 'inline-block', fontSize: 10.5, fontFamily: 'monospace',
    color: 'var(--t1)', background: 'var(--s3)',
    border: '1px solid var(--b2)', borderRadius: 2,
    padding: '1px 6px'
  } as React.CSSProperties,
}

const TABS = ['About', 'Agents', 'How To', 'Setup'] as const
type Tab = typeof TABS[number]

// ── Tab content ───────────────────────────────────────────────────────────────

function TabAbout() {
  return (
    <>
      <div style={S.section}>
        <div style={S.heading}>[ WHAT IT IS ]</div>
        <div style={S.body}>
          BeeHive is a native macOS app for running multiple Claude Code sessions in a single window. Each session is a live PTY terminal running a specialized Claude agent. Sessions split into panes, drag between layouts, rename, and kill — all without leaving the window.
        </div>
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ FEATURES ]</div>
        {[
          ['[ LAYOUTS ]',   'Single, ½ Split, Thirds, or Quad. Switch in the sidebar header. Drag the sidebar edge to resize or collapse.'],
          ['[ SESSIONS ]',  'Every session shows context %, live status, and a topic timeline. Click the label to rename. Right-click the sidebar row or tab to kill.'],
          ['[ DRAG ]',      'Drag tabs left/right within a pane to reorder. Drag to the right edge of a pane to split. Drag a sidebar session onto any pane to move it there.'],
          ['[ PRESETS ]',   'Eight built-in agents plus unlimited custom agents. Drag tiles to reorder. Each agent injects a specialized prompt and default directory on launch.'],
          ['[ COUNSEL ]',   '5 parallel advisors — Product Strategist, Engineer, Skeptic, User Advocate, Optimist — synthesized by a Chairman into a single recommendation.'],
          ['[ COLORWAYS ]', 'Three themes: Roshan\'s Colorway (Porsche GT3 RS), Dark (honey amber), Light. Switch in Settings (⚙ in top bar).'],
        ].map(([tag, desc]) => (
          <div key={tag} style={S.row}>
            <span style={S.tag}>{tag}</span>
            <span style={{ ...S.body, marginBottom: 0 }}>{desc}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ SHORTCUTS ]</div>
        {[
          ['⌘N',   'New session modal'],
          ['⌘⇧N',  'New window'],
          ['⌘+',   'Zoom terminal in'],
          ['⌘−',   'Zoom terminal out'],
          ['⌘0',   'Reset terminal zoom'],
        ].map(([key, label]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
            <span style={S.kbd}>{key}</span>
            <span style={{ fontSize: 11.5, color: 'var(--t2)' }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Built by — bottom of About */}
      <div style={{ borderTop: '1px solid var(--b1)', paddingTop: 20, marginTop: 8 }}>
        <div style={S.heading}>[ BUILT BY ]</div>
        <div style={{ ...S.body, marginBottom: 10 }}>
          Built by <span style={{ color: 'var(--t1)', fontWeight: 500 }}>Roshan Sanjeev</span> — CS student at UC Merced.
        </div>
        <div style={S.body}>
          I was running 4–6 Claude Code sessions at once — research, vault upkeep, weekly reviews, side projects — and constantly losing track of which terminal was doing what. BeeHive is the tool I needed: a dedicated session manager that makes multi-agent Claude Code workflows visible, organized, and fast.
        </div>
        <div style={{ marginTop: 16, fontSize: 10.5, color: 'var(--t4)', lineHeight: 1.6 }}>
          Built with Electron · React · xterm.js · node-pty
        </div>
      </div>
    </>
  )
}

function TabAgents() {
  return (
    <>
      <div style={{ ...S.body, marginBottom: 20 }}>
        Each built-in agent injects a specialized initial prompt and sets the working directory. Vault agents follow the <span style={S.code as React.CSSProperties}>CLAUDE.md</span> in your vault for folder rules and conventions. You can create unlimited custom agents in the New Session modal.
      </div>

      {[
        { tag: 'VANILLA',  title: 'Raw Claude',    desc: 'No initial prompt. Opens Claude Code ready for anything ad-hoc. The label auto-updates from the first session recap.' },
        { tag: 'RESEARCH', title: 'Deep Research', desc: 'Checks what your vault already knows, researches the gaps on the web with cross-checked sources and confidence levels, then files the answer back into the vault.' },
        { tag: 'DOCTOR',   title: 'Vault Doctor',  desc: 'Karpathy-style health check: stale claims, contradictions and missing concept pages first, then broken wikilinks, orphans and empty pages. Writes a dated report with a prioritized fix list.' },
        { tag: 'WEEKLY',   title: 'Weekly Review', desc: 'GTD weekly review (get clear, get current, get creative) built from vault notes, Claude Code transcripts, git and GitHub. Outputs a digest, day-by-day log, loose ends and next week\'s priorities.' },
        { tag: 'SPEC',     title: 'Project Spec',  desc: 'Turns an idea into a one-page Shape Up–style spec — appetite, problem, solution sketch, no-gos, rabbit holes, first steps — grounded in your notes and existing code.' },
        { tag: 'JOURNAL',  title: 'Journal',       desc: 'Reads recent Claude Code session transcripts and writes a factual day-by-day work journal into the vault, so nothing needs logging by hand.' },
        { tag: 'TERMINAL', title: 'Raw Shell',     desc: 'Opens a plain zsh session — no Claude running. Use for git, scripts or file management. Inherits your full environment.' },
        { tag: 'COUNSEL',  title: 'Counsel',       desc: 'Spawns 5 parallel advisors — Product Strategist, Engineer, Skeptic, User Advocate, Optimist — each answering from a distinct lens. A Chairman session weighs them and gives one recommendation with the strongest dissent surfaced.' },
      ].map(({ tag, title, desc }) => (
        <div key={tag} style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--b1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={S.tag}>[ {tag} ]</span>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--t1)', letterSpacing: '-0.01em' }}>{title}</span>
          </div>
          <div style={{ ...S.body, fontSize: 11.5 }}>{desc}</div>
        </div>
      ))}

      <div style={S.section}>
        <div style={S.heading}>[ CUSTOM AGENTS ]</div>
        <div style={S.body}>
          Press <span style={S.kbd as React.CSSProperties}>⌘N</span> → <strong style={{ color: 'var(--t1)' }}>+ New Agent</strong> to create an agent with a custom name, tag, description, initial prompt, and default directory. Hover a built-in tile and click the pencil to clone it as a starting point. Drag tiles to reorder them in the grid.
        </div>
      </div>
    </>
  )
}

function TabHowTo() {
  return (
    <>
      <div style={S.section}>
        <div style={S.heading}>[ LAUNCHING SESSIONS ]</div>
        {[
          'Press ⌘N or click "New session" to open the modal. Pick an agent tile, optionally set a label and directory, then Launch →.',
          'From any empty pane, click a tile directly to launch into that pane without opening the modal.',
          'Drag a session from the sidebar onto any empty pane or existing pane to move it there.',
        ].map((t, i) => (
          <div key={i} style={S.step}>
            <span style={S.num}>{i + 1}.</span>
            <span>{t}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ MULTI-PANE WORKFLOW ]</div>
        <div style={{ ...S.body, marginBottom: 12 }}>
          <strong style={{ color: 'var(--t1)' }}>Research + Doctor in parallel</strong><br />
          Open Deep Research in the left pane, Vault Doctor in the right. Research files new findings into the wiki while the Doctor keeps it accurate and linked. Switch layouts via the Layout button in the sidebar header.
        </div>
        <div style={{ ...S.body, marginBottom: 12 }}>
          <strong style={{ color: 'var(--t1)' }}>End-of-day wrap</strong><br />
          Launch Weekly Review → it reads your notes, session transcripts and git activity to write a full week recap. Launch Vault Doctor in a second pane to check the vault while the review runs.
        </div>
        <div style={{ ...S.body, marginBottom: 12 }}>
          <strong style={{ color: 'var(--t1)' }}>Hard decision</strong><br />
          Launch Counsel → type your question → Ask →. Five independent expert advisors analyze it, then a Chairman synthesizes their views into a recommendation. Takes 1–2 min. Best for architecture, prioritization, or strategy calls.
        </div>
        <div style={{ ...S.body }}>
          <strong style={{ color: 'var(--t1)' }}>Quad layout</strong><br />
          Drag any sidebar session to the bottom-left or bottom-right corner of a pane to auto-split into 4-pane quad layout. Or use the Layout picker to switch directly.
        </div>
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ MANAGING SESSIONS ]</div>
        {[
          ['Kill a session', 'Right-click its sidebar row or tab → Kill session. Or click the × button on the sidebar row.'],
          ['Rename a session', 'Click the pencil icon in the session header, or click the label text. Labels auto-update from the first recap if you don\'t set one manually.'],
          ['Move between panes', 'Drag the tab left/right within the tab bar to reorder. Drag to a different pane\'s tab bar to move there.'],
          ['Reorder sidebar', 'Drag a session row up/down in the sidebar to change order.'],
          ['Reorder agent tiles', 'In New Session modal or any empty-pane grid, drag tiles to your preferred order. Order persists across launches.'],
        ].map(([label, desc]) => (
          <div key={label} style={S.row}>
            <span style={{ ...S.tag, minWidth: 0, whiteSpace: 'nowrap' }}>→</span>
            <span style={{ ...S.body, marginBottom: 0 }}><strong style={{ color: 'var(--t1)' }}>{label}</strong> — {desc}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ MODEL & EFFORT ]</div>
        <div style={{ ...S.body, marginBottom: 14 }}>
          Every BeeHive session is a real Claude Code terminal — you can set the model and reasoning effort per session using Claude Code's slash commands.
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--t1)', marginBottom: 6 }}>Choosing a model</div>
          <div style={{ ...S.body, fontSize: 11.5, marginBottom: 8 }}>Type <span style={S.kbd as React.CSSProperties}>/model</span> in any session to switch models for that session:</div>
          {[
            ['Sonnet 4.6', 'Default. Fast, smart, great for most tasks — research, vault work, code.'],
            ['Opus 4.8',   'Most capable. Use for Counsel, complex multi-step reasoning, or hard decisions. Slower and costs more context.'],
            ['Haiku 4.5',  'Fastest and lightest. Good for quick lookups, simple edits, or when you need many cheap sessions at once.'],
          ].map(([model, desc]) => (
            <div key={model} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <span style={{ ...S.code as React.CSSProperties, flexShrink: 0, alignSelf: 'flex-start', marginTop: 1, fontSize: 9.5 }}>{model}</span>
              <span style={{ fontSize: 11, color: 'var(--t3)', lineHeight: 1.6 }}>{desc}</span>
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--t1)', marginBottom: 6 }}>Setting effort</div>
          <div style={{ ...S.body, fontSize: 11.5, marginBottom: 8 }}>Type <span style={S.kbd as React.CSSProperties}>/effort</span> to control how much reasoning Claude applies:</div>
          {[
            ['low',    'Quick responses, minimal thinking. Good for simple commands, file reads, lookups.'],
            ['medium', 'Balanced. Handles most tasks well without burning extra context.'],
            ['high',   'More careful reasoning. Good for debugging, writing complex code, multi-step plans.'],
            ['xhigh',  'Deep reasoning. Use for architecture decisions, hard analysis, or Counsel sessions.'],
            ['max',    'Maximum effort. Rarely needed — best reserved for the hardest one-shot tasks.'],
          ].map(([level, desc]) => (
            <div key={level} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <span style={{ ...S.code as React.CSSProperties, flexShrink: 0, alignSelf: 'flex-start', marginTop: 1, fontSize: 9.5 }}>{level}</span>
              <span style={{ fontSize: 11, color: 'var(--t3)', lineHeight: 1.6 }}>{desc}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: 'var(--t4)', lineHeight: 1.6, marginTop: 6 }}>
            Tip: run <span style={S.kbd as React.CSSProperties}>/model</span> and <span style={S.kbd as React.CSSProperties}>/effort</span> without arguments to see the current setting and all options.
          </div>
        </div>
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ TIPS ]</div>
        {[
          'Sessions persist as "offline" after restart — click Relaunch in the session header to restore with the same preset and directory.',
          'The context % bar in the session header shows how full Claude\'s context window is. Launch a fresh session when it hits ~80%.',
          'Counsel advisors run headlessly and inject their output into the parent Chairman session — you can watch progress in the sidebar.',
          'Drag agent tiles in the empty pane or new session modal to customize the order. The order is saved across restarts.',
          'Use the Terminal preset for anything that doesn\'t need Claude — git, npm, file management. It\'s a plain shell in the same window.',
        ].map((t, i) => (
          <div key={i} style={S.row}>
            <span style={S.tag}>·</span>
            <span style={{ ...S.body, fontSize: 11.5 }}>{t}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function TabSetup() {
  return (
    <>
      <div style={S.section}>
        <div style={S.heading}>[ PREREQUISITES ]</div>
        {[
          ['Claude Code', 'Install from claude.ai/code. Must be in your PATH — run claude in Terminal to confirm.'],
          ['An Obsidian vault', 'Any vault works. Agents launch inside it and follow its CLAUDE.md.'],
          ['GitHub CLI (optional)', 'brew install gh && gh auth login — lets Weekly Review include your commits and PRs.'],
        ].map(([item, desc]) => (
          <div key={item} style={S.row}>
            <span style={S.tag}>→</span>
            <span style={{ ...S.body, fontSize: 11.5 }}><strong style={{ color: 'var(--t1)' }}>{item}</strong> — {desc}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ OBSIDIAN VAULT ]</div>
        <div style={{ ...S.body, marginBottom: 12 }}>
          Vault agents work best with an LLM-wiki layout (Karpathy pattern). A typical structure:
        </div>
        {[
          ['Raw/', 'Sources you drop in — Claude reads, never modifies'],
          ['Wiki/', 'Claude-owned synthesis — concepts, people, projects, Log.md, Lint/'],
          ['Main/', 'Your notes and ops files — to-do, questions, index, diary, meetings'],
        ].map(([path, desc]) => (
          <div key={path} style={S.row}>
            <span style={{ ...S.code as React.CSSProperties, flexShrink: 0, alignSelf: 'flex-start', marginTop: 1 }}>{path}</span>
            <span style={{ ...S.body, fontSize: 11, marginBottom: 0 }}>{desc}</span>
          </div>
        ))}
        <div style={{ ...S.body, marginTop: 10, fontSize: 11 }}>
          Put a <span style={S.code as React.CSSProperties}>CLAUDE.md</span> at the vault root describing which folders Claude may write to, where the index and log live, and your naming and link rules. Claude Code loads it automatically, and every agent defers to it.
        </div>
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ OPTIONAL CONNECTORS ]</div>
        <div style={{ ...S.body, marginBottom: 10 }}>
          Agents work with plain Claude Code (files, web search, gh). If you connect MCP servers — calendar, email, notes — agents like Weekly Review will use them when available.
        </div>
        {[
          'In any session, type /mcp to see connected servers and sign in to any that need it',
          'Add servers with claude mcp add — they become available to every BeeHive session',
        ].map((t, i) => (
          <div key={i} style={S.step}>
            <span style={S.num}>{i + 1}.</span><span style={{ fontSize: 11.5 }}>{t}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ BEEHIVE SETTINGS ]</div>
        {[
          'Open Settings (⚙ in top bar) → set Default Directory to your vault path',
          'Pick a colorway — Porsche (cream + red), Dark (black + amber), or Light',
          'In New Session → Configure agents to edit built-in prompts, add custom agents, or reorder the grid',
        ].map((t, i) => (
          <div key={i} style={S.step}>
            <span style={S.num}>{i + 1}.</span><span style={{ fontSize: 11.5 }}>{t}</span>
          </div>
        ))}
      </div>

      <div style={S.section}>
        <div style={S.heading}>[ TROUBLESHOOTING ]</div>
        {[
          ['Session won\'t start', 'Make sure claude is installed and in your PATH. Open a Terminal preset and run claude to confirm.'],
          ['MCP tools missing', 'Type /mcp in any session to see connection status. Re-authenticate any that show failed or needs authentication.'],
          ['Agent ignores vault rules', 'Confirm CLAUDE.md exists at the vault root and Settings → Default Directory points at the vault.'],
          ['Text looks doubled on resize', 'Known xterm.js behavior during rapid resize. It resolves once you stop dragging the window edge.'],
        ].map(([issue, fix]) => (
          <div key={issue} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--t1)', marginBottom: 3 }}>{issue}</div>
            <div style={{ fontSize: 11, color: 'var(--t3)', lineHeight: 1.6 }}>{fix}</div>
          </div>
        ))}
      </div>
    </>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────

export default function AboutModal({ open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('About')
  if (!open) return null

  return (
    <div
      className="fixed inset-0 flex items-start justify-end"
      style={{ zIndex: 60, background: 'var(--overlay-bg)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        width: 420, height: '100%',
        background: 'var(--s1)',
        borderLeft: '1px solid var(--b2)',
        display: 'flex', flexDirection: 'column'
      }}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 flex-shrink-0" style={{ height: 44, borderBottom: '1px solid var(--b2)' }}>
          <div className="flex items-center gap-2">
            <HexLogo size={14} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--t1)', letterSpacing: '-0.01em' }}>
              BeeHive
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)', display: 'flex', alignItems: 'center' }}
          >
            <X size={13} strokeWidth={1.5} />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid var(--b2)', padding: '0 20px' }}>
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                height: 34, padding: '0 12px',
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 11, fontFamily: 'inherit', letterSpacing: '-0.01em',
                color: tab === t ? 'var(--t1)' : 'var(--t3)',
                fontWeight: tab === t ? 500 : 400,
                borderBottom: tab === t ? '2px solid var(--red)' : '2px solid transparent',
                marginBottom: -1,
                transition: 'color 80ms, border-color 80ms'
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ padding: '20px 20px 32px' }}>
          {tab === 'About'    && <TabAbout />}
          {tab === 'Agents'   && <TabAgents />}
          {tab === 'How To'   && <TabHowTo />}
          {tab === 'Setup'    && <TabSetup />}
        </div>
      </div>
    </div>
  )
}
