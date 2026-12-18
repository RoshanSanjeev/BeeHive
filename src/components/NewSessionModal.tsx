import { useState } from 'react'
import { X, Pencil, Trash2, Plus, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { useStore } from '../store/sessionStore'
import { showToast } from './Toast'
import type { CustomAgentConfig } from '../types'
import {
  DEFAULT_VAULT_DIR, RESEARCH_PROMPT, LINT_PROMPT, WEEKLY_PROMPT,
  SPEC_PROMPT, JOURNAL_PROMPT, COUNSEL_PROMPT
} from '../agentPrompts'

// ── Built-in presets — order determines 2-col grid layout (row-first) ─────────
// Prompts live in ../agentPrompts (shared with the main process).
const BUILTINS = [
  { id: 'vanilla',        tag: '[ VANILLA ]',  name: 'Vanilla',       desc: 'Raw claude · no initial context',          defaultDir: '~',               initialPrompt: '' },
  { id: 'research',       tag: '[ RESEARCH ]', name: 'Deep Research', desc: 'Vault + web · sourced · filed back',       defaultDir: DEFAULT_VAULT_DIR, initialPrompt: RESEARCH_PROMPT },
  { id: 'terminal',       tag: '[ TERMINAL ]', name: 'Terminal',      desc: 'Raw shell · no claude',                    defaultDir: '~',               initialPrompt: '' },
  { id: 'counsel',        tag: '[ COUNSEL ]',  name: 'Counsel',       desc: '5 advisors · chairman synthesis',          defaultDir: '~',               initialPrompt: COUNSEL_PROMPT },
  { id: 'lint',           tag: '[ DOCTOR ]',   name: 'Vault Doctor',  desc: 'Stale claims · conflicts · broken links',  defaultDir: DEFAULT_VAULT_DIR, initialPrompt: LINT_PROMPT },
  { id: 'weekly-summary', tag: '[ WEEKLY ]',   name: 'Weekly Review', desc: 'GTD review · vault · sessions · GitHub',   defaultDir: DEFAULT_VAULT_DIR, initialPrompt: WEEKLY_PROMPT },
  { id: 'prd',            tag: '[ SPEC ]',     name: 'Project Spec',  desc: 'One-page spec · appetite · no-gos',        defaultDir: DEFAULT_VAULT_DIR, initialPrompt: SPEC_PROMPT },
  { id: 'diary',          tag: '[ JOURNAL ]',  name: 'Journal',       desc: 'Session transcripts → work journal',       defaultDir: DEFAULT_VAULT_DIR, initialPrompt: JOURNAL_PROMPT },
]

const DEFAULT_DIR = DEFAULT_VAULT_DIR

// ── Blank form state ──────────────────────────────────────────────────────────
const emptyForm = (): Omit<CustomAgentConfig, 'id'> => ({
  tag: '',
  name: '',
  desc: '',
  initialPrompt: '',
  defaultDir: DEFAULT_DIR
})

export default function NewSessionModal() {
  const { newSessionOpen, setNewSessionOpen, addSession, customAgents, addCustomAgent, updateCustomAgent, removeCustomAgent, builtinOverrides, setBuiltinOverride, clearBuiltinOverride, defaultDir: globalDefaultDir, agentOrder, setAgentOrder, defaultModel: storedModel, defaultEffort: storedEffort, setDefaultModel, setDefaultEffort } = useStore()

  // Session launch state
  const [preset, setPreset]   = useState('vanilla')
  const [label, setLabel]     = useState('')
  const [dir, setDir]         = useState(globalDefaultDir || DEFAULT_DIR)
  const [model, setModel]     = useState(storedModel ?? '')
  const [effort, setEffort]   = useState(storedEffort || '')

  // Drag-to-reorder
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  // Agent config state
  const [configOpen, setConfigOpen]   = useState(false)
  const [editingId, setEditingId]     = useState<string | null>(null)  // null = creating new
  const [form, setForm]               = useState(emptyForm())
  const [promptExpanded, setPromptExpanded] = useState(false)
  const [editingBuiltinId, setEditingBuiltinId] = useState<string | null>(null)

  if (!newSessionOpen) return null

  // ── Actions ────────────────────────────────────────────────────────────────
  async function launch() {
    const cols = Math.floor((window.innerWidth - 224) / 8.5)
    const rows = Math.floor((window.innerHeight - 110) / 21)

    // custom agent prompt > built-in override prompt > undefined (main process falls back to PRESETS)
    const customAgent = customAgents.find(a => a.id === preset)
    const builtinOverride = builtinOverrides[preset]
    const initialPrompt = customAgent?.initialPrompt ?? builtinOverride?.initialPrompt

    if (window.beehive) {
      try {
        const session = await window.beehive.sessions.create({
          preset,
          label: label.trim() || undefined,
          workingDir: dir,
          model: model || undefined,
          effort: effort || undefined,
          initialPrompt,
          cols,
          rows
        })
        addSession(session)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        showToast(
          msg.includes('claude') || msg.includes('spawn')
            ? 'Could not start claude. Make sure it is installed and in your PATH.'
            : `Session failed to start: ${msg}`
        )
        return
      }
    } else {
      // Dev mode placeholder
      addSession({
        id: crypto.randomUUID(), label: label.trim() || preset, preset,
        workingDir: dir, contextPercent: 0, contextLabel: '0k/200k',
        lastRecap: '', autoMode: true, status: 'running',
        createdAt: Date.now(), topics: ['Starting…']
      })
    }
    setDefaultModel(model)
    setDefaultEffort(effort)
    setLabel(''); setDir(DEFAULT_DIR)
    setNewSessionOpen(false)
  }

  function openNewConfig() {
    setEditingId(null)
    setEditingBuiltinId(null)
    setForm(emptyForm())
    setPromptExpanded(false)
    setConfigOpen(true)
  }

  function openEditConfig(agent: CustomAgentConfig) {
    setEditingId(agent.id)
    setEditingBuiltinId(null)
    setForm({ tag: agent.tag, name: agent.name, desc: agent.desc, initialPrompt: agent.initialPrompt, defaultDir: agent.defaultDir })
    setPromptExpanded(true)
    setConfigOpen(true)
  }

  function openBuiltinConfig(builtinId: string) {
    const base = BUILTINS.find(b => b.id === builtinId)!
    const override = builtinOverrides[builtinId]
    setEditingBuiltinId(builtinId)
    setEditingId(null)
    setForm({
      tag: override?.tag ?? base.tag,
      name: override?.name ?? base.name,
      desc: override?.desc ?? base.desc,
      initialPrompt: override?.initialPrompt ?? base.initialPrompt,
      defaultDir: override?.defaultDir ?? base.defaultDir
    })
    setPromptExpanded(true)
    setConfigOpen(true)
  }

  function saveConfig() {
    if (!form.name.trim()) return
    const tag = form.tag.trim()
      ? form.tag.trim().toUpperCase()
      : `[ ${form.name.trim().toUpperCase()} ]`
    if (editingBuiltinId) {
      setBuiltinOverride(editingBuiltinId, { ...form, tag })
    } else if (editingId) {
      updateCustomAgent(editingId, { ...form, tag })
    } else {
      addCustomAgent({ id: crypto.randomUUID(), ...form, tag })
    }
    setConfigOpen(false)
    setEditingBuiltinId(null)
  }

  async function browseDir() {
    if (!window.beehive) return
    const chosen = await window.beehive.dialog.openDir()
    if (chosen) setDir(chosen)
  }

  function selectPreset(id: string) {
    setPreset(id)
    const custom = customAgents.find(a => a.id === id)
    if (custom) setDir(custom.defaultDir)
    else {
      const override = builtinOverrides[id]
      setDir(override?.defaultDir ?? DEFAULT_DIR)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 flex items-start justify-center"
      style={{ paddingTop: 72, zIndex: 50, background: 'var(--overlay-bg)' }}
      onClick={e => { if (e.target === e.currentTarget) setNewSessionOpen(false) }}
    >
      <div style={{
        width: 480,
        maxHeight: 'calc(100vh - 100px)',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--s3)',
        border: '1px solid var(--b3)', borderRadius: 4,
        overflow: 'hidden',   /* clips border-radius; children scroll internally */
        boxShadow: `inset 0 1px 0 var(--modal-top), var(--modal-shadow, 0 20px 56px rgba(0,0,0,0.4))`
      }}>

        {/* ── Header — fixed, never scrolls ──────────────────────────────── */}
        <div className="flex items-center justify-between px-4" style={{ height: 44, borderBottom: '1px solid var(--b2)', flexShrink: 0 }}>
          <span style={eyebrow}>New session</span>
          <button onClick={() => setNewSessionOpen(false)} style={xBtn}>
            <X size={12} strokeWidth={2} />
          </button>
        </div>

        <div style={{ padding: '14px 16px 16px', overflowY: 'auto', flex: 1 }}>

          {/* ── Agent section header ────────────────────────────────────── */}
          <div className="flex items-center justify-between mb-1">
            <span style={secLabel}>Agent</span>
            <button
              onClick={openNewConfig}
              className="flex items-center gap-1"
              style={{
                background: 'none', border: '1px solid var(--b2)',
                borderRadius: 2, height: 20, padding: '0 7px',
                fontSize: 9.5, fontFamily: 'inherit', cursor: 'pointer',
                color: 'var(--t3)', letterSpacing: '0.03em',
                transition: 'color 80ms, border-color 80ms'
              }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--red)'; el.style.borderColor = 'var(--red-bd)' }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--t3)'; el.style.borderColor = 'var(--b2)' }}
            >
              <Plus size={9} strokeWidth={2} />
              New Agent
            </button>
          </div>
          <div style={{ fontSize: 9, color: 'var(--t4)', letterSpacing: '0.03em', marginBottom: 6 }}>
            Hover a tile to edit · drag to reorder
          </div>

          {/* ── Preset grid — scrollable, drag-to-reorder ───────────────── */}
          {(() => {
            const builtins = BUILTINS.map(p => {
              const ov = builtinOverrides[p.id]
              return { type: 'builtin' as const, ...p, ...(ov ? { tag: ov.tag, name: ov.name, desc: ov.desc } : {}), isModified: !!ov }
            })
            const customs  = customAgents.map(a => ({ type: 'custom' as const, id: a.id, tag: a.tag, name: a.name, desc: a.desc, isModified: false, agent: a }))
            const all = [...builtins, ...customs]
            const ordered = agentOrder.length > 0 ? (() => {
              const map = new Map(all.map(a => [a.id, a]))
              const r = agentOrder.filter(id => map.has(id)).map(id => map.get(id)!)
              all.forEach(a => { if (!agentOrder.includes(a.id)) r.push(a) })
              return r
            })() : all
            return (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: '1fr', gap: 6, marginBottom: 6, maxHeight: 280, overflowY: 'auto', paddingRight: 1 }}>
                {ordered.map(item => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; setDraggedId(item.id) }}
                    onDragOver={e => { e.preventDefault(); if (item.id !== draggedId) setDragOverId(item.id) }}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverId(null) }}
                    onDrop={e => {
                      e.preventDefault()
                      if (draggedId && item.id !== draggedId) {
                        const from = ordered.findIndex(i => i.id === draggedId)
                        const to   = ordered.findIndex(i => i.id === item.id)
                        const next = [...ordered]; const [mv] = next.splice(from, 1); next.splice(to, 0, mv)
                        setAgentOrder(next.map(i => i.id))
                      }
                      setDraggedId(null); setDragOverId(null)
                    }}
                    onDragEnd={() => { setDraggedId(null); setDragOverId(null) }}
                    style={{
                      opacity: draggedId === item.id ? 0.08 : 1,
                      outline: dragOverId === item.id ? '2px dashed var(--red-bd)' : 'none',
                      outlineOffset: -2, borderRadius: 3, transition: 'opacity 150ms',
                      height: '100%', display: 'flex', flexDirection: 'column'
                    }}
                  >
                    <div style={{ opacity: dragOverId === item.id ? 0.25 : 1, transition: 'opacity 120ms', height: '100%', display: 'flex', flexDirection: 'column' }}>
                    {item.type === 'builtin' ? (
                      <PresetTile
                        tag={item.tag} name={item.name} desc={item.desc}
                        selected={preset === item.id}
                        isModified={item.isModified}
                        onClick={() => selectPreset(item.id)}
                        onEdit={() => openBuiltinConfig(item.id)}
                      />
                    ) : (
                      <PresetTile
                        tag={item.tag} name={item.name} desc={item.desc}
                        selected={preset === item.id}
                        onClick={() => selectPreset(item.id)}
                        onEdit={() => openEditConfig(item.agent)}
                        onDelete={() => {
                          removeCustomAgent(item.id)
                          if (preset === item.id) setPreset('vanilla')
                        }}
                      />
                    )}
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}

          {/* ── Inline config form ──────────────────────────────────────── */}
          {configOpen && (
            <div style={{
              marginTop: 10, marginBottom: 16,
              padding: '14px',
              background: 'var(--s2)',
              border: '1px solid var(--b2)',
              borderRadius: 3
            }}>
              <div className="flex items-center justify-between mb-3">
                <span style={{ ...secLabel, marginBottom: 0 }}>
                  {editingBuiltinId
                    ? `Edit built-in · ${BUILTINS.find(b => b.id === editingBuiltinId)?.name ?? ''}`
                    : editingId ? 'Edit agent' : 'New agent'}
                </span>
                <button onClick={() => { setConfigOpen(false); setEditingBuiltinId(null) }} style={xBtn}>
                  <X size={11} strokeWidth={2} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                <div>
                  <label style={secLabel}>Name</label>
                  <input
                    style={inputStyle}
                    placeholder="My Agent"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={secLabel}>Tag (optional)</label>
                  <input
                    style={inputStyle}
                    placeholder="[ MY AGENT ]"
                    value={form.tag}
                    onChange={e => setForm(f => ({ ...f, tag: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 8 }}>
                <label style={secLabel}>Description</label>
                <input
                  style={inputStyle}
                  placeholder="What this agent does"
                  value={form.desc}
                  onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
                />
              </div>

              <div style={{ marginBottom: 8 }}>
                <button
                  onClick={() => setPromptExpanded(p => !p)}
                  className="flex items-center gap-1 w-full"
                  style={{
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    color: 'var(--t3)', fontSize: 9.5, fontWeight: 600,
                    letterSpacing: '0.08em', textTransform: 'uppercase',
                    marginBottom: 5, fontFamily: 'inherit'
                  }}
                >
                  {promptExpanded ? <ChevronUp size={10} strokeWidth={2} /> : <ChevronDown size={10} strokeWidth={2} />}
                  Initial Prompt
                </button>
                {promptExpanded && (
                  <textarea
                    style={{
                      ...inputStyle,
                      height: 100,
                      resize: 'vertical',
                      padding: '8px 10px',
                      lineHeight: 1.55,
                      fontSize: 11,
                      fontFamily: 'monospace'
                    } as React.CSSProperties}
                    placeholder="Instructions sent to claude after it starts. Reference CLAUDE.md, MCPs, workflows..."
                    value={form.initialPrompt}
                    onChange={e => setForm(f => ({ ...f, initialPrompt: e.target.value }))}
                  />
                )}
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={secLabel}>Default Directory</label>
                <input
                  style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 10.5 }}
                  value={form.defaultDir}
                  onChange={e => setForm(f => ({ ...f, defaultDir: e.target.value }))}
                />
              </div>

              <div className="flex items-center justify-between">
                {editingBuiltinId ? (
                  <button
                    onClick={() => {
                      const base = BUILTINS.find(b => b.id === editingBuiltinId)!
                      clearBuiltinOverride(editingBuiltinId)
                      setForm({ tag: base.tag, name: base.name, desc: base.desc, initialPrompt: base.initialPrompt, defaultDir: base.defaultDir })
                      setConfigOpen(false)
                      setEditingBuiltinId(null)
                    }}
                    className="flex items-center gap-1"
                    style={{ ...ghostBtn, color: 'var(--t4)', fontSize: 10.5 }}
                    title="Reset this built-in to its original prompt and settings"
                  >
                    <RotateCcw size={10} strokeWidth={2} />
                    Revert to base
                  </button>
                ) : <div />}
                <div className="flex gap-2">
                  <button onClick={() => { setConfigOpen(false); setEditingBuiltinId(null) }} style={ghostBtn}>Cancel</button>
                  <button
                    onClick={saveConfig}
                    disabled={!form.name.trim()}
                    style={{
                      ...primaryBtn,
                      opacity: form.name.trim() ? 1 : 0.45,
                      cursor: form.name.trim() ? 'pointer' : 'default'
                    }}
                  >
                    {editingBuiltinId || editingId ? 'Save changes' : 'Add agent'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Model + Effort ──────────────────────────────────────────── */}
          <div className="flex gap-[6px]" style={{ marginBottom: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={secLabel}>Model</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={model} onChange={e => setModel(e.target.value)}>
                <option value="">Default</option>
                <option value="claude-opus-4-8">Opus 4.8</option>
                <option value="claude-sonnet-4-6">Sonnet 4.6</option>
                <option value="claude-sonnet-4-6[1m]">Sonnet 4.6 · 1M ctx (recommended)</option>
                <option value="claude-haiku-4-5-20251001">Haiku 4.5</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={secLabel}>Effort</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={effort} onChange={e => setEffort(e.target.value)}>
                <option value="">Default</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="xhigh">XHigh</option>
                <option value="max">Max</option>
              </select>
            </div>
          </div>

          {/* ── Label ───────────────────────────────────────────────────── */}
          <div style={{ marginBottom: 12 }}>
            <label style={secLabel}>Label</label>
            <input
              style={inputStyle}
              placeholder="Optional"
              value={label}
              onChange={e => setLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && launch()}
            />
          </div>

          {/* ── Directory ───────────────────────────────────────────────── */}
          <div style={{ marginBottom: 0 }}>
            <label style={secLabel}>Directory</label>
            <div className="flex gap-[6px]">
              <input
                style={{ ...inputStyle, flex: 1, fontFamily: 'monospace', fontSize: 10.5 }}
                value={dir}
                onChange={e => setDir(e.target.value)}
              />
              <button onClick={browseDir} style={browseBtn}>Browse</button>
            </div>
          </div>

          {/* ── Footer ──────────────────────────────────────────────────── */}
          <div className="flex justify-end gap-[6px] mt-4">
            <button onClick={() => setNewSessionOpen(false)} style={ghostBtn}>Cancel</button>
            <button onClick={launch} style={primaryBtn}>Launch →</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Preset Tile ──────────────────────────────────────────────────────────────
interface TileProps {
  tag: string; name: string; desc: string
  selected: boolean
  isModified?: boolean  // built-in with a saved override
  onClick: () => void
  onEdit?: () => void
  onDelete?: () => void
}

function PresetTile({ tag, name, desc, selected, isModified, onClick, onEdit, onDelete }: TileProps) {
  const [hovered, setHovered] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const hasActions = !!onEdit || !!onDelete

  const handleMouseLeave = () => {
    setHovered(false)
    setConfirming(false)
  }

  return (
    <div
      onClick={confirming ? undefined : onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'relative', flex: 1,
        padding: '9px 11px',
        background: selected ? 'var(--red-bg)' : hovered && !selected ? 'var(--s3)' : 'var(--s2)',
        border: `1px solid ${selected ? 'var(--red-bd)' : 'var(--b2)'}`,
        borderRadius: 2, cursor: confirming ? 'default' : 'pointer',
        transition: 'border-color 80ms, background 80ms'
      }}
    >
      <div style={{ fontSize: 9.5, fontFamily: 'monospace', color: selected ? 'var(--red)' : 'var(--t3)', marginBottom: 4, letterSpacing: '0.04em' }}>
        {tag}
      </div>
      <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--t1)', marginBottom: 2, letterSpacing: '-0.01em' }}>
        {name}
      </div>
      <div style={{ fontSize: 10, color: 'var(--t3)', lineHeight: 1.45, paddingRight: hasActions ? 32 : 0 }}>
        {desc}
      </div>

      {/* Small dot on modified built-ins */}
      {isModified && (
        <div style={{
          position: 'absolute', bottom: 7, left: 10,
          width: 4, height: 4, borderRadius: '50%',
          background: selected ? 'var(--red)' : 'var(--t4)'
        }} title="Customised" />
      )}

      {/* Action icons — shown on hover */}
      {hovered && hasActions && (
        <div
          className="flex items-center gap-1"
          style={{ position: 'absolute', top: 7, right: 7 }}
          onClick={e => e.stopPropagation()}
        >
          {confirming ? (
            // Delete confirmation inline
            <>
              <span style={{ fontSize: 9, color: 'var(--err)', fontFamily: 'monospace', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                delete?
              </span>
              <button
                onClick={() => { setConfirming(false); onDelete?.() }}
                style={{ ...iconBtn, background: 'var(--err)', borderColor: 'var(--err)', color: '#fff' }}
                title="Confirm delete"
              >
                <Trash2 size={9} strokeWidth={2} />
              </button>
              <button
                onClick={() => setConfirming(false)}
                style={iconBtn}
                title="Cancel"
              >
                <X size={9} strokeWidth={2} />
              </button>
            </>
          ) : (
            <>
              {onEdit && (
                <button onClick={onEdit} style={iconBtn} title={onDelete ? 'Edit agent' : 'Edit built-in'}>
                  <Pencil size={9} strokeWidth={2} />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => setConfirming(true)}
                  style={{ ...iconBtn, color: 'var(--err)' }}
                  title="Delete agent"
                >
                  <Trash2 size={9} strokeWidth={2} />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Shared styles ─────────────────────────────────────────────────────────────
const eyebrow: React.CSSProperties = {
  fontSize: 9.5, fontWeight: 600, letterSpacing: '0.10em',
  textTransform: 'uppercase', color: 'var(--t3)'
}
const secLabel: React.CSSProperties = {
  display: 'block', fontSize: 9.5, fontWeight: 600,
  textTransform: 'uppercase', letterSpacing: '0.08em',
  color: 'var(--t3)', marginBottom: 5
}
const xBtn: React.CSSProperties = {
  width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--t3)', borderRadius: 2
}
const iconBtn: React.CSSProperties = {
  width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'var(--s2)', border: '1px solid var(--b2)',
  borderRadius: 2, cursor: 'pointer', color: 'var(--t3)'
}
const inputStyle: React.CSSProperties = {
  width: '100%', height: 30, padding: '0 10px',
  background: 'var(--bg)', border: '1px solid var(--b2)',
  borderRadius: 2, color: 'var(--t1)', fontSize: 12,
  fontFamily: 'inherit', outline: 'none', display: 'block'
}
const browseBtn: React.CSSProperties = {
  height: 30, padding: '0 10px', background: 'var(--s2)',
  border: '1px solid var(--b2)', borderRadius: 2,
  color: 'var(--t3)', fontSize: 11, fontFamily: 'inherit', cursor: 'pointer'
}
const ghostBtn: React.CSSProperties = {
  height: 28, padding: '0 12px', background: 'none',
  border: '1px solid var(--b2)', borderRadius: 2,
  color: 'var(--t3)', fontSize: 11.5, fontFamily: 'inherit', cursor: 'pointer'
}
const primaryBtn: React.CSSProperties = {
  height: 28, padding: '0 14px', background: 'var(--red)',
  border: 'none', borderRadius: 2, color: 'var(--bg)',
  fontSize: 11.5, fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer'
}
const paginationBtn: React.CSSProperties = {
  height: 22, padding: '0 8px', background: 'none',
  border: '1px solid var(--b2)', borderRadius: 2,
  color: 'var(--t3)', fontSize: 10, fontFamily: 'inherit', cursor: 'pointer'
}
