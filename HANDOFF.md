# Capri CoPilot — handoff (updated 2026-12-06, after the Capri Academy sign-in sprint)

Three sprints are on this branch: the overnight pivot from the interview copilot to **Capri CoPilot** (phases 1–6), the
**Level-2 polish & E2E verification sprint**, and the **Capri Academy sign-in sprint**: Telegram push-approval login,
prompt templates delivered only in an Ed25519-signed session envelope, library sync from the Capri Academy bot, and a
zero-proxy architecture (the server signs in and lists the library; answers go straight to the provider).

## 1. Result in one look

Final gate on the last commit, all exit code 0:

| Check | Result |
|---|---|
| `npm run typecheck` | 0 errors |
| `npm run lint` | 0 errors, 0 warnings |
| `npm test` | 959 passed, 9 skipped (45 files) |
| `npm run test:e2e` | 16 passed (7 spec files, the real app in headless Electron) |
| `npm run build` | production bundle built: no prompt text, no QA override, only the public key and the server URL |

- The 9 skipped unit tests are Windows-only audio and preflight tests and one test that needs a downloaded
  whisper-server. They skip on Linux by design.
- Flakiness check: the drill, teleprompter, defense-flow and workspace specs ran 3 times in a row: 18 of 18 passed.
- The two feature commits (drill, teleprompter) were also checked on their own, each in a separate worktree:
  typecheck, lint, unit tests and the E2E suite pass at each of them.
- Branch `feat/capri-copilot-student-pivot`: 24 commits on top of `2fdd559` (the original `main`),
  129 files changed, +12,505 / −1,830 lines. **Local only, not pushed** — see section 8.

## 2. Capri Academy sprint: Telegram sign-in, signed prompts, zero proxy

### What the student sees

- **Login screen** (uk / ru / en / zh) instead of the dashboard until a valid sign-in. «Увійти через Telegram» opens
  `https://t.me/<bot>?start=copilot_<token>`; or the student types @username / phone / Telegram ID and presses
  «Надіслати запит у Telegram» (a push to that account). Waiting state: «Підтвердіть вхід у Telegram-боті...», a 4-digit
  check code that the bot card repeats, a countdown, «Open Telegram» and «Cancel». Denied, non-Pro (500 ⭐️ / 30 days
  upsell), expired and forged answers each get their own message. A confidentiality notice is on this screen and in
  Settings.
- **Settings → Account**: @username and ID, «Pro активна до YYYY-MM-DD» (en: «Pro active until …»), the date the signed
  confirmation is valid to, **Refresh Subscription** and **Log Out** (with a confirmation; it also deletes the synced
  library). The side bar shows the account and the Pro date and opens this tab.
- **Study context → Sync from Capri Academy**: pulls the student's lectures, skills, cheat sheets and tests from the bot
  into SQLite; **Add** copies one file into the open workspace as a material (Update for a newer copy).
- A session that is already running is never covered by the login screen; only new answers stop.

### How it works (desktop)

- `src/main/license/`: `academy.ts` (webhook client through NetGuard, strict response checks, 256 KB / 24 MB caps,
  localized errors), `verifier.ts` (Ed25519 over canonical JSON, **only the SPKI public key** `kid d7871509f3547c1b`),
  `store.ts` (`license.bin` via safeStorage; memory only without system encryption; a plain file only in the QA build),
  `manager.ts` (login, polling every 2 s up to the 5-minute expiry, background renewal 3 days before the 7-day envelope
  ends, revocation, logout).
- `src/main/context/templates.ts` + `prompt.ts`: every prompt text (rules, formats, teleprompter, follow-ups, screen
  tasks, the drill) now comes from `prompt_templates` of the verified envelope; `fill()` fills `{{slots}}` in one pass.
  The old hardcoded texts are gone (a test fails if one returns to `src/`). With the server's templates the prompts are
  identical to the previous version: all existing prompt tests pass unchanged.
- Gating: `SessionManager` and `DrillRunner` get `templates()`; null → `license_required`. Session start, resume,
  typed questions, the tray item and the global shortcut open the login screen instead.
- DB migration 5: `academy_items` (per account, replaced on every sync, cleared at logout).
- QA build only: `CAPRI_ACADEMY_URL` and `CAPRI_ACADEMY_KEY` point the app at the E2E mock server. The release bundle
  does not contain this code (the bundler drops it).

### n8n backend («My workflow 2», `vOCL8b55mxcO1jUN`)

- Live and verified: `Copilot Webhook` (POST `/webhook/capri-copilot`, respond node, `Cache-Control: no-store`) →
  `Copilot Parse` → table reads → `Copilot Brain` → `Clean Old Logins` → saves → `Copilot Respond`. Actions
  `public_key`, `login_start`, `login_poll`, `session_refresh`, `library_list`, `logout`. Bot side through
  `Is Copilot?`: `/start copilot_<token>`, the `copilot_ok:` / `copilot_no:` buttons, `/copilot` help with phone sharing.
  Tables `capri_copilot_logins` and `capri_profiles`. Library: Qdrant scroll filtered by `metadata.user_id` (string).
- Envelope `{v, kid, session_id, chat_id, username, tier:"pro", paid_until, issued_at, valid_until (+7 d),
  prompt_templates, signature}`. Key: SHA-256("capri-copilot-ed25519:" + bot token) in the Code node; only the public
  key leaves n8n. Session secret stored as a hash; login tokens are 128-bit; push limit 3 per 10 minutes per account.
- File uploads: a single .docx / .pdf / .md / .txt / code file (60 extensions) or a .zip is converted to Markdown
  (`Split Binary Files`, pure-JS inflate, DOCX incl. formulas, PDF text with ToUnicode maps).
- Smoke test on the live webhook (localhost): bad bodies 400/401/413, `login_start` returns the deep link of
  `@Capri_Academy_AI_bot`, polling answers `pending`, the public key matches the embedded one.
- Work split decided by the user with another session ("Engineering agent setup on Linux"): that session owns the
  LaTeX → Unicode cleaner and the progress / «Thinking» nodes, including the File Manager Brain overwrite. It also
  applied this sprint's text changes there and in «Reply Static» and the Secretary prompt (the `/copilot` command and
  the single-file upload hints); outbox «completed», Telegram webhook without errors.

### Security review (ecc-security-review)

- Secrets: no bot token or private key in the app or the repo; the session secret never reaches the renderer and is
  scrubbed by `redact()`; `license.bin` is encrypted by the OS.
- Signature first: shape check → Ed25519 check over everything but the signature → templates checked key by key with
  size caps. A changed paid-until date, chat id or prompt text fails (unit and E2E tests).
- IPC: identifier length and invisible characters, workspace ids and library ids validated in main; the renderer cannot
  name a URL to open (the deep link is rebuilt from a checked bot name and token).
- Server answers are untrusted: size caps, strict fields, control / bidi characters removed from file names; library
  text enters prompts only as fenced material.
- Network: every call through NetGuard (offline mode blocks it); HTTPS URL fixed in the release build.
- Known limits: the 7-day envelope is checked against the computer clock; on Linux without a keyring safeStorage
  uses Chromium's basic backend.

## 3. Level-2 sprint: what is new

### End-to-end tests (`tests/e2e`, `npm run test:e2e`)

The command builds the QA bundle and drives the built app (main process, preload and React UI) with Playwright's
Electron support, with no window on the screen (Ozone headless on Linux). Answers stream from **MockModel**, a local
OpenAI-compatible server, so the tests need no key and no network, and they check every request the app sends
(question, defense mode, answer language, spoken format). Each test gets a temporary data folder; a build without the
QA banner is refused, so real app data is never touched. Native file dialogs are stubbed.

| Spec | What it covers |
|---|---|
| `study-context` | attach code and a DOCX, edit the assignment, both survive a restart, remove a file |
| `defense-flow` | modes by keys `1`/`2`/`3` and clicks, the 3 answer languages, a typed question answered in the chosen mode and language, follow-up pills, Q&A log order, Copy recap, Export .md, the overlay |
| `workspaces` | two workspaces with their own files, assignment, mode and language; what the model receives after each switch; rename, restart, delete (also of the open workspace) |
| `drill` | the drill from the workspace, folded answers, copy as Markdown, the stale banner, restart, cancel, a reply in the wrong format, other workspaces, refused during a session |
| `teleprompter` | spoken answers in large type in the Live view and the overlay, a spoken follow-up, the choice kept after a restart |
| `layout` | every page and Settings tab at the minimum (880×600) and default window size with no covered or unreachable control, the teleprompter views, the drill page with all answers open, onboarding, and a CDP check that Latin text is not drawn by a CJK font |

### Bugs found and fixed

- One-column (narrow) window: the question field slid under the answer card and could not be clicked.
- The key hint (`1`/`2`/`3`) on the active mode button was dark on amber and could not be read.
- The Q&A log showed raw `**Markdown**`; it now renders bold and code like the answer card (React elements only).
- "…on the left" hints were wrong in the one-column layout; reworded in all four languages.
- Font stack: CJK fonts came before the system UI font, so on macOS and Linux they drew Latin text with full-width
  quotes and code with letters that were not fixed-width.
- The Live question header showed raw kinds (`coding_task`, `follow_up`); now a translated note.
- The Q&A log numbered the newest question «1.» while the recap gives «1.» to the first one; now `<ol reversed>`.
- Last interview words in code and tests: "candidate" → pending question, CV fixtures → lab report, "Resume" →
  "Continue".
- The workspace tests had raw invisible characters (zero-width, bidi override) inside string literals; now `\u` escapes.

### Feature 1 — Subject workspaces («Профілі предметів»)

One workspace per subject or assignment («ООП Лаба 4», «Вишмат Модуль», «БД Курсач»). Each keeps its own files,
assignment, notes, defense mode and answer language; switching brings all of them back.

- Storage: migration 3 adds `defense_mode` and `answer_lang` to `profiles`. `upsertProfile` uses
  `ON CONFLICT DO UPDATE` (`INSERT OR REPLACE` would have wiped the new columns on every edit).
- `src/main/workspaces.ts`: name rules (one line of printable text, no control or bidi characters, at most 80
  characters, unique ignoring case) and `defenseSync()`, which decides whether the settings follow the workspace
  (switch, start) or the workspace follows the settings (mode or language changed by buttons, keys or hotkeys).
- IPC `km:profiles:create / rename / activate / update / remove`, all validated in main. Switching or deleting the open
  workspace is refused during a session. The renderer can no longer set `activeProfileId` through settings.
- UI: a «Subject workspaces» card on the Study context page (open, create, rename inline, delete with a confirmation),
  a switcher in the Live defense bar and on Home. The recap says «Subject».

### Feature 2 — Pre-defense drill («🎯 Прогнати по питаннях викладача»)

A «Pre-defense drill» page (navigation, and a button on Study context). One click writes the 5–7 questions the
professor is most likely to ask about the open workspace, from basic to deeper to tricky. Each question has a short
answer to say out loud, folded until the student opens it, and the `file:line` it comes from.

- `buildDrillPrompt()` sends the same system prompt as the answers (`systemPart()` is shared), so a drill made just
  before the defense warms the provider cache. The focus follows the defense mode (lab: code, complexity, edge cases;
  homework: method and steps; module: definitions and trap questions). Texts are in the answer language.
- `src/shared/drill.ts` treats the reply as untrusted: it finds the JSON array inside prose or a code fence, repairs
  trailing commas, keeps known fields only, validates the level, strips control and bidi characters and caps every
  length. Fewer than 3 usable questions gives a clear error, never a half-empty drill.
- `src/main/drill.ts` (`DrillRunner`): one run at a time, a timer and Cancel; refused during a session and for an
  empty workspace; a starting session cancels it. Same budget gate, cloud consent, fallback model and context-overflow
  retry as the answers. Logs hold sizes only, never text.
- Storage: migration 4 adds the `drills` table, one drill per workspace. A hash of files, assignment, notes, mode and
  language marks a saved drill as stale (a banner asks to run it again; nothing is regenerated without a click).
- Expand all / Collapse all, Copy as Markdown.

### Feature 3 — Spoken teleprompter («🗣 Жива мова / Суфлер»)

A toggle in the answer panel and in the overlay footer. When it is on:

- Answers are written as natural speech to read aloud: short paragraphs, spoken transitions in the answer language
  («По-перше», «Далі», «Тобто», «Наприклад», «Отже» / «Во-первых», «Дальше», «То есть»… / "First", "Then", "In other
  words"…), the 2–4 key terms in **bold**, `file:line` said the way people say it, no bullet lists, headings or tables.
  Each mode keeps its shape; quick follow-ups are spoken too.
- Large high-contrast type: the short answer at 25 px, the longer answers at 19 px with a 64-character line, key terms
  marked like a highlighter — in the Live view, the overlay (points become paragraphs) and the drill answers.
- Only the format part of the user message changes; the system prompt stays the same, so the provider cache still
  works. The preset of such answers ends in `/spoken`. The setting is off by default and kept across restarts.
- The «simpler» follow-up pill changed from 🗣 to 🌱, so 🗣 means only the teleprompter.

### Security review (Level-2 code)

Checked with the `ecc-security-review` checklist: storage, IPC, rendering, prompts.

- SQL: every value is a bound parameter; the only template strings are fixed internal table names.
- IPC: the new drill channels take no arguments; workspace channels validate ids, names and enum values in main.
- Rendering: drill and teleprompter text goes through `renderer/lib/md.tsx` (React elements only). No HTML sink exists
  in the renderer (a test fails on any). CSS class names come only from the validated level enum.
- Model output is untrusted (see the drill parser); material text stays inside fenced tags in the prompt.
- Logs: drill events carry sizes and error codes, never questions, answers or materials.
- Scan of the branch: no keys or tokens in `src/` or the built bundle, no `console.log`, no tracked `.env` files, no
  invisible or bidi characters in the changed files.

## 4. Commits (oldest first)

| Commit | What it does |
|---|---|
| `5f20107` | docs: `CLAUDE.md` with commands, architecture, domain and security rules |
| `06afb25` | chore: rebrand to Capri CoPilot (name, app id, installer names, data folder, UI texts) |
| `26e0f92` | feat: courses with a multi-file Study & Lab Context engine |
| `682c7e6` | feat(providers): Anthropic prompt caching of the stable system prompt |
| `99ee6b6` | feat: 3 defense modes, answer language, quick follow-ups, images, Q&A log and recap |
| `4e8ce88` | chore(lint): ESLint (typescript-eslint + react-hooks) and fixes for its findings |
| `2e77655` | security: validate every IPC argument, refuse linked (symlinked) files |
| `e6d8c8e` | test: mode, answer language and assignment survive a restart |
| `639f005` | chore: replace the last interview-era phrases (detector, test fixtures, release notes) |
| `80f868c` | docs: README in English, Ukrainian, Russian and Chinese |
| `d2eff6c` | chore: remove the last interview vocabulary from code and tests (Level-2 starts here) |
| `f0a90b6` | fix(ui): layout and text bugs found by the end-to-end run |
| `b6a9865` | test(e2e): Playwright end-to-end tests of the real app in headless Electron, CI job |
| `1509e13` | feat: saved subject workspaces (Профілі предметів) |
| `1fae62f` | style(i18n): format the dictionary with Prettier |
| `70c0811` | test(workspaces): write the invisible test characters as `\u` escapes |
| `3b26daf` | style: format the subject workspace files with Prettier |
| `b298422` | feat: pre-defense drill (Прогін перед захистом) |
| `196e67e` | feat: spoken teleprompter (Жива мова / Суфлер) |
| `dd7a8a8` | fix(ui): readable question kinds and a Q&A log numbered like the recap |
| `cfe336f` | docs: READMEs (4 languages), `CLAUDE.md`, CI note and this handoff |
| `dfd6814` | feat: Telegram sign-in, prompt templates only in the signed envelope, Capri Academy library sync |
| last | docs: the Capri Academy sign-in in the READMEs, `CLAUDE.md` and this handoff |

The hashes change if you rewrite the authors (section 8); the order and messages stay.

## 5. Architecture in short

- `src/main/context/`: the Study & Lab Context engine. `study.ts` (code vs document, 42 code extensions, folders
  without following links: max 300 files, 60 MB, 12 levels; refuses `.env` and key files; replaces key-like strings
  in code with `[secret]`), `budget.ts` (whole files when they fit, otherwise mode-weighted BM25 excerpts; 16,000
  tokens by default; one retry with a smaller budget on a context-overflow error), `prompt.ts` (one stable,
  cacheable system prompt per workspace; the question and excerpts in the user message; `fence()` against prompt
  injection; answer, follow-up, image and drill prompts; the spoken format).
- `src/main/workspaces.ts`, `src/main/drill.ts`, `src/shared/drill.ts`: the new Level-2 modules (section 3).
- `src/shared/modes.ts`: 🔬 Lab defense, 📝 Homework / coursework, 🎓 Module / exam; keys `1`/`2`/`3`, global
  `Ctrl+Alt+1/2/3`. Answer language Українська (default) / Русский / English, independent of the speech language.
- Quick follow-ups under every answer: ⚡ Коротше (1–2 речення), 🌱 Простішими словами, 🔍 Поясни код детально,
  💡 Наведи приклад.
- Images: Ctrl+V, 📋 clipboard button (for the overlay, which never takes focus), 📎 attach, screen region; PNG/JPEG
  only, max 20 MB; vision model or local OCR.
- Q&A log and recap: Copy recap (Markdown), Export .md (`src/shared/recap.ts`).
- Full map and rules: `CLAUDE.md`.

## 6. Decisions I made on my own

- Kept the stack (Electron 45, React 19, TypeScript, electron-vite, Vitest) — a pivot, not a rewrite.
- Answer language defaults to Ukrainian and is separate from the UI language and the speech language.
- A fresh data folder instead of migrating old interview profiles and documents.
- The overlay never takes focus (so it never steals the call window); it gets a 📋 button and global shortcuts.
- E2E runs the real built app against a mock model instead of a browser page: it tests IPC, storage and the
  prompts the app really sends, with no key and no network.
- Drill answers are folded by default: the student answers first, then checks. One saved drill per workspace; when it
  is stale the app says so but never regenerates it by itself (no surprise spending).
- The drill is refused during a live session, so it never competes with the answers for the model or the budget.
- The teleprompter is one global setting, not per workspace: it is about how the student reads, not about a subject.
- I did not reformat 36 older files that an older Prettier formatted differently (Prettier is not a CI gate); new
  files are Prettier-clean.

## 7. How to run it

In the repository folder, on the branch:

```bash
git switch feat/capri-copilot-student-pivot
```

Full install (downloads the Electron binary, about 100 MB) and run the app:

```bash
npm ci
```

```bash
npm run dev
```

All checks (the E2E suite needs the full install above):

```bash
npm run typecheck && npm run lint && npm test && npm run test:e2e && npm run build
```

`npm run test:e2e` leaves a QA bundle in `out/`, so run `npm run build` after it (as above) before you package. On
Ubuntu 24.04 or newer, Chromium's sandbox first needs this (the CI `e2e` job does the same):

```bash
sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
```

Checks without the Electron binary (no E2E): `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci`, then
`npm run typecheck && npm run lint && npm test && npm run build`.

Installers: `npm run dist` on Windows, `npm run dist:mac` on an Apple Silicon Mac.

## 8. Push the branch to your own GitHub repository

**Step 1 — your name on the commits.** All 21 commits use a placeholder author (`kolya <kolya@localhost>`, set in this
repository's local config). Set your own name and email, then rewrite the authors of this unpushed branch:

```bash
git config user.name "Your Name"
```

```bash
git config user.email "you@example.com"
```

```bash
git rebase --exec "git commit --amend --no-edit --reset-author" 2fdd559
```

Check the result (every line should show your name):

```bash
git log --format='%h %an <%ae> %s' 2fdd559..HEAD
```

**Step 2 — push.** If `origin` (`https://github.com/Magerko/copilot.git`) is your repository:

```bash
git push -u origin feat/capri-copilot-student-pivot
```

If you want another repository of yours instead, create it on GitHub first (empty: no README, no license), then:

```bash
git remote add mine https://github.com/<your-username>/<your-repo>.git
```

```bash
git push -u mine main feat/capri-copilot-student-pivot
```

(`main` goes too, so a pull request has a base branch.) The first push asks you to sign in to GitHub; with the
GitHub CLI you can sign in first with `gh auth login`.

**Step 3 (optional) — open a pull request** with the GitHub CLI (use `Magerko/copilot` for `origin`):

```bash
gh pr create --repo <your-username>/<your-repo> --base main --head feat/capri-copilot-student-pivot --fill
```

After the push, the CI workflow runs typecheck, lint, unit tests and the build on Ubuntu, Windows and macOS, and the
`e2e` job on Ubuntu.

## 9. Environment variables (names only)

| Variable | When | Notes |
|---|---|---|
| `ELECTRON_SKIP_BINARY_DOWNLOAD` | install, optional | Skips the Electron binary; enough for unit tests and the build, not for E2E. |
| `ELECTRON_RENDERER_URL` | `npm run dev` only | Set automatically by electron-vite; released builds remove it. |
| `NODE_USE_ENV_PROXY`, `HTTPS_PROXY`, `HTTP_PROXY` | optional | Only behind a proxy. The app always adds loopback to `NO_PROXY` / `no_proxy`. |
| `NODE_TLS_REJECT_UNAUTHORIZED` | never set it | Released builds remove it, so keys are never sent over unchecked TLS. |
| `GH_TOKEN` | CI release workflow | GitHub Actions secret for publishing releases. |
| `CAPRI_ACADEMY_URL`, `CAPRI_ACADEMY_KEY` | E2E only | Read only by the QA build: the mock Capri Academy and its test public key. |

There are **no API-key environment variables**. Keys are entered in **Settings → Providers** and stored encrypted
with Electron `safeStorage` (DPAPI on Windows, Keychain on macOS). The E2E suite uses a local mock model and no key.

## 10. Quality numbers

- Unit tests: 959 passed (931 after Level-2, 876 after the first sprint). New suite `license.test.ts` (28 tests:
  verifier incl. an envelope signed by the n8n node code, templates, store, client, manager, library table). Level-2
  suites: `workspaces.test.ts` (14), `drill.test.ts` (30), `teleprompter.test.ts` (11).
- E2E: 16 tests in 7 spec files, about 70 seconds on this machine after the QA build. `login.spec.ts`: Telegram button
  login, restart, Account tab, refresh, log out; declined and non-Pro; forged envelope; library sync with a lecture in
  the answer context and nothing but sign-in and library calls on the Capri Academy side.
- Coverage was measured once in the first sprint (70% of lines in `src/main` + `src/shared`; `prompt.ts` 98%,
  `budget.ts` 98%, `study.ts` 96%, `manager.ts` 96%); it was not measured again.

## 11. Not verified yet / follow-ups

0. **Capri Academy sprint, before a release:**
   - **The public webhook is blocked by Cloudflare.** `https://n8n.ontimedent.com.ua/webhook/capri-copilot` answers
     403 «Sorry, you have been blocked» to requests from outside Telegram (tested with curl from this machine); the app
     shows «The Capri Academy server refused the connection (HTTP 403)». Add a Cloudflare WAF exception for this path.
   - No sign-in with the real bot yet: approve one push and one deep-link login in Telegram, then sync the library.
   - The n8n part is complete (live version `cc78fa9f`, 161 nodes; backups `workflow-before.json` /
     `workflow-after.json` in `/home/kolya/n8n-agent/backups/copilot-cloud-20261206-165034/`). The other session
     applied the `/copilot` command and the upload hints in File Manager Brain, «Reply Static» and the «Secretary Agent
     (Cloud)» prompt; I checked them by export. `n8n_validate_workflow` (0 errors) ran in that session, because my n8n
     connector did not reconnect after the machine restarted.
   - `capri_copilot_logins` rows of finished logins are deleted after 24 hours; session rows stay until logout.

1. **No real defense yet.** The app ran end to end only in headless Electron on Linux, with a mock model. Still to do
   by hand: one rehearsal on Windows with real audio, whisper and a real provider (`npm ci && npm run dev`).
2. **No real model calls.** The drill's JSON format was tested with the mock model only. The parser is tolerant
   (prose around the array, code fences, trailing commas), but a small local model may still answer in the wrong
   format; the student then sees «The model answered in the wrong format — run the drill again or choose another
   model.» Try it once with Claude, GPT, Gemini and an Ollama model.
3. The CI `e2e` job has not run on GitHub yet (it needs a push). It includes the AppArmor step from section 7.
4. Installers were not built here (`dist` needs Windows, `dist:mac` needs a Mac).
5. The git author is a placeholder — see section 8.
6. Dev toolchain advisories: `npm audit` reports 13 (1 critical, 1 high, 11 moderate), all through electron-builder's
   dependencies. They affect the build machine, not the shipped app; fixing them needs a major electron-builder update
   and a fresh installer test on Windows and macOS.
7. `docs/screenshots/` still shows the old interview UI. The E2E layout tour saves fresh screenshots of every page in
   `test-results/` that could replace them.
8. Ukrainian and Chinese UI strings (including the new drill and teleprompter texts) have not been proofread by native
   speakers.
9. Two harmless warnings in the test output were there before both sprints: Node's "SQLite is experimental" and
   Vite's note about `configLoader: 'native'` for `vitest.config.ts`.
