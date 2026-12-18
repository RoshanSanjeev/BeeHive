# BeeHive 🐝

A native macOS app for running many Claude Code sessions side by side — with a sidebar that shows what each one is doing, how full its context is, and what it has covered.

Built with Electron · React · TypeScript · xterm.js · node-pty · Zustand.

## Features

- **Sessions sidebar** — live status, context-usage bar, last recap and topic timeline for every session
- **Layouts** — single, ½ split, thirds or quad panes; drag sessions between panes
- **Agent presets** — one click launches Claude Code with a specialized starting prompt in the right directory
- **Counsel** — 5 advisors (Product Strategist, Engineer, Skeptic, User Advocate, Optimist) answer in parallel; a chairman session synthesizes one recommendation
- **Custom agents** — create, edit, clone and reorder agents from the New Session modal
- **Multi-window** (⌘⇧N) and three colorways (Porsche chalk + carmine, Dark, Light)

## Built-in agents

| Agent | What it does |
|---|---|
| Vanilla | Plain Claude Code, no starting prompt |
| Terminal | Plain zsh shell, no Claude |
| Deep Research | Checks the vault first, researches the gaps on the web with cross-checked sources and confidence levels, then files the answer back into the vault |
| Vault Doctor | Karpathy-style wiki health check: stale claims, contradictions, missing pages, broken links, orphans → dated report + fix list |
| Weekly Review | GTD weekly review (get clear / current / creative) from vault notes, Claude Code transcripts, git and GitHub |
| Project Spec | One-page Shape Up–style spec: appetite, problem, solution sketch, no-gos, rabbit holes, first steps |
| Journal | Turns recent Claude Code transcripts into a day-by-day work journal |
| Counsel | Multi-advisor council with chairman synthesis |

All prompts live in [`src/agentPrompts.ts`](src/agentPrompts.ts). They only assume a stock Claude Code install (files, web search/fetch, `gh`) and use any MCP servers you've connected as optional extras. Vault agents defer to the `CLAUDE.md` at your vault root for folder rules and conventions.

## Requirements

- macOS on Apple Silicon
- Node.js 20+ and pnpm 10 (`npm i -g pnpm@10`)
- [Claude Code](https://claude.ai/code) on your `PATH`
- Optional: an Obsidian vault with a `CLAUDE.md`, and the GitHub CLI (`gh`) for Weekly Review

## Setup

```bash
pnpm install          # also rebuilds node-pty for Electron
pnpm dev              # hot-reload dev mode
pnpm dist             # package → dist/mac-arm64/BeeHive.app
```

Install the packaged app:

```bash
ditto dist/mac-arm64/BeeHive.app /Applications/BeeHive.app
codesign --force --deep -s - /Applications/BeeHive.app   # ad-hoc sign so macOS will open it
```

Then point the vault agents at your vault: change `DEFAULT_VAULT_DIR` in `src/agentPrompts.ts`, or set **Settings → Default Directory** in the app.

## Scripts

| Command | |
|---|---|
| `pnpm dev` | Run in development |
| `pnpm build` | Build main, preload and renderer |
| `pnpm dist` | Build and package the `.app` |
| `pnpm test` | Run the Vitest suite |

## How it works

The Electron main process spawns each session as a real PTY (`node-pty`) running `claude` through your login shell, streams raw output to an xterm.js terminal, and runs a lightweight parser over the stream to extract context %, recaps and topics for the sidebar. Counsel spawns one PTY per advisor, buffers their answers, and injects the combined report into the chairman session when all have finished.
