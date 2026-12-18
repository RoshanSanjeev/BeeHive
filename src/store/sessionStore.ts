import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { SessionState, Theme, CustomAgentConfig } from '../types'
import { DEFAULT_VAULT_DIR } from '../agentPrompts'

export type Pane = 'left' | 'right' | 'bottomLeft' | 'bottomRight'
export type LayoutMode = 'single' | 'half' | 'thirds' | 'quad'

interface BeeHiveStore {
  // Sessions
  sessions: SessionState[]

  // Tab layout — 4 panes, empty arrays = no content yet
  leftTabs:        string[]
  rightTabs:       string[]
  bottomLeftTabs:  string[]
  bottomRightTabs: string[]
  leftActiveId:        string | null
  rightActiveId:       string | null
  bottomLeftActiveId:  string | null
  bottomRightActiveId: string | null
  targetPane:       Pane
  layoutMode:       LayoutMode
  sidebarCollapsed: boolean
  sidebarWidth: number

  // App state
  theme: Theme
  defaultDir: string
  termFontSize: number
  settingsOpen: boolean
  newSessionOpen: boolean
  customAgents: CustomAgentConfig[]

  // Session CRUD
  setSessions:      (sessions: SessionState[]) => void
  addSession:       (session: SessionState) => void
  addChildSession:  (session: SessionState) => void
  updateSession:    (id: string, patch: Partial<SessionState>) => void
  removeSession:    (id: string) => void
  replaceSession:   (oldId: string, newSession: SessionState) => void

  // Tab management
  setLeftActive:        (id: string) => void
  setRightActive:       (id: string) => void
  setBottomLeftActive:  (id: string) => void
  setBottomRightActive: (id: string) => void
  setTargetPane:  (pane: Pane) => void
  setLayoutMode:  (mode: LayoutMode) => void
  moveToPane:     (id: string, dest: Pane) => void
  detachFromPane: (id: string) => void
  focusSession:   (id: string) => void

  // Launch defaults
  defaultModel:     string
  defaultEffort:    string
  setDefaultModel:  (m: string) => void
  setDefaultEffort: (e: string) => void

  // Settings
  setTheme:             (theme: Theme) => void
  setDefaultDir:        (dir: string) => void
  setSettingsOpen:      (open: boolean) => void
  setNewSessionOpen:    (open: boolean) => void
  setSidebarCollapsed:  (v: boolean) => void
  setSidebarWidth:      (w: number) => void

  // Custom agents
  addCustomAgent:    (agent: CustomAgentConfig) => void
  updateCustomAgent: (id: string, patch: Partial<CustomAgentConfig>) => void
  removeCustomAgent: (id: string) => void
  agentOrder:        string[]
  setAgentOrder:     (order: string[]) => void

  // Built-in overrides (user edits to built-in agents, stored by preset id)
  builtinOverrides:    Record<string, { tag: string; name: string; desc: string; initialPrompt: string; defaultDir: string }>
  setBuiltinOverride:  (id: string, override: { tag: string; name: string; desc: string; initialPrompt: string; defaultDir: string }) => void
  clearBuiltinOverride:(id: string) => void
  reorderPane:       (pane: Pane, fromId: string, toId: string) => void
  reorderSession:    (fromId: string, toId: string) => void
}

function loadCustomAgents(): CustomAgentConfig[] {
  try { return JSON.parse(localStorage.getItem('customAgents') ?? '[]') }
  catch { return [] }
}

// Helper: find which pane contains a session id
function paneOf(id: string, s: Pick<BeeHiveStore, 'leftTabs' | 'rightTabs' | 'bottomLeftTabs' | 'bottomRightTabs'>): Pane | null {
  if (s.leftTabs.includes(id))        return 'left'
  if (s.rightTabs.includes(id))       return 'right'
  if (s.bottomLeftTabs.includes(id))  return 'bottomLeft'
  if (s.bottomRightTabs.includes(id)) return 'bottomRight'
  return null
}

function activeKey(p: Pane): keyof BeeHiveStore {
  if (p === 'left')        return 'leftActiveId'
  if (p === 'right')       return 'rightActiveId'
  if (p === 'bottomLeft')  return 'bottomLeftActiveId'
  return 'bottomRightActiveId'
}

function tabsKey(p: Pane): keyof BeeHiveStore {
  if (p === 'left')        return 'leftTabs'
  if (p === 'right')       return 'rightTabs'
  if (p === 'bottomLeft')  return 'bottomLeftTabs'
  return 'bottomRightTabs'
}

// Each window gets its own storage key via ?wid= URL param.
// New windows (wid present) start fresh; main window (no wid) restores saved state.
const _wid = new URLSearchParams(window.location.search).get('wid')
const STORE_KEY = _wid ? `beehive-session-state-${_wid}` : 'beehive-session-state'

export const useStore = create<BeeHiveStore>()(
  persist(
  (set) => ({
  sessions: [],
  leftTabs:        [],
  rightTabs:       [],
  bottomLeftTabs:  [],
  bottomRightTabs: [],
  leftActiveId:        null,
  rightActiveId:       null,
  bottomLeftActiveId:  null,
  bottomRightActiveId: null,
  targetPane:       'left',
  layoutMode:       'single',
  sidebarCollapsed: false,
  sidebarWidth:     224,

  theme:         (localStorage.getItem('theme') as Theme) ?? 'porsche',
  defaultDir:    localStorage.getItem('defaultDir') ?? DEFAULT_VAULT_DIR,
  defaultModel:  localStorage.getItem('defaultModel') ?? 'claude-sonnet-4-6[1m]',
  defaultEffort: localStorage.getItem('defaultEffort') ?? 'xhigh',
  termFontSize:  Number(localStorage.getItem('termFontSize') ?? '12.5'),
  settingsOpen: false,
  newSessionOpen: false,
  customAgents: loadCustomAgents(),
  agentOrder: (() => { try { return JSON.parse(localStorage.getItem('agentOrder') ?? '[]') } catch { return [] } })() as string[],
  builtinOverrides: (() => { try { return JSON.parse(localStorage.getItem('builtinOverrides') ?? '{}') } catch { return {} } })(),

  // ── Session CRUD ────────────────────────────────────────────────────────────

  setSessions: (incoming) =>
    set((s) => {
      // Preserve any label the user set — main-process state only tracks the
      // auto-generated name; the renderer store is the source of truth for labels.
      const savedLabels = new Map(s.sessions.map(sess => [sess.id, sess.label]))
      const sessions = incoming.map(sess => ({
        ...sess,
        label: savedLabels.get(sess.id) ?? sess.label,
      }))
      const ids = sessions.map(sess => sess.id)
      return {
        sessions,
        leftTabs: ids, leftActiveId: ids[0] ?? null,
        rightTabs: [], rightActiveId: null,
        bottomLeftTabs: [], bottomLeftActiveId: null,
        bottomRightTabs: [], bottomRightActiveId: null,
        layoutMode: 'single',
      }
    }),

  addSession: (session) =>
    set((s) => {
      const pane = s.targetPane
      const tk = tabsKey(pane) as 'leftTabs' | 'rightTabs' | 'bottomLeftTabs' | 'bottomRightTabs'
      const ak = activeKey(pane) as 'leftActiveId' | 'rightActiveId' | 'bottomLeftActiveId' | 'bottomRightActiveId'
      return {
        sessions: [...s.sessions, session],
        [tk]: [...(s[tk] as string[]), session.id],
        [ak]: session.id,
      }
    }),

  // Adds a child session (advisor) to sessions[] only — no pane tabs
  addChildSession: (session) =>
    set((s) => ({ sessions: [...s.sessions, session] })),

  // Swaps an offline session for a new live one, preserving its pane position and label
  replaceSession: (oldId, newSession) =>
    set((s) => {
      const old = s.sessions.find(sess => sess.id === oldId)
      const merged = old ? { ...newSession, label: old.label } : newSession
      const swap = (tabs: string[]) => tabs.map(t => t === oldId ? merged.id : t)
      const swapActive = (a: string | null) => a === oldId ? merged.id : a
      return {
        sessions: [...s.sessions.filter(sess => sess.id !== oldId), merged],
        leftTabs:        swap(s.leftTabs),
        rightTabs:       swap(s.rightTabs),
        bottomLeftTabs:  swap(s.bottomLeftTabs),
        bottomRightTabs: swap(s.bottomRightTabs),
        leftActiveId:        swapActive(s.leftActiveId),
        rightActiveId:       swapActive(s.rightActiveId),
        bottomLeftActiveId:  swapActive(s.bottomLeftActiveId),
        bottomRightActiveId: swapActive(s.bottomRightActiveId),
      }
    }),

  updateSession: (id, patch) =>
    set((s) => ({
      sessions: s.sessions.map(sess => sess.id === id ? { ...sess, ...patch } : sess)
    })),

  removeSession: (id) =>
    set((s) => {
      // Remove the target session and any of its children (e.g. counsel advisors)
      const childIds = s.sessions.filter(sess => sess.parentId === id).map(sess => sess.id)
      const toRemove = new Set([id, ...childIds])
      const remaining = s.sessions.filter(sess => !toRemove.has(sess.id))
      const remainingIds = new Set(remaining.map(sess => sess.id))

      let { leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
            leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId } = s

      const update = (tabs: string[], activeId: string | null): [string[], string | null] => {
        const next = tabs.filter(t => !toRemove.has(t))
        if (next.length === tabs.length) return [tabs, activeId]
        const nextActive = toRemove.has(activeId ?? '') ? next[next.length - 1] ?? null : activeId
        return [next, nextActive]
      }

      ;[leftTabs,       leftActiveId      ] = update(leftTabs,       leftActiveId)
      ;[rightTabs,      rightActiveId     ] = update(rightTabs,      rightActiveId)
      ;[bottomLeftTabs, bottomLeftActiveId] = update(bottomLeftTabs, bottomLeftActiveId)
      ;[bottomRightTabs,bottomRightActiveId]=update(bottomRightTabs,bottomRightActiveId)

      // Defensive: clear stale active pointers
      if (leftActiveId        && !remainingIds.has(leftActiveId))        leftActiveId        = leftTabs[leftTabs.length - 1] ?? null
      if (rightActiveId       && !remainingIds.has(rightActiveId))       rightActiveId       = rightTabs[rightTabs.length - 1] ?? null
      if (bottomLeftActiveId  && !remainingIds.has(bottomLeftActiveId))  bottomLeftActiveId  = bottomLeftTabs[bottomLeftTabs.length - 1] ?? null
      if (bottomRightActiveId && !remainingIds.has(bottomRightActiveId)) bottomRightActiveId = bottomRightTabs[bottomRightTabs.length - 1] ?? null

      return { sessions: remaining, leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
               leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId }
    }),

  // ── Tab management ──────────────────────────────────────────────────────────

  setLeftActive:        (id) => set({ leftActiveId: id }),
  setRightActive:       (id) => set({ rightActiveId: id }),
  setBottomLeftActive:  (id) => set({ bottomLeftActiveId: id }),
  setBottomRightActive: (id) => set({ bottomRightActiveId: id }),
  setTargetPane:        (pane) => set({ targetPane: pane }),

  setLayoutMode: (mode) =>
    set((s) => {
      if (mode === 'single') {
        // Merge all panes into left
        const allTabs = [...s.leftTabs, ...s.rightTabs, ...s.bottomLeftTabs, ...s.bottomRightTabs]
        const activeId = s.leftActiveId ?? s.rightActiveId ?? s.bottomLeftActiveId ?? s.bottomRightActiveId ?? allTabs[allTabs.length - 1] ?? null
        return { layoutMode: 'single', leftTabs: allTabs, leftActiveId: activeId,
                 rightTabs: [], rightActiveId: null,
                 bottomLeftTabs: [], bottomLeftActiveId: null,
                 bottomRightTabs: [], bottomRightActiveId: null }
      }
      if (mode === 'half') {
        // Merge bottom panes into their top counterparts
        const newLeft = [...s.leftTabs, ...s.bottomLeftTabs]
        const newRight = [...s.rightTabs, ...s.bottomRightTabs]
        const leftActive = s.leftActiveId ?? s.bottomLeftActiveId ?? newLeft[newLeft.length - 1] ?? null
        const rightActive = s.rightActiveId ?? s.bottomRightActiveId ?? newRight[newRight.length - 1] ?? null
        return { layoutMode: 'half', leftTabs: newLeft, leftActiveId: leftActive,
                 rightTabs: newRight, rightActiveId: rightActive,
                 bottomLeftTabs: [], bottomLeftActiveId: null,
                 bottomRightTabs: [], bottomRightActiveId: null }
      }
      if (mode === 'thirds') {
        // left | right | bottomLeft as three columns; bottomRight merges into right
        const newRight = [...s.rightTabs, ...s.bottomRightTabs]
        const rightActive = s.rightActiveId ?? s.bottomRightActiveId ?? newRight[newRight.length - 1] ?? null
        return { layoutMode: 'thirds', rightTabs: newRight, rightActiveId: rightActive,
                 bottomRightTabs: [], bottomRightActiveId: null }
      }
      // quad — just change mode, panes stay as-is
      return { layoutMode: 'quad' }
    }),

  moveToPane: (id, dest) =>
    set((s) => {
      const src = paneOf(id, s)
      if (!src || src === dest) return s

      const srcTabsKey = tabsKey(src) as 'leftTabs' | 'rightTabs' | 'bottomLeftTabs' | 'bottomRightTabs'
      const srcActiveKey = activeKey(src) as 'leftActiveId' | 'rightActiveId' | 'bottomLeftActiveId' | 'bottomRightActiveId'
      const destTabsKey = tabsKey(dest) as 'leftTabs' | 'rightTabs' | 'bottomLeftTabs' | 'bottomRightTabs'
      const destActiveKey = activeKey(dest) as 'leftActiveId' | 'rightActiveId' | 'bottomLeftActiveId' | 'bottomRightActiveId'

      const srcTabs = (s[srcTabsKey] as string[]).filter(t => t !== id)
      const srcActive = (s[srcActiveKey] as string | null) === id
        ? srcTabs[srcTabs.length - 1] ?? null
        : s[srcActiveKey] as string | null
      const destTabs = [...(s[destTabsKey] as string[]), id]

      return {
        [srcTabsKey]:   srcTabs,
        [srcActiveKey]: srcActive,
        [destTabsKey]:  destTabs,
        [destActiveKey]: id,
      }
    }),

  detachFromPane: (id) =>
    set((s) => {
      const update = (tabs: string[], activeId: string | null): [string[], string | null] => {
        if (!tabs.includes(id)) return [tabs, activeId]
        const next = tabs.filter(t => t !== id)
        return [next, activeId === id ? next[next.length - 1] ?? null : activeId]
      }
      let { leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
            leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId } = s
      ;[leftTabs,        leftActiveId       ] = update(leftTabs,        leftActiveId)
      ;[rightTabs,       rightActiveId      ] = update(rightTabs,       rightActiveId)
      ;[bottomLeftTabs,  bottomLeftActiveId ] = update(bottomLeftTabs,  bottomLeftActiveId)
      ;[bottomRightTabs, bottomRightActiveId] = update(bottomRightTabs, bottomRightActiveId)
      return { leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs,
               leftActiveId, rightActiveId, bottomLeftActiveId, bottomRightActiveId }
    }),

  focusSession: (id) =>
    set((s) => {
      const pane = paneOf(id, s)
      if (pane) {
        const ak = activeKey(pane) as 'leftActiveId' | 'rightActiveId' | 'bottomLeftActiveId' | 'bottomRightActiveId'
        return { [ak]: id }
      }
      // Not in any pane — bring into left pane
      return { leftTabs: [...s.leftTabs, id], leftActiveId: id }
    }),

  // ── Settings ────────────────────────────────────────────────────────────────

  setTheme: (theme) => {
    localStorage.setItem('theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
    set({ theme })
  },
  setDefaultDir: (dir) => {
    localStorage.setItem('defaultDir', dir)
    set({ defaultDir: dir })
  },
  setSettingsOpen:      (open) => set({ settingsOpen: open }),
  setNewSessionOpen:    (open) => set(open ? { newSessionOpen: true, settingsOpen: false } : { newSessionOpen: false }),
  setSidebarCollapsed:  (v)    => set({ sidebarCollapsed: v }),
  setSidebarWidth:      (w)    => set({ sidebarWidth: w }),

  setDefaultModel: (m) => { localStorage.setItem('defaultModel', m); set({ defaultModel: m }) },
  setDefaultEffort: (e) => { localStorage.setItem('defaultEffort', e); set({ defaultEffort: e }) },

  // ── Custom agents ───────────────────────────────────────────────────────────

  addCustomAgent: (agent) =>
    set((s) => {
      const updated = [...s.customAgents, agent]
      localStorage.setItem('customAgents', JSON.stringify(updated))
      return { customAgents: updated }
    }),
  updateCustomAgent: (id, patch) =>
    set((s) => {
      const updated = s.customAgents.map(a => a.id === id ? { ...a, ...patch } : a)
      localStorage.setItem('customAgents', JSON.stringify(updated))
      return { customAgents: updated }
    }),
  removeCustomAgent: (id) =>
    set((s) => {
      const updated = s.customAgents.filter(a => a.id !== id)
      localStorage.setItem('customAgents', JSON.stringify(updated))
      return { customAgents: updated }
    }),
  setAgentOrder: (order) => {
    localStorage.setItem('agentOrder', JSON.stringify(order))
    set({ agentOrder: order })
  },
  setBuiltinOverride: (id, override) =>
    set((s) => {
      const updated = { ...s.builtinOverrides, [id]: override }
      localStorage.setItem('builtinOverrides', JSON.stringify(updated))
      return { builtinOverrides: updated }
    }),
  clearBuiltinOverride: (id) =>
    set((s) => {
      const { [id]: _removed, ...rest } = s.builtinOverrides
      localStorage.setItem('builtinOverrides', JSON.stringify(rest))
      return { builtinOverrides: rest }
    }),
  reorderPane: (pane, fromId, toId) =>
    set((s) => {
      const tk = tabsKey(pane) as 'leftTabs' | 'rightTabs' | 'bottomLeftTabs' | 'bottomRightTabs'
      const tabs = [...(s[tk] as string[])]
      const from = tabs.indexOf(fromId)
      const to   = tabs.indexOf(toId)
      if (from === -1 || to === -1 || from === to) return s
      tabs.splice(from, 1)
      tabs.splice(to, 0, fromId)
      return { [tk]: tabs }
    }),
  reorderSession: (fromId, toId) =>
    set((s) => {
      const list = [...s.sessions]
      const from = list.findIndex(sess => sess.id === fromId)
      const to   = list.findIndex(sess => sess.id === toId)
      if (from === -1 || to === -1 || from === to) return s
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      return { sessions: list }
    })
  }),
  {
    name: STORE_KEY,
    storage: createJSONStorage(() => localStorage),
    // Only persist layout + sessions (as offline); ephemeral UI state is excluded
    partialize: (state) => ({
      sessions: state.sessions
        .filter(s => !s.parentId)
        .map(({ exitInfo: _exit, ...s }) => ({ ...s, status: 'offline' as const, topics: s.topics })),
      leftTabs:              state.leftTabs,
      rightTabs:             state.rightTabs,
      bottomLeftTabs:        state.bottomLeftTabs,
      bottomRightTabs:       state.bottomRightTabs,
      leftActiveId:          state.leftActiveId,
      rightActiveId:         state.rightActiveId,
      bottomLeftActiveId:    state.bottomLeftActiveId,
      bottomRightActiveId:   state.bottomRightActiveId,
      layoutMode:            state.layoutMode,
      sidebarWidth:          state.sidebarWidth,
      sidebarCollapsed:      state.sidebarCollapsed,
    }),
  }
))
