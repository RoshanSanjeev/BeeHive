// Parses raw PTY output to extract BeeHive session state
// Does NOT modify the stream — just reads it

export interface ParsedDelta {
  contextPercent?: number
  contextLabel?:  string
  lastRecap?:     string
  autoMode?:      boolean
  status?:        'idle' | 'running' | 'waiting'
  newTopic?:      string
}

const RE_CTX   = /Context:.*?(\d+)%.*?\((.+?)\)/
const RE_RECAP = /recap:\s*(.+)/
const RE_AUTO  = /auto mode (on|off)/
const RE_TASK  = /(\d+) tasks? \((\d+) done/

export function parse(chunk: string): ParsedDelta | null {
  // Strip ANSI escape codes for pattern matching.
  // Cursor-horizontal sequences (G) are replaced with a space to preserve word
  // boundaries — claude uses them for layout instead of literal space characters.
  const clean = chunk
    .replace(/\x1B\[[0-9;]*[a-zA-Z]/g, ' ')   // all CSI sequences → space (preserves word boundaries)
    .replace(/\x1B\[[\?][0-9;]*[hl]/g, ' ')   // private mode sequences → space
    .replace(/ {2,}/g, ' ')                     // collapse runs of spaces
  const delta: ParsedDelta = {}
  let matched = false

  const ctx = clean.match(RE_CTX)
  if (ctx) {
    delta.contextPercent = parseInt(ctx[1])
    delta.contextLabel   = ctx[2]
    matched = true
  }

  const recap = clean.match(RE_RECAP)
  if (recap) {
    const text = recap[1].trim()
    delta.lastRecap = text
    delta.newTopic  = text.slice(0, 48) + (text.length > 48 ? '…' : '')
    matched = true
  }

  const auto = clean.match(RE_AUTO)
  if (auto) {
    delta.autoMode = auto[1] === 'on'
    matched = true
  }

  const tasks = clean.match(RE_TASK)
  if (tasks) {
    delta.status = 'running'
    matched = true
  }

  // Prompt cursor — session is waiting for input
  if (clean.includes('> ') || clean.endsWith('> ')) {
    delta.status = 'waiting'
    matched = true
  }

  return matched ? delta : null
}
