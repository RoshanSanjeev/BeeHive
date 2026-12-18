import { describe, it, expect, beforeEach } from 'vitest'

// localStorage is mocked globally in setup.ts (setup runs before this file is
// evaluated, so the store module picks up the mock on import).
import { useStore } from '../store/sessionStore'
import type { SessionState, CustomAgentConfig } from '../types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeSession(overrides: Partial<SessionState> = {}): SessionState {
  return {
    id: crypto.randomUUID(),
    label: 'Test session',
    preset: 'blank',
    workingDir: '~',
    contextPercent: 0,
    contextLabel: '0k/200k',
    lastRecap: '',
    autoMode: false,
    status: 'idle',
    createdAt: Date.now(),
    topics: [],
    ...overrides,
  }
}

function makeAgent(overrides: Partial<CustomAgentConfig> = {}): CustomAgentConfig {
  return {
    id: crypto.randomUUID(),
    tag: '[ TEST ]',
    name: 'Test Agent',
    desc: 'A test agent',
    initialPrompt: 'Hello',
    defaultDir: '~',
    ...overrides,
  }
}

// Reset Zustand store to a clean baseline before every test.  The localStorage
// mock is cleared by setup.ts beforeEach, so we only need to reset store state.
beforeEach(() => {
  useStore.setState({
    sessions: [],
    leftTabs: [],
    rightTabs: [],
    bottomLeftTabs: [],
    bottomRightTabs: [],
    leftActiveId: null,
    rightActiveId: null,
    bottomLeftActiveId: null,
    bottomRightActiveId: null,
    targetPane: 'left',
    layoutMode: 'single',
    theme: 'porsche',
    defaultDir: '~/Documents/Vault',
    termFontSize: 12.5,
    settingsOpen: false,
    newSessionOpen: false,
    customAgents: [],
  })
})

// ---------------------------------------------------------------------------
// addSession
// ---------------------------------------------------------------------------

describe('addSession', () => {
  it('adds a session to leftTabs when targetPane is left', () => {
    const s = makeSession({ id: 'aaa' })
    useStore.getState().addSession(s)
    const { leftTabs, leftActiveId, sessions } = useStore.getState()
    expect(leftTabs).toContain('aaa')
    expect(leftActiveId).toBe('aaa')
    expect(sessions).toHaveLength(1)
  })

  it('adds a session to rightTabs when targetPane is right', () => {
    useStore.getState().setTargetPane('right')
    const s = makeSession({ id: 'bbb' })
    useStore.getState().addSession(s)
    const { rightTabs, rightActiveId, leftTabs } = useStore.getState()
    expect(rightTabs).toContain('bbb')
    expect(rightActiveId).toBe('bbb')
    expect(leftTabs).toHaveLength(0)
  })

  it('adds a session to bottomLeftTabs when targetPane is bottomLeft', () => {
    useStore.getState().setTargetPane('bottomLeft')
    const s = makeSession({ id: 'bl1' })
    useStore.getState().addSession(s)
    const { bottomLeftTabs, bottomLeftActiveId } = useStore.getState()
    expect(bottomLeftTabs).toContain('bl1')
    expect(bottomLeftActiveId).toBe('bl1')
  })

  it('adds a session to bottomRightTabs when targetPane is bottomRight', () => {
    useStore.getState().setTargetPane('bottomRight')
    const s = makeSession({ id: 'br1' })
    useStore.getState().addSession(s)
    const { bottomRightTabs, bottomRightActiveId } = useStore.getState()
    expect(bottomRightTabs).toContain('br1')
    expect(bottomRightActiveId).toBe('br1')
  })

  it('makes the newest session active in its pane', () => {
    const s1 = makeSession({ id: 'c1' })
    const s2 = makeSession({ id: 'c2' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    expect(useStore.getState().leftActiveId).toBe('c2')
  })

  it('accumulates multiple sessions in leftTabs in insertion order', () => {
    const s1 = makeSession({ id: 'd1' })
    const s2 = makeSession({ id: 'd2' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    expect(useStore.getState().leftTabs).toEqual(['d1', 'd2'])
  })

  it('does not touch rightTabs when adding to left', () => {
    useStore.getState().addSession(makeSession({ id: 'e1' }))
    expect(useStore.getState().rightTabs).toHaveLength(0)
    expect(useStore.getState().rightActiveId).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// removeSession
// ---------------------------------------------------------------------------

describe('removeSession', () => {
  it('removes session from leftTabs and updates active to last remaining', () => {
    const s1 = makeSession({ id: 'r1' })
    const s2 = makeSession({ id: 'r2' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    useStore.getState().removeSession('r2')
    const { leftTabs, leftActiveId } = useStore.getState()
    expect(leftTabs).toEqual(['r1'])
    expect(leftActiveId).toBe('r1')
  })

  it('sets leftActiveId to null when last left session is removed', () => {
    const s = makeSession({ id: 'only' })
    useStore.getState().addSession(s)
    useStore.getState().removeSession('only')
    expect(useStore.getState().leftActiveId).toBeNull()
    expect(useStore.getState().leftTabs).toHaveLength(0)
  })

  it('removes session from rightTabs and clears rightActiveId', () => {
    useStore.getState().setTargetPane('right')
    const s = makeSession({ id: 'right1' })
    useStore.getState().addSession(s)
    useStore.getState().removeSession('right1')
    expect(useStore.getState().rightTabs).toHaveLength(0)
    expect(useStore.getState().rightActiveId).toBeNull()
  })

  it('removes session from bottomLeftTabs', () => {
    useStore.getState().setTargetPane('bottomLeft')
    const s = makeSession({ id: 'bl_rm' })
    useStore.getState().addSession(s)
    useStore.getState().removeSession('bl_rm')
    expect(useStore.getState().bottomLeftTabs).toHaveLength(0)
    expect(useStore.getState().bottomLeftActiveId).toBeNull()
  })

  it('removes session from bottomRightTabs', () => {
    useStore.getState().setTargetPane('bottomRight')
    const s = makeSession({ id: 'br_rm' })
    useStore.getState().addSession(s)
    useStore.getState().removeSession('br_rm')
    expect(useStore.getState().bottomRightTabs).toHaveLength(0)
    expect(useStore.getState().bottomRightActiveId).toBeNull()
  })

  it('is a no-op for a nonexistent id — does not throw and does not modify sessions', () => {
    const s = makeSession({ id: 'exists' })
    useStore.getState().addSession(s)
    expect(() => useStore.getState().removeSession('ghost')).not.toThrow()
    expect(useStore.getState().sessions).toHaveLength(1)
  })

  it('active falls back to last-in-remaining when the active tab is removed mid-list', () => {
    const s1 = makeSession({ id: 'mid1' })
    const s2 = makeSession({ id: 'mid2' })
    const s3 = makeSession({ id: 'mid3' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    useStore.getState().addSession(s3)
    useStore.getState().setLeftActive('mid2')
    useStore.getState().removeSession('mid2')
    // remaining: ['mid1', 'mid3'] — active falls to last element
    expect(useStore.getState().leftActiveId).toBe('mid3')
  })

  it('does not alter rightActiveId when removing a left session', () => {
    useStore.getState().setTargetPane('right')
    const rs = makeSession({ id: 'r_stay' })
    useStore.getState().addSession(rs)
    useStore.getState().setTargetPane('left')
    const ls = makeSession({ id: 'l_remove' })
    useStore.getState().addSession(ls)
    useStore.getState().removeSession('l_remove')
    expect(useStore.getState().rightActiveId).toBe('r_stay')
  })

  it('ghost session: removeSession clears stale active pointer when id is absent from both tab lists', () => {
    // Inject a session directly into sessions[] but NOT into leftTabs/rightTabs,
    // then point leftActiveId at it — simulates a state inconsistency.
    const ghost = makeSession({ id: 'ghost_id' })
    useStore.setState((s) => ({ sessions: [...s.sessions, ghost] }))
    useStore.setState({ leftActiveId: 'ghost_id' })

    useStore.getState().removeSession('ghost_id')

    const { sessions, leftActiveId } = useStore.getState()
    expect(sessions.find(x => x.id === 'ghost_id')).toBeUndefined()
    // Fixed: stale pointer is now cleared
    expect(leftActiveId).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// setLayoutMode
// ---------------------------------------------------------------------------

describe('setLayoutMode', () => {
  it('sets layoutMode to half', () => {
    useStore.getState().setLayoutMode('half')
    expect(useStore.getState().layoutMode).toBe('half')
  })

  it('sets layoutMode to quad', () => {
    useStore.getState().setLayoutMode('quad')
    expect(useStore.getState().layoutMode).toBe('quad')
  })

  it('collapses all panes into leftTabs when set to single', () => {
    const s1 = makeSession({ id: 'left1' })
    const s2 = makeSession({ id: 'right1' })
    useStore.getState().addSession(s1)
    useStore.getState().setTargetPane('right')
    useStore.getState().addSession(s2)

    useStore.getState().setLayoutMode('single')

    const { leftTabs, rightTabs, rightActiveId, layoutMode } = useStore.getState()
    expect(layoutMode).toBe('single')
    expect(rightTabs).toHaveLength(0)
    expect(rightActiveId).toBeNull()
    expect(leftTabs).toContain('left1')
    expect(leftTabs).toContain('right1')
  })

  it('setLayoutMode("single") is safe when rightTabs is already empty', () => {
    useStore.getState().setLayoutMode('half')
    expect(() => useStore.getState().setLayoutMode('single')).not.toThrow()
    expect(useStore.getState().rightTabs).toHaveLength(0)
    expect(useStore.getState().layoutMode).toBe('single')
  })

  it('preserves existing leftActiveId when collapsing to single', () => {
    const s1 = makeSession({ id: 'pL1' })
    const s2 = makeSession({ id: 'pR1' })
    useStore.getState().addSession(s1)
    useStore.getState().setTargetPane('right')
    useStore.getState().addSession(s2)
    useStore.getState().setLeftActive('pL1')

    useStore.getState().setLayoutMode('single')
    expect(useStore.getState().leftActiveId).toBe('pL1')
  })

  it('falls back to rightActiveId for leftActiveId when leftActiveId was null on collapse to single', () => {
    useStore.getState().setTargetPane('right')
    const s = makeSession({ id: 'onlyRight' })
    useStore.getState().addSession(s)
    useStore.setState({ leftActiveId: null })

    useStore.getState().setLayoutMode('single')

    expect(useStore.getState().leftActiveId).toBe('onlyRight')
  })

  it('half mode merges bottomLeft into left and bottomRight into right', () => {
    // Set up all 4 panes
    useStore.getState().addSession(makeSession({ id: 'L1' }))
    useStore.getState().setTargetPane('right')
    useStore.getState().addSession(makeSession({ id: 'R1' }))
    useStore.getState().setTargetPane('bottomLeft')
    useStore.getState().addSession(makeSession({ id: 'BL1' }))
    useStore.getState().setTargetPane('bottomRight')
    useStore.getState().addSession(makeSession({ id: 'BR1' }))

    useStore.getState().setLayoutMode('half')

    const { leftTabs, rightTabs, bottomLeftTabs, bottomRightTabs, layoutMode } = useStore.getState()
    expect(layoutMode).toBe('half')
    expect(leftTabs).toContain('L1')
    expect(leftTabs).toContain('BL1')
    expect(rightTabs).toContain('R1')
    expect(rightTabs).toContain('BR1')
    expect(bottomLeftTabs).toHaveLength(0)
    expect(bottomRightTabs).toHaveLength(0)
  })

  it('quad mode just sets the flag, leaving pane arrays unchanged', () => {
    useStore.getState().addSession(makeSession({ id: 'qL1' }))
    useStore.getState().setTargetPane('right')
    useStore.getState().addSession(makeSession({ id: 'qR1' }))

    useStore.getState().setLayoutMode('quad')

    const { layoutMode, leftTabs, rightTabs } = useStore.getState()
    expect(layoutMode).toBe('quad')
    expect(leftTabs).toContain('qL1')
    expect(rightTabs).toContain('qR1')
  })
})

// ---------------------------------------------------------------------------
// setTargetPane
// ---------------------------------------------------------------------------

describe('setTargetPane', () => {
  it('updates targetPane to right', () => {
    useStore.getState().setTargetPane('right')
    expect(useStore.getState().targetPane).toBe('right')
  })

  it('updates targetPane to bottomLeft', () => {
    useStore.getState().setTargetPane('bottomLeft')
    expect(useStore.getState().targetPane).toBe('bottomLeft')
  })

  it('updates targetPane to bottomRight', () => {
    useStore.getState().setTargetPane('bottomRight')
    expect(useStore.getState().targetPane).toBe('bottomRight')
  })

  it('updates targetPane back to left', () => {
    useStore.getState().setTargetPane('right')
    useStore.getState().setTargetPane('left')
    expect(useStore.getState().targetPane).toBe('left')
  })
})

// ---------------------------------------------------------------------------
// setSessions (app launch reset)
// ---------------------------------------------------------------------------

describe('setSessions', () => {
  it('puts all sessions into leftTabs and clears rightTabs', () => {
    const sessions = [makeSession({ id: 'a' }), makeSession({ id: 'b' })]
    useStore.getState().setSessions(sessions)
    const { leftTabs, rightTabs, leftActiveId } = useStore.getState()
    expect(leftTabs).toEqual(['a', 'b'])
    expect(rightTabs).toHaveLength(0)
    expect(leftActiveId).toBe('a')
  })

  it('handles an empty sessions array gracefully', () => {
    useStore.getState().setSessions([])
    expect(useStore.getState().leftTabs).toHaveLength(0)
    expect(useStore.getState().leftActiveId).toBeNull()
    expect(useStore.getState().rightActiveId).toBeNull()
  })

  it('clears previously-populated rightTabs on reset', () => {
    useStore.getState().setTargetPane('right')
    useStore.getState().addSession(makeSession({ id: 'old_right' }))
    useStore.getState().setSessions([makeSession({ id: 'new1' })])
    expect(useStore.getState().rightTabs).toHaveLength(0)
    expect(useStore.getState().rightActiveId).toBeNull()
  })

  it('clears bottom pane tabs on reset', () => {
    useStore.getState().setTargetPane('bottomLeft')
    useStore.getState().addSession(makeSession({ id: 'bl_old' }))
    useStore.getState().setSessions([makeSession({ id: 'fresh' })])
    expect(useStore.getState().bottomLeftTabs).toHaveLength(0)
    expect(useStore.getState().bottomLeftActiveId).toBeNull()
    expect(useStore.getState().bottomRightTabs).toHaveLength(0)
    expect(useStore.getState().layoutMode).toBe('single')
  })
})

// ---------------------------------------------------------------------------
// setTheme
// ---------------------------------------------------------------------------

describe('setTheme', () => {
  it('updates store theme', () => {
    useStore.getState().setTheme('dark')
    expect(useStore.getState().theme).toBe('dark')
  })

  it('persists theme to localStorage', () => {
    useStore.getState().setTheme('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('persists a different theme value', () => {
    useStore.getState().setTheme('light')
    expect(localStorage.getItem('theme')).toBe('light')
    expect(useStore.getState().theme).toBe('light')
  })
})

// ---------------------------------------------------------------------------
// setDefaultDir
// ---------------------------------------------------------------------------

describe('setDefaultDir', () => {
  it('updates store defaultDir', () => {
    useStore.getState().setDefaultDir('/tmp/test')
    expect(useStore.getState().defaultDir).toBe('/tmp/test')
  })

  it('persists defaultDir to localStorage', () => {
    useStore.getState().setDefaultDir('/tmp/test')
    expect(localStorage.getItem('defaultDir')).toBe('/tmp/test')
  })
})

// ---------------------------------------------------------------------------
// moveToPane
// ---------------------------------------------------------------------------

describe('moveToPane', () => {
  it('moves a tab from left to right, setting rightActiveId', () => {
    const s = makeSession({ id: 'mv1' })
    useStore.getState().addSession(s)
    useStore.getState().moveToPane('mv1', 'right')
    const { leftTabs, rightTabs, rightActiveId } = useStore.getState()
    expect(leftTabs).not.toContain('mv1')
    expect(rightTabs).toContain('mv1')
    expect(rightActiveId).toBe('mv1')
  })

  it('moves a tab from right to left, setting leftActiveId', () => {
    useStore.getState().setTargetPane('right')
    const s = makeSession({ id: 'mv2' })
    useStore.getState().addSession(s)
    useStore.getState().moveToPane('mv2', 'left')
    expect(useStore.getState().leftTabs).toContain('mv2')
    expect(useStore.getState().leftActiveId).toBe('mv2')
    expect(useStore.getState().rightTabs).not.toContain('mv2')
  })

  it('moves a tab from left to bottomLeft', () => {
    const s = makeSession({ id: 'mv_bl' })
    useStore.getState().addSession(s)
    useStore.getState().moveToPane('mv_bl', 'bottomLeft')
    expect(useStore.getState().leftTabs).not.toContain('mv_bl')
    expect(useStore.getState().bottomLeftTabs).toContain('mv_bl')
    expect(useStore.getState().bottomLeftActiveId).toBe('mv_bl')
  })

  it('moves a tab from left to bottomRight', () => {
    const s = makeSession({ id: 'mv_br' })
    useStore.getState().addSession(s)
    useStore.getState().moveToPane('mv_br', 'bottomRight')
    expect(useStore.getState().bottomRightTabs).toContain('mv_br')
    expect(useStore.getState().bottomRightActiveId).toBe('mv_br')
  })

  it('returns unchanged state when src === dest (left to left)', () => {
    const s = makeSession({ id: 'mv3' })
    useStore.getState().addSession(s)
    const before = useStore.getState().leftTabs.slice()
    useStore.getState().moveToPane('mv3', 'left')
    expect(useStore.getState().leftTabs).toEqual(before)
  })

  it('does not throw for a nonexistent id', () => {
    expect(() => useStore.getState().moveToPane('ghost', 'right')).not.toThrow()
  })

  it('updates active in source pane when the active tab is the one being moved', () => {
    const s1 = makeSession({ id: 'src1' })
    const s2 = makeSession({ id: 'src2' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    useStore.getState().setLeftActive('src2')
    useStore.getState().moveToPane('src2', 'right')
    // src2 was active and last in leftTabs; after removal, src1 becomes last
    expect(useStore.getState().leftActiveId).toBe('src1')
  })
})

// ---------------------------------------------------------------------------
// setLeftActive / setRightActive / setBottomLeftActive / setBottomRightActive
// ---------------------------------------------------------------------------

describe('pane active setters', () => {
  it('setLeftActive updates leftActiveId', () => {
    const s1 = makeSession({ id: 'la1' })
    const s2 = makeSession({ id: 'la2' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    useStore.getState().setLeftActive('la1')
    expect(useStore.getState().leftActiveId).toBe('la1')
  })

  it('setRightActive updates rightActiveId', () => {
    useStore.getState().setTargetPane('right')
    const s = makeSession({ id: 'ra1' })
    useStore.getState().addSession(s)
    useStore.getState().setRightActive('ra1')
    expect(useStore.getState().rightActiveId).toBe('ra1')
  })

  it('setBottomLeftActive updates bottomLeftActiveId', () => {
    useStore.getState().setTargetPane('bottomLeft')
    const s = makeSession({ id: 'bla1' })
    useStore.getState().addSession(s)
    useStore.getState().setBottomLeftActive('bla1')
    expect(useStore.getState().bottomLeftActiveId).toBe('bla1')
  })

  it('setBottomRightActive updates bottomRightActiveId', () => {
    useStore.getState().setTargetPane('bottomRight')
    const s = makeSession({ id: 'bra1' })
    useStore.getState().addSession(s)
    useStore.getState().setBottomRightActive('bra1')
    expect(useStore.getState().bottomRightActiveId).toBe('bra1')
  })
})

// ---------------------------------------------------------------------------
// updateSession
// ---------------------------------------------------------------------------

describe('updateSession', () => {
  it('patches a session by id', () => {
    const s = makeSession({ id: 'up1', contextPercent: 0 })
    useStore.getState().addSession(s)
    useStore.getState().updateSession('up1', { contextPercent: 42, lastRecap: 'Working' })
    const updated = useStore.getState().sessions.find(x => x.id === 'up1')
    expect(updated!.contextPercent).toBe(42)
    expect(updated!.lastRecap).toBe('Working')
  })

  it('does not mutate other sessions', () => {
    const s1 = makeSession({ id: 'u1', label: 'one' })
    const s2 = makeSession({ id: 'u2', label: 'two' })
    useStore.getState().addSession(s1)
    useStore.getState().addSession(s2)
    useStore.getState().updateSession('u1', { label: 'updated' })
    expect(useStore.getState().sessions.find(x => x.id === 'u2')!.label).toBe('two')
  })

  it('is a no-op for a nonexistent id', () => {
    const s = makeSession({ id: 'real' })
    useStore.getState().addSession(s)
    expect(() =>
      useStore.getState().updateSession('nonexistent', { label: 'ghost' })
    ).not.toThrow()
    expect(useStore.getState().sessions).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// addCustomAgent / updateCustomAgent / removeCustomAgent
// ---------------------------------------------------------------------------

describe('customAgents', () => {
  it('addCustomAgent appends the agent to the list', () => {
    const agent = makeAgent({ id: 'x1' })
    useStore.getState().addCustomAgent(agent)
    expect(useStore.getState().customAgents).toHaveLength(1)
    expect(useStore.getState().customAgents[0].id).toBe('x1')
  })

  it('addCustomAgent persists to localStorage', () => {
    const agent = makeAgent({ id: 'x1' })
    useStore.getState().addCustomAgent(agent)
    const stored = JSON.parse(localStorage.getItem('customAgents') ?? '[]')
    expect(stored[0].id).toBe('x1')
  })

  it('addCustomAgent accumulates multiple agents', () => {
    useStore.getState().addCustomAgent(makeAgent({ id: 'a1' }))
    useStore.getState().addCustomAgent(makeAgent({ id: 'a2' }))
    expect(useStore.getState().customAgents).toHaveLength(2)
  })

  it('updateCustomAgent patches the matching agent by id', () => {
    const agent = makeAgent({ id: 'u1', name: 'Original' })
    useStore.getState().addCustomAgent(agent)
    useStore.getState().updateCustomAgent('u1', { name: 'Updated' })
    expect(useStore.getState().customAgents[0].name).toBe('Updated')
  })

  it('updateCustomAgent syncs the patch to localStorage', () => {
    const agent = makeAgent({ id: 'u2' })
    useStore.getState().addCustomAgent(agent)
    useStore.getState().updateCustomAgent('u2', { name: 'Synced' })
    const stored = JSON.parse(localStorage.getItem('customAgents') ?? '[]')
    expect(stored[0].name).toBe('Synced')
  })

  it('updateCustomAgent does not mutate other agents', () => {
    const a1 = makeAgent({ id: 'g1', name: 'First' })
    const a2 = makeAgent({ id: 'g2', name: 'Second' })
    useStore.getState().addCustomAgent(a1)
    useStore.getState().addCustomAgent(a2)
    useStore.getState().updateCustomAgent('g1', { name: 'Modified' })
    expect(useStore.getState().customAgents.find(a => a.id === 'g2')!.name).toBe('Second')
  })

  it('removeCustomAgent deletes the agent from the list', () => {
    const agent = makeAgent({ id: 'del1' })
    useStore.getState().addCustomAgent(agent)
    useStore.getState().removeCustomAgent('del1')
    expect(useStore.getState().customAgents).toHaveLength(0)
  })

  it('removeCustomAgent syncs deletion to localStorage', () => {
    const agent = makeAgent({ id: 'del2' })
    useStore.getState().addCustomAgent(agent)
    useStore.getState().removeCustomAgent('del2')
    const stored = JSON.parse(localStorage.getItem('customAgents') ?? '[]')
    expect(stored).toHaveLength(0)
  })

  it('removeCustomAgent is a no-op for a nonexistent id', () => {
    const agent = makeAgent({ id: 'keep' })
    useStore.getState().addCustomAgent(agent)
    expect(() => useStore.getState().removeCustomAgent('ghost')).not.toThrow()
    expect(useStore.getState().customAgents).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// settingsOpen / newSessionOpen toggles
// ---------------------------------------------------------------------------

describe('settingsOpen / newSessionOpen', () => {
  it('setSettingsOpen(true) opens settings', () => {
    useStore.getState().setSettingsOpen(true)
    expect(useStore.getState().settingsOpen).toBe(true)
  })

  it('setSettingsOpen(false) closes settings', () => {
    useStore.getState().setSettingsOpen(true)
    useStore.getState().setSettingsOpen(false)
    expect(useStore.getState().settingsOpen).toBe(false)
  })

  it('setNewSessionOpen(true) opens new-session dialog', () => {
    useStore.getState().setNewSessionOpen(true)
    expect(useStore.getState().newSessionOpen).toBe(true)
  })

  it('setNewSessionOpen(false) closes new-session dialog', () => {
    useStore.getState().setNewSessionOpen(true)
    useStore.getState().setNewSessionOpen(false)
    expect(useStore.getState().newSessionOpen).toBe(false)
  })
})
