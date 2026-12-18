import type { AgentPreset } from '../src/types'
import {
  DEFAULT_VAULT_DIR, RESEARCH_PROMPT, LINT_PROMPT, WEEKLY_PROMPT,
  SPEC_PROMPT, JOURNAL_PROMPT, COUNSEL_PROMPT
} from '../src/agentPrompts'

export interface PresetConfig {
  id: AgentPreset
  name: string
  initialPrompt: string
  defaultDir: string
}

// Preset ids are stable storage keys (agent order, overrides) — rename via `name`, not `id`.
export const PRESETS: Record<string, PresetConfig> = {
  diary:            { id: 'diary',          name: 'Journal',       defaultDir: DEFAULT_VAULT_DIR, initialPrompt: JOURNAL_PROMPT },
  research:         { id: 'research',       name: 'Deep Research', defaultDir: DEFAULT_VAULT_DIR, initialPrompt: RESEARCH_PROMPT },
  lint:             { id: 'lint',           name: 'Vault Doctor',  defaultDir: DEFAULT_VAULT_DIR, initialPrompt: LINT_PROMPT },
  'weekly-summary': { id: 'weekly-summary', name: 'Weekly Review', defaultDir: DEFAULT_VAULT_DIR, initialPrompt: WEEKLY_PROMPT },
  counsel:          { id: 'counsel',        name: 'Counsel',       defaultDir: '~',               initialPrompt: COUNSEL_PROMPT },
  prd:              { id: 'prd',            name: 'Project Spec',  defaultDir: DEFAULT_VAULT_DIR, initialPrompt: SPEC_PROMPT },
  vanilla:          { id: 'vanilla',        name: 'Vanilla',       defaultDir: '~',               initialPrompt: '' },
  terminal:         { id: 'terminal',       name: 'Terminal',      defaultDir: '~',               initialPrompt: '' }
}
