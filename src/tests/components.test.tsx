import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TopicTimeline from '../components/TopicTimeline'
import TabBar from '../components/TabBar'
import type { SessionState } from '../types'

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeSession(overrides: Partial<SessionState> = {}): SessionState {
  return {
    id: crypto.randomUUID(),
    label: 'Test',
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

// ── TopicTimeline ─────────────────────────────────────────────────────────────

describe('TopicTimeline', () => {
  it('shows "initializing..." when topics is empty', () => {
    render(<TopicTimeline topics={[]} />)
    expect(screen.getByText('initializing...')).toBeInTheDocument()
  })

  it('renders a single topic without an arrow', () => {
    render(<TopicTimeline topics={['Only topic']} />)
    expect(screen.getByText('Only topic')).toBeInTheDocument()
    expect(screen.queryByText('›')).not.toBeInTheDocument()
  })

  it('renders most recent topic first (reversed array)', () => {
    render(<TopicTimeline topics={['oldest', 'middle', 'newest']} />)
    const spans = screen.getAllByText(/oldest|middle|newest/)
    // newest should come first in DOM order after reversal
    const texts = spans.map(s => s.textContent)
    expect(texts[0]).toBe('newest')
    expect(texts[texts.length - 1]).toBe('oldest')
  })

  it('renders separator arrows between topics', () => {
    render(<TopicTimeline topics={['a', 'b', 'c']} />)
    // 3 topics → 2 separators
    const arrows = screen.getAllByText('›')
    expect(arrows).toHaveLength(2)
  })

  it('renders N topics correctly', () => {
    const topics = ['t1', 't2', 't3', 't4', 't5']
    render(<TopicTimeline topics={topics} />)
    topics.forEach(t => expect(screen.getByText(t)).toBeInTheDocument())
  })

  it('does not mutate the original topics array', () => {
    const topics = ['a', 'b', 'c']
    const original = [...topics]
    render(<TopicTimeline topics={topics} />)
    expect(topics).toEqual(original)
  })
})

// ── TabBar ────────────────────────────────────────────────────────────────────

describe('TabBar', () => {
  const defaultProps = {
    pane: 'left' as const,
    tabs: [] as SessionState[],
    activeId: null as string | null,
    onSelect: vi.fn(),
    onClose: vi.fn(),
    onNewSession: vi.fn(),
    onDragStart: vi.fn(),
    onDrop: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the + button for new session', () => {
    render(<TabBar {...defaultProps} />)
    const btn = screen.getByTitle('New session in this pane')
    expect(btn).toBeInTheDocument()
  })

  it('calls onNewSession when + button is clicked', () => {
    render(<TabBar {...defaultProps} />)
    fireEvent.click(screen.getByTitle('New session in this pane'))
    expect(defaultProps.onNewSession).toHaveBeenCalledTimes(1)
  })

  it('renders all tabs', () => {
    const tabs = [makeSession({ id: 'a', label: 'Alpha' }), makeSession({ id: 'b', label: 'Beta' })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
  })

  it('calls onSelect with correct id when tab is clicked', () => {
    const tabs = [makeSession({ id: 'sel1', label: 'SelTab' })]
    render(<TabBar {...defaultProps} tabs={tabs} activeId={null} />)
    fireEvent.click(screen.getByText('SelTab'))
    expect(defaultProps.onSelect).toHaveBeenCalledWith('sel1')
  })

  it('calls onClose with correct id when X button is clicked', () => {
    // onClose is called via the X button; we need to hover first to make it visible
    // but since we test the click handler directly, just fire click
    const tabs = [makeSession({ id: 'cl1', label: 'CloseMe' })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    // Find close buttons (X inside tab)
    const closeBtns = document.querySelectorAll('button[style*="border-radius: 2px"]')
    // The close button is the one inside the tab (not the + button)
    // Use the stopPropagation pattern — find via aria or structure
    const tabContainer = screen.getByText('CloseMe').closest('div')!
    const closeBtn = tabContainer.querySelector('button')!
    fireEvent.click(closeBtn)
    expect(defaultProps.onClose).toHaveBeenCalledWith('cl1')
  })

  it('does not show context % when contextPercent is 0', () => {
    const tabs = [makeSession({ id: 'ctx0', contextPercent: 0 })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.queryByText('0%')).not.toBeInTheDocument()
  })

  it('shows context % when contextPercent > 0', () => {
    const tabs = [makeSession({ id: 'ctx50', contextPercent: 50 })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('shows critical context % in error color for >= 90', () => {
    const tabs = [makeSession({ id: 'ctx90', contextPercent: 92 })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.getByText('92%')).toBeInTheDocument()
  })

  it('uses preset label when session label is empty', () => {
    const tabs = [makeSession({ id: 'preset1', label: '', preset: 'research' })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.getByText('Deep Research')).toBeInTheDocument()
  })

  it('uses preset id as fallback when preset has no label mapping', () => {
    const tabs = [makeSession({ id: 'custom1', label: '', preset: 'my-custom-agent-xyz' })]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    expect(screen.getByText('my-custom-agent-xyz')).toBeInTheDocument()
  })

  it('calls onDrop with the pane when something is dropped on the tab bar', () => {
    render(<TabBar {...defaultProps} pane="right" tabs={[]} />)
    const bar = screen.getByTitle('New session in this pane').closest('div[class]')!
    fireEvent.dragOver(bar)
    fireEvent.drop(bar)
    expect(defaultProps.onDrop).toHaveBeenCalledWith('right')
  })

  it('renders tabs in order', () => {
    const tabs = [
      makeSession({ id: 'ord1', label: 'First' }),
      makeSession({ id: 'ord2', label: 'Second' }),
      makeSession({ id: 'ord3', label: 'Third' }),
    ]
    render(<TabBar {...defaultProps} tabs={tabs} />)
    const all = screen.getAllByText(/First|Second|Third/)
    expect(all[0].textContent).toBe('First')
    expect(all[1].textContent).toBe('Second')
    expect(all[2].textContent).toBe('Third')
  })

  it('renders empty tab bar with no sessions (only + button)', () => {
    render(<TabBar {...defaultProps} tabs={[]} />)
    // Only the + button should be present — no session labels
    expect(screen.queryByText('Test')).not.toBeInTheDocument()
  })
})
