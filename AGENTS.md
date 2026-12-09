# AGENTS.md — durable context for coding agents

Peng Cheng's personal site (pccoding666.com). This file is the standing briefing any agent should
read before touching the repo. Per-task instructions come separately; this is what's always true.

## What this is
- **Next.js 14** (App Router) personal homepage, **statically exported** (`output: 'export'` in
  `next.config.mjs`) — the build emits static HTML/CSS/JS into `out/`.
- **Hosted on Vercel**, auto-deploys on push to `main`. There is no server at runtime.

## Commands
- `npm run dev` — local dev server at http://localhost:3000
- `npm run build` — production build + static export (must pass; this is the deploy gate)
- `npm run lint` — eslint

## Where things live
- `app/page.tsx` — the entire homepage. Content lives in **data arrays at the top** (e.g. `BUILDS`,
  `TRACK`) with the layout below; edit copy via the arrays, not the JSX.
- `app/globals.css` — **all** styles. Design tokens are CSS custom properties in `:root`
  (`--bg`, `--surface`, `--border`, `--text`, `--text-2`, `--text-3`, `--accent`, `--warm-em`,
  `--serif`, `--sans`, `--mono`, `--max-w`, `--px`).
- `app/layout.tsx` — fonts + metadata.

## Conventions (respect these)
- **Styling is plain CSS with semantic class names + the tokens above.** Tailwind is installed but
  the homepage does **not** use it — do not introduce Tailwind utility classes. Reuse existing
  tokens rather than hard-coding colors or adding new ones.
- **Fonts are self-hosted** via `@fontsource` (Newsreader serif, IBM Plex Mono, system sans). Do
  **not** add `next/font/google` or external Google Fonts — mainland-China visitors can't reach them.
- **Static export means no runtime server.** No server actions, no dynamic routes, `next/image` is
  unoptimized. Any interactivity must live in a **Client Component** (`"use client"`); keep
  `page.tsx` a Server Component and isolate interactivity into small client components.
- **Tone:** failures are shown as neutral facts (calm gray, never red/error styling). Don't rewrite
  existing copy unless the task explicitly asks.

## Safety
- Work only within the files a task names. Don't touch config, deploy, or unrelated sections.
- `npm run build` passing is the objective bar for "done."


## Issue 流程

1. **方案与复核**（`plan-proposed`）。方案写在 issue 正文。`issues: opened` 触发 `.github/workflows/issue-notify.yml` 通知 Grok Bot（secrets：`GROKBOT_ISSUE_WEBHOOK_URL`、`GROKBOT_ISSUE_WEBHOOK_AUTH`）。复核评论以 `<!-- grokbot:plan-review v1 verdict=… -->` 开头。指令见 `docs/agents/grok-bot-prompt.md`。
2. **开工**（`in-progress`）。维护者回复「开工」后，从最新 `origin/main` 开分支，跑 `npm run build`（及 `npm run lint` 如适用），向 `main` 开 PR（`Closes #<n>`）。
3. **审查**（`in-review`）。独立审查；有 CI 时等其通过。
4. **合并**（`ready-to-merge`）。维护者确认后 squash 合并。Vercel 从 `main` 自动部署；本仓库不配置 `deploy-notify`（部署不在 GitHub Actions 里完成）。助手只做脚手架和供维护者私审的草稿；**已发布正文必须由 Peng Cheng 本人撰写或全文改写**，未经他审阅/改写并明确同意，不得把 AI 生成正文当作最终站点内容合并。

阶段标签：`plan-proposed`、`in-progress`、`in-review`、`ready-to-merge`。
