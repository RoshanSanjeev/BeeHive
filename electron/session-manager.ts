import * as pty from 'node-pty'
import { randomUUID } from 'crypto'
import os from 'os'
import path from 'path'
import { webContents } from 'electron'
import { parse } from './output-parser'
import { PRESETS } from './presets'
import type { SessionState, CreateSessionOpts } from '../src/types'

interface SessionEntry {
  state: SessionState
  pty: pty.IPty
  promptSeen: boolean
  webContentsId: number
}

const sessions = new Map<string, SessionEntry>()

function sendTo(wcId: number, channel: string, ...args: unknown[]) {
  const wc = webContents.fromId(wcId)
  if (!wc || wc.isDestroyed()) return
  try { wc.send(channel, ...args) } catch { /* destroyed between guard and send */ }
}

export function killAllSessions() {
  for (const entry of sessions.values()) {
    try { entry.pty.kill() } catch { /* already dead */ }
  }
  sessions.clear()
}

export function killSessionsForWebContents(wcId: number) {
  for (const [id, entry] of sessions.entries()) {
    if (entry.webContentsId === wcId) {
      try { entry.pty.kill() } catch { /* already dead */ }
      sessions.delete(id)
    }
  }
}

// Claude Code start-up dialogs (folder trust, bypass-permissions acceptance) default to
// "No, exit" — typing a prompt + Enter into one silently kills the session. While one is
// showing we never inject; the user answers it, then we inject once the real input box
// (status line hints) appears.
const STARTUP_DIALOG = /trust this folder|Quick safety check|enter to confirm|Yes, I accept|No, exit/i
const READY_AFTER_DIALOG = /bypass permissions on|for shortcuts|shift\+tab/i

const ANSI = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\))/g

// Why a session's process ended on its own, so the renderer can explain it instead of the
// tab silently vanishing (which looks like a crash).
function exitReason(tail: string, exitCode: number): 'trust' | 'not-found' | 'other' {
  if (/isn't trusted|not trusted|didn't start because/i.test(tail)) return 'trust'
  if (exitCode === 127 || /command not found: claude/i.test(tail)) return 'not-found'
  return 'other'
}

function expandHome(dir: string): string {
  return dir.startsWith('~') ? path.join(os.homedir(), dir.slice(1)) : dir
}

export function createSession(opts: CreateSessionOpts, webContentsId: number): SessionState {
  const id = randomUUID()

  // Resolve preset config — built-in lookup or custom agent passthrough
  const builtinPreset = PRESETS[opts.preset]
  const basePrompt    = opts.initialPrompt ?? builtinPreset?.initialPrompt ?? ''
  // Prepend /model and /effort commands so they fire before the agent prompt
  const modelCmd  = opts.model  ? `/model ${opts.model}\r`  : ''
  const effortCmd = opts.effort ? `/effort ${opts.effort}\r` : ''
  const resolvedPrompt = modelCmd + effortCmd + basePrompt
  const resolvedDir    = opts.workingDir    ?? builtinPreset?.defaultDir    ?? '~'
  const workDir        = expandHome(resolvedDir)
  const presetName     = builtinPreset?.name ?? opts.preset
  const sameCount      = Array.from(sessions.values()).filter(e => e.state.preset === opts.preset).length
  const autoLabel      = sameCount === 0 ? presetName : `${presetName} (${sameCount + 1})`

  const state: SessionState = {
    id,
    label:          opts.label || autoLabel,
    preset:         opts.preset,
    workingDir:     workDir,
    contextPercent: 0,
    contextLabel:   '0k/200k',
    lastRecap:      '',
    autoMode:       false,
    status:         'running',
    createdAt:      Date.now(),
    topics:         ['Initializing…']
  }

  const shell = process.env.SHELL ?? '/bin/zsh'
  const isBlank = opts.preset === 'blank' || opts.preset === 'terminal'
  const shellArgs = isBlank
    ? ['-l']
    : ['-l', '-c', 'claude --dangerously-skip-permissions']

  const ptyProcess = pty.spawn(shell, shellArgs, {
    name: 'xterm-256color',
    cols: opts.cols,
    rows: opts.rows,
    cwd: workDir,
    env: {
      ...process.env,
      TERM: 'xterm-256color',
      COLORTERM: 'truecolor'
    } as Record<string, string>
  })

  const entry: SessionEntry = { state, pty: ptyProcess, promptSeen: isBlank, webContentsId }
  sessions.set(id, entry)

  // Helper: inject the initial prompt once, idempotent via promptSeen flag
  let dialogOpen = false
  const injectPrompt = () => {
    if (entry.promptSeen || !resolvedPrompt || dialogOpen) return
    entry.promptSeen = true
    setTimeout(() => {
      try { ptyProcess.write(resolvedPrompt + '\r') } catch { /* session gone */ }
    }, 400)
  }

  // Fallback: inject after 6 seconds even if prompt-detection patterns never fired.
  // This guarantees all agents with an initialPrompt receive it regardless of
  // claude version / startup output variation.
  const fallbackTimer = resolvedPrompt && !isBlank
    ? setTimeout(injectPrompt, 6000)
    : null

  let tail = ''
  ptyProcess.onData(data => {
    sendTo(webContentsId, 'session:output', id, data)
    tail = (tail + data
      .replace(/\x1B\[(\d*)C/g, (_m, n) => ' '.repeat(Number(n) || 1))  // cursor-forward = spaces
      .replace(ANSI, '')
      .replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '')).slice(-4000)

    const delta = parse(data)
    if (delta) {
      let changed = false

      if (delta.contextPercent !== undefined) { state.contextPercent = delta.contextPercent; changed = true }
      if (delta.contextLabel   !== undefined) { state.contextLabel   = delta.contextLabel;   changed = true }
      if (delta.autoMode       !== undefined) { state.autoMode       = delta.autoMode;       changed = true }
      if (delta.status         !== undefined) { state.status         = delta.status;         changed = true }

      if (delta.lastRecap !== undefined) {
        state.lastRecap = delta.lastRecap
        changed = true
      }

      if (delta.newTopic !== undefined) {
        state.topics = [...state.topics, delta.newTopic]
        changed = true
      }

      if (changed) sendTo(webContentsId, 'session:state', id, { ...state })
    }

    // Pattern-based injection — fires as soon as the interactive prompt is detected
    if (!entry.promptSeen) {
      const clean = data.replace(/\x1B\[[0-9;]*[mGKHF]/g, '')
      if (STARTUP_DIALOG.test(clean)) {
        if (!dialogOpen && /trust/i.test(clean)) {
          state.topics = ['Trust prompt: press ↓ then Enter for "Yes, I trust this folder"']
          sendTo(webContentsId, 'session:state', id, { ...state })
        }
        dialogOpen = true
        if (fallbackTimer) clearTimeout(fallbackTimer)
      } else if (dialogOpen) {
        if (READY_AFTER_DIALOG.test(clean)) {
          dialogOpen = false
          state.topics = ['Ready']
          sendTo(webContentsId, 'session:state', id, { ...state })
          injectPrompt()
        }
      } else if (
        clean.includes('❯') ||
        clean.includes('for agents') ||
        clean.includes('bypass permissions') ||
        /^[>❯]\s/m.test(clean)
      ) {
        if (fallbackTimer) clearTimeout(fallbackTimer)
        injectPrompt()
      }
    }
  })

  ptyProcess.onExit(({ exitCode }) => {
    if (fallbackTimer) clearTimeout(fallbackTimer)
    // Already removed → the user killed it and the renderer has dropped the tab.
    if (!sessions.has(id)) return
    sessions.delete(id)
    // Ended on its own: keep the tab and tell the user why.
    sendTo(webContentsId, 'session:exited', id, {
      exitCode,
      reason: exitReason(tail, exitCode),
      tail: tail.split('\n').map(l => l.trimEnd()).filter(Boolean).slice(-6).join('\n')
    })
  })

  return state
}

export function writeSession(id: string, data: string) {
  sessions.get(id)?.pty.write(data)
}

export function resizeSession(id: string, cols: number, rows: number) {
  sessions.get(id)?.pty.resize(cols, rows)
}

export function killSession(id: string) {
  const entry = sessions.get(id)
  if (!entry) return
  try { entry.pty.kill() } catch { /* already exited — race with onExit */ }
  sessions.delete(id)

  // Cascade: kill all child advisor sessions and notify the renderer to remove them
  const children = Array.from(sessions.entries()).filter(([, e]) => e.state.parentId === id)
  for (const [cid, childEntry] of children) {
    try { childEntry.pty.kill() } catch {}
    sessions.delete(cid)
    counselBuffers.delete(cid)
    sendTo(childEntry.webContentsId, 'session:killed', cid)
  }

  // Clean up counsel tracking so synthesis never fires for a dead parent
  counselPending.delete(id)
}

export function listSessions(webContentsId: number): SessionState[] {
  return Array.from(sessions.values())
    .filter(e => e.webContentsId === webContentsId)
    .map(e => e.state)
}

// ── Counsel multi-advisor support ────────────────────────────────────────────

interface AdvisorBuffer { label: string; text: string }
const counselBuffers  = new Map<string, AdvisorBuffer>()   // childId → buffer
const counselPending  = new Map<string, { total: number; done: number; childIds: string[] }>()

function createAdvisorSession(
  opts: CreateSessionOpts & { parentId: string; advisorLabel: string },
  wcId: number
): SessionState {
  const id = randomUUID()
  const workDir = expandHome(opts.workingDir ?? '~')

  const state: SessionState = {
    id,
    label:          opts.advisorLabel,
    preset:         'vanilla',
    workingDir:     workDir,
    contextPercent: 0, contextLabel: '0k/200k',
    lastRecap:      '', autoMode: false, status: 'running',
    createdAt:      Date.now(), topics: [],
    parentId:       opts.parentId
  }

  const shell    = process.env.SHELL ?? '/bin/zsh'
  const ptyProc  = pty.spawn(shell, ['-l', '-c', 'claude --dangerously-skip-permissions'], {
    name: 'xterm-256color', cols: opts.cols, rows: opts.rows, cwd: workDir,
    env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' } as Record<string, string>
  })

  const entry: SessionEntry = { state, pty: ptyProc, promptSeen: false, webContentsId: wcId }
  sessions.set(id, entry)
  counselBuffers.set(id, { label: opts.advisorLabel, text: '' })

  const prompt = opts.initialPrompt ?? ''
  let questionSent = false
  let questionReadyAt = 0   // epoch ms: when the question write will actually fire
  let exitSent = false

  const sendExit = () => {
    if (exitSent) return
    exitSent = true
    try { ptyProc.write('/exit\r') } catch { /* already gone */ }
  }

  let dialogOpen = false
  const injectQuestion = () => {
    if (questionSent || dialogOpen) return
    questionSent = true
    questionReadyAt = Date.now() + 400
    if (prompt) setTimeout(() => { try { ptyProc.write(prompt + '\r') } catch {} }, 400)
  }

  // Hard timeout — force exit after 4 minutes if claude never responds
  const exitTimeout = setTimeout(sendExit, 4 * 60 * 1000)
  // Fallback: inject question after 6s if prompt-detection patterns never fired
  const fallbackTimer = prompt ? setTimeout(injectQuestion, 6000) : null

  ptyProc.onData(data => {
    sendTo(wcId, 'session:output', id, data)
    const clean = data.replace(/\x1B\[[0-9;]*[mGKHF]/g, '').replace(/\r/g, '')
    const buf = counselBuffers.get(id)
    if (buf) buf.text += clean

    const hasPrompt =
      clean.includes('❯') ||
      clean.includes('for agents') ||
      clean.includes('bypass permissions') ||
      /^[>❯]\s/m.test(clean)

    if (!questionSent && STARTUP_DIALOG.test(clean)) {
      dialogOpen = true
      if (fallbackTimer) clearTimeout(fallbackTimer)
    } else if (!questionSent && dialogOpen) {
      if (READY_AFTER_DIALOG.test(clean)) { dialogOpen = false; injectQuestion() }
    } else if (!questionSent && hasPrompt) {
      if (fallbackTimer) clearTimeout(fallbackTimer)
      injectQuestion()
    } else if (questionSent && !exitSent && clean.includes('❯')) {
      // ❯ appeared after question was sent — but only act if at least 2s have passed
      // since the question write (prevents premature exit on same-chunk ❯)
      if (Date.now() >= questionReadyAt + 2000) {
        setTimeout(sendExit, 300)
      }
    }
  })

  ptyProc.onExit(() => {
    clearTimeout(exitTimeout)
    if (fallbackTimer) clearTimeout(fallbackTimer)
    sessions.delete(id)
    state.status = 'idle'
    sendTo(wcId, 'session:state', id, { ...state })
    // Do NOT send session:killed — advisor stays visible in sidebar

    const pending = counselPending.get(opts.parentId)
    if (pending) {
      pending.done++
      if (pending.done >= pending.total) {
        counselPending.delete(opts.parentId)
        injectSynthesis(opts.parentId, pending.childIds, wcId)
      }
    }
  })

  return state
}

function stripClaudeChrome(raw: string): string {
  return raw
    .split('\n')
    .filter(line => {
      const l = line.trim()
      if (!l) return false
      // Remove box-drawing characters (claude TUI borders)
      if (/^[╭╰│╮╯─]/.test(l)) return false
      // Remove context usage lines
      if (/^\d+(\.\d+)?k\/\d+(\.\d+)?k/.test(l)) return false
      // Remove claude prompt chars
      if (/^[❯>]\s*$/.test(l)) return false
      // Remove "for agents" header lines
      if (l.includes('for agents') || l.includes('Claude Code')) return false
      // Remove tip lines
      if (/^Tip:/i.test(l)) return false
      return true
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')  // collapse excessive blank lines
    .trim()
}

function injectSynthesis(parentId: string, childIds: string[], wcId: number) {
  const parentEntry = sessions.get(parentId)
  if (!parentEntry) return

  const sections = childIds
    .map(cid => counselBuffers.get(cid))
    .filter(Boolean)
    .map(buf => {
      const cleaned = stripClaudeChrome(buf!.text)
      return `**${buf!.label}:**\n${cleaned || '(no output)'}`
    })

  childIds.forEach(cid => counselBuffers.delete(cid))

  const synthesis =
    `The council has completed their analysis:\n\n` +
    sections.join('\n\n---\n\n') +
    `\n\nAs council chairman, synthesize these ${sections.length} perspectives into a single authoritative recommendation. State the decision clearly, note where advisors agree and where they diverge, call out the Skeptic's strongest objection and whether it changes your answer, then give your final verdict.`

  setTimeout(() => {
    try { parentEntry.pty.write(synthesis + '\r') } catch { /* parent may have exited */ }
  }, 800)
}

export function startCounselAdvisors(parentId: string, question: string, wcId: number) {
  const ADVISORS = [
    { label: 'Product Strategist', role: 'a senior product manager focused on user value, prioritization tradeoffs, and product-market fit' },
    { label: 'Engineering Lead',   role: 'a senior software engineer focused on technical feasibility, implementation complexity, and build vs. buy tradeoffs' },
    { label: 'Skeptic',           role: 'a devil\'s advocate focused on steelmanning the strongest objections — surface risks, failure modes, hidden assumptions, and what the plan gets wrong' },
    { label: 'User Advocate',     role: 'a UX researcher representing end users — focus on adoption barriers, behavior change required, and whether this solves the real underlying problem' },
    { label: 'Optimist',          role: 'a growth-oriented strategist who identifies the upside potential, compounding opportunities, and best-case outcomes if this succeeds' },
  ]

  const childIds: string[] = []
  // Advisors run in the chairman's directory so they can read the same vault/project files
  const advisorDir = sessions.get(parentId)?.state.workingDir ?? '~'

  for (const advisor of ADVISORS) {
    const prompt = `You are ${advisor.role} in an LLM council. Answer the following question from your specific lens only — be direct, concrete, and stop when done. Do not ask clarifying questions.\n\nQuestion: "${question}"\n\nYour analysis:`

    const child = createAdvisorSession({
      preset: 'vanilla', label: advisor.label,
      workingDir: advisorDir, initialPrompt: prompt,
      cols: 200, rows: 50,
      parentId, advisorLabel: advisor.label
    }, wcId)

    childIds.push(child.id)
    sendTo(wcId, 'counsel:child-added', child)
  }

  counselPending.set(parentId, { total: ADVISORS.length, done: 0, childIds })
}
