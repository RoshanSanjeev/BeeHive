export type Theme = 'porsche' | 'dark' | 'light'

export type BuiltinPreset = 'research' | 'lint' | 'tasks' | 'diary' | 'counsel' | 'vanilla' | 'terminal' | 'weekly-summary' | 'prd'
export type AgentPreset = BuiltinPreset | string  // string = custom preset id

export interface CustomAgentConfig {
  id: string
  tag: string         // e.g. [ MY AGENT ]
  name: string
  desc: string
  initialPrompt: string
  defaultDir: string
}

export interface SessionState {
  id: string
  label: string
  preset: AgentPreset
  workingDir: string
  contextPercent: number
  contextLabel: string
  lastRecap: string
  autoMode: boolean
  status: 'idle' | 'running' | 'waiting' | 'offline'
  createdAt: number
  topics: string[]
  parentId?: string    // set on advisor child sessions
  childIds?: string[]  // set on parent counsel sessions
  exitInfo?: SessionExitInfo  // set when the process ended on its own this run
}

export interface SessionExitInfo {
  exitCode: number
  reason: 'trust' | 'not-found' | 'other'
  tail: string
}

export interface CreateSessionOpts {
  preset: AgentPreset
  label?: string
  workingDir?: string
  initialPrompt?: string   // populated for custom agents; built-ins resolve from PRESETS map
  model?: string           // e.g. 'claude-sonnet-4-6' — prepended as /model command
  effort?: string          // e.g. 'high' — prepended as /effort command
  cols: number
  rows: number
}

// IPC channel types
export interface IpcApi {
  window: {
    new: () => Promise<void>
  }
  counsel: {
    ask: (parentId: string, question: string) => Promise<void>
  }
  sessions: {
    create:  (opts: CreateSessionOpts) => Promise<SessionState>
    kill:    (id: string) => Promise<void>
    list:    () => Promise<SessionState[]>
    resize:  (id: string, cols: number, rows: number) => Promise<void>
    write:   (id: string, data: string) => void
  }
  dialog: {
    openDir: () => Promise<string | null>
  }
  shell: {
    openExternal: (url: string) => Promise<void>
  }
  on:  (channel: string, cb: (...args: unknown[]) => void) => void
  off: (channel: string, cb: (...args: unknown[]) => void) => void
}

declare global {
  interface Window {
    beehive: IpcApi
  }
}
