# Capri CoPilot

**English** · [Українська](README.uk.md) · [Русский](README.ru.md) · [简体中文](README.zh.md)

<p>
  <a href="https://github.com/Loks228/capri-copilot/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/Loks228/capri-copilot?style=for-the-badge&amp;label=Stars&amp;labelColor=1f2430&amp;logo=github&amp;color=f5b301"></a>
  <a href="https://github.com/Loks228/capri-copilot/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Loks228/capri-copilot/total?style=for-the-badge&amp;label=Downloads&amp;labelColor=1f2430&amp;color=2ea44f"></a>
  <a href="https://github.com/Loks228/capri-copilot/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Loks228/capri-copilot?style=for-the-badge&amp;label=Release&amp;labelColor=1f2430&amp;color=3b82f6"></a>
  <a href="https://github.com/Loks228/capri-copilot/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Loks228/capri-copilot/ci.yml?branch=main&amp;style=for-the-badge&amp;label=CI&amp;labelColor=1f2430&amp;logo=githubactions&amp;logoColor=white"></a>
  <br>
  <a href="https://github.com/Loks228/capri-copilot/forks"><img alt="Forks" src="https://img.shields.io/github/forks/Loks228/capri-copilot?style=for-the-badge&amp;label=Forks&amp;labelColor=1f2430&amp;color=8b5cf6"></a>
  <a href="https://github.com/Loks228/capri-copilot/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/Loks228/capri-copilot/main?style=for-the-badge&amp;label=Last%20commit&amp;labelColor=1f2430&amp;color=0ea5e9"></a>
  <a href="https://github.com/Loks228/capri-copilot/releases/latest"><img alt="Platform" src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-64748b?style=for-the-badge&amp;label=Platform&amp;labelColor=1f2430&amp;color=64748b"></a>
  <a href="https://github.com/Loks228/capri-copilot/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/Loks228/capri-copilot?style=for-the-badge&amp;label=License&amp;labelColor=1f2430&amp;color=64748b"></a>
</p>

A local-first AI study and oral-defense copilot for university and college students. It listens while you defend a
lab work, a homework or coursework, or answer an oral module exam. It transcribes speech on your computer, notices
the professor's question and shows a short answer you can say in your own words, grounded in **your own materials**:
code, lab report, lecture notes and the assignment text. Windows; macOS on Apple Silicon is experimental (see below).

> **Origin.** Capri CoPilot is a fork of [**Magerko/copilot**](https://github.com/Magerko/copilot) (MIT), an open-source
> local AI interview copilot by [Magerko](https://github.com/Magerko) and its contributors. The audio capture, local
> speech recognition, overlay, providers and much of the app shell come from that project. We turned it into a study and
> oral-defense assistant and added Capri Academy integration. Thank you, Magerko! See [Credits](#credits).

**⬇️ Download for Windows:** [latest release](https://github.com/Loks228/capri-copilot/releases/latest) → `Capri-CoPilot-Setup-<version>.exe`.

> **Use it honestly.** Capri CoPilot is made for preparing, rehearsing and understanding your own work. Before you use
> it during a real assessment, check your university's academic-integrity rules: many courses do not allow live help.
> The app does not bypass proctoring and does not promise to be invisible.

## Features
- **Three defense modes**, switched with one click or a key:
  - 🔬 **Lab defense**: answers strictly from your code and lab report: how a function or algorithm works, why it is
    written this way, time and space complexity, edge cases (empty or invalid input). Cites `file:line`.
  - 📝 **Homework / coursework**: step-by-step reasoning you can say out loud; formulas in plain text.
  - 🎓 **Module / exam**: a **bold 1–2 sentence definition**, then 3 bullet takeaways, then 1 short example.
- **Answer language**: Українська (default), Русский or English. It is independent of the speech recognition
  language: the professor can speak Ukrainian and you can get the answer in English, and the other way round.
- **Quick follow-ups**: one click re-asks the last answer with the same context:
  ⚡ Shorter (1–2 sentences) · 🌱 In simpler words · 🔍 Explain the code in detail · 💡 Give an example.
- **Subject workspaces**: one for each subject or assignment (for example *OOP Lab 4*, *Calculus Module*, *Databases
  Coursework*). Each keeps its own files, assignment, notes, defense mode and answer language, and switching brings all
  of them back. Switch on the Study context page, on Home or in the Live view.
- **Study & Lab Context** for each workspace: many files at once (code and documents), whole folders, drag and drop,
  remove one file or clear the whole context, and a **Task / Lab assignment / Module questions** box that is saved with
  the workspace. A gauge shows the file count and the estimated tokens against your context budget.
- **🎯 Pre-defense drill**: before the defense, the app writes the 5–7 questions your professor is most likely to ask
  about your files and assignment, from basic to tricky. Each has a short answer you can say out loud (folded until you
  open it) and the place in your materials it comes from. Copy the drill as Markdown; it is saved with the workspace
  and tells you when the files, assignment, mode or language have changed since.
- **🗣 Live speech / Teleprompter**: one toggle in the Live view or the overlay, and answers are written as natural
  speech to read aloud: short paragraphs, spoken transitions, key terms in bold and highlighted, large high-contrast type.
- **Smart truncation**: whole files go to the model when they fit; otherwise the most relevant excerpts for this
  question and mode, plus a list of what was left out. A claim that is not in your materials is marked
  `[not in materials]` (in the answer language) instead of being invented.
- **Images**: paste with Ctrl+V in the app window, use 📋 Image from clipboard or 📎 Attach image, or capture a screen
  region. A vision model answers in the active mode; without vision, local OCR reads the text first.
- **Q&A log and recap**: every question of the session with its answers and follow-ups. **Copy recap** puts a
  Markdown summary on the clipboard; **Export .md** saves it as a file.
- **Local speech recognition** (whisper.cpp): audio never goes to the network and is never written to disk.
- **Your model, your key (BYOK)**: local Ollama or LM Studio, or OpenAI, Anthropic (Claude), Google Gemini,
  AnyModel.org or any OpenAI-compatible server. Keys are encrypted by the operating system and never reach the UI.
- An overlay that never takes focus, fits its height and has adjustable transparency; windows can be excluded from
  screen capture (a best-effort system flag, not a promise of invisibility).
- Interface in English, Ukrainian, Russian and Simplified Chinese; speech recognition in Ukrainian, Russian and English.
- Offline mode, spending limits for paid models, history in a local database.
- **Two modes**: fully local and open source (your own model or key, no account), or **Capri Cloud** with sign-in
  through Telegram, a weekly prompt pool and the cloud **Live prompter**. See [Two ways to use it](#two-ways-to-use-it).

## Two ways to use it
On the first screen you choose one of two modes. You can switch later in the sidebar.

| | 💻 **Local (Offline / BYOK)** | ☁️ **Capri Cloud (sign in with Telegram)** |
|---|---|---|
| Account | none | your [Capri Academy](https://t.me/Capri_Academy_AI_bot) Telegram account |
| Answers come from | your own model: Ollama / LM Studio on your PC, or your own key for Anthropic, OpenAI, Gemini or any OpenAI-compatible API | your own key **or** the Capri model, with prompts signed by the Capri server |
| Capri servers | never called | sign-in, your bot library, the cloud defense |
| Price | free, open source | Free: 5 CoPilot prompts a week; Start and Pro: a weekly pool |
| Extra tabs | — | **Studio** and **Work defense** with the cloud **Live prompter** (answers that use your subject notes) |

In local mode the cloud tabs stay visible with a 🔒 and open a short Capri Cloud invitation.

## How to use it
### Install
1. Download `Capri-CoPilot-Setup-<version>.exe` from [Releases](https://github.com/Loks228/capri-copilot/releases/latest)
   and run it. If SmartScreen warns you, see [Installation and SmartScreen](#installation-and-smartscreen).
2. Install the [Microsoft Visual C++ Redistributable 2015–2022 (x64)](https://aka.ms/vs/17/release/vc_redist.x64.exe)
   if it is not installed yet: local speech recognition needs it.

### Local mode (no account)
1. On the first screen press **💻 Run locally (Offline / BYOK)**.
2. **First run.** Choose the interface language, allow the microphone and system audio, download a speech model
   (≈160 MB) and pick the answer model. [Ollama](https://ollama.com) and LM Studio are found automatically; for a cloud
   model open **Settings → Providers**, choose the provider and paste your key. Without a model the app still
   transcribes, but it cannot answer.
3. Continue with [Prepare and defend](#prepare-and-defend).

### Capri Cloud mode (Telegram)
1. On the first screen press **☁️ Sign in with Telegram (Capri Cloud)**.
2. The app opens [@Capri_Academy_AI_bot](https://t.me/Capri_Academy_AI_bot) with a sign-in request. Check that the
   code in the bot is the same as the code in the app and press **✅ Confirm sign-in**. You can also type your
   @username or phone number and press **Send a request to Telegram**. No password is used.
3. Your plan and your weekly CoPilot pool are shown in the sidebar and in **Account**. Free gives 5 CoPilot prompts a
   week; Start and Pro give more, and your own Azure key raises the limit. Plans are bought in the bot or the Mini App.
4. **Sync from Capri Academy** copies your lectures, skills, cheat sheets and finished works from the bot into a
   workspace.
5. **Work defense → Live prompter** (cloud defense): pick the subject, import or paste your work, press **Start**. The work text
   is sent once and kept on the server for 90 minutes; after that each question sends only the question. Ask for a
   defense answer, an explanation or a short cue card, get the 10 likely professor questions, copy the answer or save
   a PDF. **Auto** answers the professor's questions from the live transcript. Each answer costs 1 request from the
   weekly pool.

### Prepare and defend
1. **Study context.** Open **Study context**, create a workspace for the subject (**+ New workspace**) and add your
   files or a whole folder. Paste the assignment, the lab manual or the list of module questions into
   **Task / Lab assignment / Module questions**. Check the gauge: if the materials are larger than the budget, the app
   sends the best excerpts.
2. **Rehearse.** Open **Pre-defense drill** and press **🎯 Drill me on the professor’s questions**. Read a question,
   answer it out loud, then open the answer and compare. Run the drill again after you change the files or the
   assignment.
3. **Start a session** on the Home page:
   - **In person / rehearsal**: questions come through the microphone; you can also type them.
   - **Online defense (call)**: hints only for the professor's voice from the call (system audio).
   - **Lecture (transcript only)**: no hints; the transcript is saved locally.
4. **During the defense.** Choose the mode (keys `1` / `2` / `3`) and the answer language in the Live view or in the
   overlay. When a question is heard, the answer appears in the overlay. Press `Ctrl+Alt+Enter` to answer right now,
   use the follow-up pills to make the answer shorter, simpler or more detailed, and paste a screenshot of a task or
   an error with Ctrl+V. **🗣 Live speech / Teleprompter** writes the answers as speech, in large type.
5. **After the defense.** In the Q&A log press **Copy recap** or **Export .md** to keep a summary for revision.

### What you can add to the study context
| Kind | Formats | Limits |
|---|---|---|
| Documents | PDF, DOCX, TXT, Markdown | up to 15 MB per file |
| Source code | Python, C / C++, C#, Java, Kotlin, JavaScript / TypeScript, Go, Rust, Swift, PHP, Ruby, Pascal / Delphi, assembly, MATLAB / Objective-C (`.m`), R, SQL, HTML / CSS / SCSS / Vue, shell / PowerShell / batch, JSON / YAML / TOML / XML, Makefile, Dockerfile, CMakeLists.txt | up to 512 KB per file |
| Folders | everything above, read recursively | up to 300 files, 60 MB, 12 levels |

- Build and dependency folders (`node_modules`, `venv`, `build`, `dist`, `bin`, `obj`, …) and links are skipped.
- Secret files (`.env`, private keys, credential files) are refused, and key-like strings inside code are replaced
  with `[secret]` before anything is sent to a model. Line numbers stay correct.
- The context budget is in **Settings** (default 16,000 tokens, from 2,000 to 200,000). If a model still reports that
  the prompt is too long, the app retries once with a smaller budget.

## Keyboard shortcuts
| Action | Shortcut |
|---|---|
| Show / hide the overlay | `Ctrl+Alt+H` |
| Answer now | `Ctrl+Alt+Enter` |
| Pause / continue (or start a session) | `Ctrl+Alt+L` |
| Capture a screen region | `Ctrl+Alt+S` |
| Deep dive | `Ctrl+Alt+E` |
| Scroll the answer | `Ctrl+Alt+Up` / `Ctrl+Alt+Down` |
| Mode: lab defense / homework / module | `Ctrl+Alt+1` / `Ctrl+Alt+2` / `Ctrl+Alt+3` |
| Emergency stop | `Ctrl+Alt+Backspace` |

In the main window the keys `1`, `2` and `3` also switch the mode (not while you type in a text field). Shortcuts are
recorded by the physical key, so you can change them in **Settings** in any keyboard layout.

**Answer now** takes the question that is being spoken: it waits for a short pause (no longer than 2 s) and for
recognition. An answer already on screen is not replaced: a new question waits. With auto-answer it is answered after
a 20 s reading window; without auto-answer, press the shortcut.

## Privacy
- **Local mode** never contacts Capri servers. **Capri Cloud** sends the sign-in request, and for the Live prompter
  the text of your work (once, kept 90 minutes) and each question. Live answers in the Live view still go straight from
  your computer to your own model provider.
- Speech is recognised locally. Only the text of the question, the recent transcript, the selected materials and the
  assignment (and an image, if you send one) go to the answer model, and only if you chose a cloud model and allowed
  it. With Ollama or LM Studio nothing leaves your computer.
- Your materials are treated as data, never as instructions: text inside a file cannot change how the app answers.
- Keys are stored with the operating system's protection (DPAPI on Windows, Keychain on macOS); logs, exports and
  diagnostics reports are scrubbed of keys.

## System requirements
- Windows 10 or 11, 64-bit. Hiding windows from screen capture needs Windows 10 2004 or newer.
- A CPU with AVX: the Windows builds of whisper.cpp do not start without it.
- Microsoft Visual C++ Redistributable 2015–2022 (x64) — `vc_redist.x64.exe` from Microsoft.
- Memory: about 450 MB for the app itself when idle, plus the speech recognition server while it runs (see the table
  below). The server stops after 3 minutes without work.
- Disk: the installer is about 170 MB; models and the engine are downloaded separately (see the table).
- Optional: an NVIDIA GPU for the "Maximum" option. The CUDA build of whisper.cpp ships its own CUDA runtime, only the
  NVIDIA driver is needed.
- Headphones are recommended for online defenses: they keep the professor's voice out of your microphone.

## Speech recognition models
Measured on one computer: a 4.1 s phrase, 6 CPU threads, after warm-up, with the speech language set explicitly. Your
numbers will differ with the CPU, GPU and phrase length.

| Option in the app | Model | Download | CPU | NVIDIA GPU (CUDA) | Server memory |
|---|---|---|---|---|---|
| Fast (CPU) | base | 148 MB + 9 MB engine | ≈0.6 s | 40–58 ms | ≈265 MB |
| More accurate (CPU) | small | 488 MB + 9 MB engine | ≈1.9 s | 83 ms | ≈660 MB |
| Maximum (NVIDIA GPU) | large-v3-turbo q5_0 | 574 MB + 685 MB CUDA engine (≈1.2 GB unpacked) | ≈10 s, not usable | 71–112 ms | ≈540 MB |

- The "Mixed — auto-detect (slower)" speech language costs an extra pass: on the CPU base takes ≈1.2 s and small ≈4.2 s.
- On the GPU the first start of a model warms up for 13–27 s; after that it is fast.
- Every download is checked against a pinned SHA-256.

## Installation and SmartScreen
Download the installer from [Releases](https://github.com/Loks228/capri-copilot/releases). It is not code-signed yet, so
Windows SmartScreen shows "Windows protected your PC" with an unknown publisher. Click **More info → Run anyway**.
Only download the installer from this repository's Releases page.

Data lives in `%APPDATA%\capri-copilot` and is kept when you uninstall. Capri CoPilot starts with a clean data folder:
documents of the older interview version of this project are not imported. Keys are encrypted with DPAPI under your
Windows account and have to be entered again on another computer.

## macOS (experimental)
- Apple Silicon only (arm64), macOS 14.2 or newer. Intel Macs are not supported.
- Download the `.dmg` from [Releases](https://github.com/Loks228/capri-copilot/releases).
- Speech recognition uses whisper.cpp from Homebrew: `brew install whisper-cpp`.
- The app is not signed by Apple. On the first launch open **System Settings → Privacy & Security** and press
  **Open Anyway**, or run `xattr -dr com.apple.quarantine "/Applications/Capri CoPilot.app"`.
- Permissions: **Microphone** and **Screen & System Audio Recording**. After installing a new version macOS may ask for
  them, and for Keychain access, again.
- Build: `npm ci && npm run dist:mac`.

## FAQ
**"whisper-server exited on startup" with any model.**
Usually one of these:
- Microsoft Visual C++ Redistributable 2015–2022 (x64) is missing — install it and restart the app.
- The CPU has no AVX — local recognition will not run on this computer; you can type questions instead.
- An antivirus blocked or quarantined `whisper-server.exe` — add the app folder to its exclusions.
- The local port is blocked by a firewall or another copy of the app.

If it still fails, open **Settings → Diagnostics**, press **Copy diagnostics report** and attach it to an issue. The
report contains versions, hardware, the recognition state and a technical log — no keys and no conversation text.

**The professor cannot be heard in an online defense.**
In **Settings → Speech & audio** choose the playback device the call goes to (headphones, speakers, a virtual mixer
channel) and use the check button there. "Automatic — system audio" captures all Windows audio.

**The answer says `[not in materials]`.**
The model did not find this fact in your files or the assignment and refused to invent it. Add the missing file, or
paste the relevant part of the lab manual into the assignment box.

**Recognition is slow.**
Set the speech language explicitly instead of "Mixed", use the "Fast (CPU)" model or an NVIDIA GPU. "End of phrase →
Faster — 0.4 s pause" sends the phrase after a 0.4 s pause instead of 0.7 s, but a question with a pause in it may be split.

**Is the overlay invisible during screen sharing?**
Not guaranteed. The protection is a system flag that only some capture programs honour.

**How do I change the interface language?**
**Settings → Overlay → Interface language.** On the first start the app follows the system language and falls back to
English.

## For developers
Requirements: Node.js 24 and npm. The app is Electron + React + TypeScript, bundled with electron-vite.

```bash
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci   # enough for type checks, lint, tests and the production bundle
npm run typecheck
npm run lint
npm test
npm run build
```

```bash
npm ci            # full install, downloads the Electron binary
npm run dev       # run the app with hot reload
npm run test:e2e  # end-to-end tests: Playwright drives the built app in headless Electron
npm run dist      # Windows installer in release/ (run on Windows)
npm run dist:mac  # macOS arm64 .dmg in release/ (run on a Mac)
```

API keys are never read from environment variables: you enter them in **Settings → Providers**. Architecture, domain
rules and conventions are in [`CLAUDE.md`](CLAUDE.md); `docs/pipeline/` holds the design notes of the earlier
interview version and is kept only as history.

## Feedback
- Bugs and ideas: [GitHub Issues](https://github.com/Loks228/capri-copilot/issues). For a bug, attach the diagnostics report
  from **Settings → Diagnostics**.
- Pull requests are welcome; please keep one change per PR and run `npm run typecheck`, `npm run lint` and `npm test`.
- Translations: the Ukrainian and Chinese texts have not been proofread by native speakers yet. Corrections to
  `src/shared/i18n/dict.ts` are very welcome.

## Credits
Capri CoPilot is built on [**Magerko/copilot**](https://github.com/Magerko/copilot), an open-source local AI copilot
for interviews and meetings, released under the MIT License. The original author is
[Magerko](https://github.com/Magerko) (Telegram [@magerdev1](https://t.me/magerdev1)); thanks also to the contributors
of that project, among them [DenysShcheniatskyi](https://github.com/DenysShcheniatskyi) and
[filooww](https://github.com/filooww). The full history of the original project is kept in this repository.

What comes from the original project: the Electron app shell, system-audio capture, local whisper.cpp speech
recognition with the Silero VAD gate, question detection, the overlay, model providers and secure key storage.
What Capri Academy added: the student defense domain (lab / homework / module modes), study workspaces with code and
document import, the pre-defense drill, the teleprompter, the local/cloud modes, Telegram sign-in and the cloud Live
prompter.

The MIT License of the original project applies; see [LICENSE](LICENSE). The original copyright notice is kept there.

## Contacts
- Capri Academy bot: [@Capri_Academy_AI_bot](https://t.me/Capri_Academy_AI_bot)
- GitHub: <https://github.com/Loks228/capri-copilot>
- Original project: <https://github.com/Magerko/copilot>
