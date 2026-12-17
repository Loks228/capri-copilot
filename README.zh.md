# Capri CoPilot

[English](README.md) · [Українська](README.uk.md) · [Русский](README.ru.md) · **简体中文**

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

面向大学生的本地优先 AI 学习与口头答辩助手：实验答辩、作业 / 课程设计、口头模块考核。语音在你的电脑上识别，
应用发现老师的问题后，会显示一个可以用自己的话说出的简短回答，回答依据**你自己的资料**：代码、实验报告、
笔记和任务文本。支持 Windows；Apple Silicon 上的 macOS 为实验性支持。完整说明见 [English README](README.md)。

> **来源。** Capri CoPilot 是 [**Magerko/copilot**](https://github.com/Magerko/copilot)（MIT）的分支——由
> [Magerko](https://github.com/Magerko) 及其贡献者开发的开源本地 AI 面试助手。音频采集、本地语音识别、悬浮窗、模型提供方和大部分应用框架都来自该项目。
> 我们把它改造成学习与答辩助手，并加入了 Capri Academy 集成。感谢 Magerko！见 [致谢](#致谢)。

**⬇️ Windows 下载：** [最新版本](https://github.com/Loks228/capri-copilot/releases/latest) → `Capri-CoPilot-Setup-<版本>.exe`。

> **请诚实使用。** Capri CoPilot 用于准备、排练和理解你自己的作业。在正式考核中使用前，请先查看学校的学术诚信
> 规定：很多课程不允许实时协助。本应用不会绕过监考，也不承诺不可见。

## 功能
- **三种答辩模式**（一键或按键切换）：
  - 🔬 **实验答辩**：只依据你的代码和报告回答——原理、设计理由、时间与空间复杂度、边界情况，并引用 `文件:行`。
  - 📝 **作业 / 课程设计**：可以口头讲述的分步推理。
  - 🎓 **模块考核 / 考试**：**加粗的 1–2 句定义** → 3 条要点 → 1 个简短例子。
- **回答语言**：Українська（默认）、Русский 或 English，与语音识别语言无关。
- **快速追问**：⚡ 更简短（1–2 句）· 🌱 说得更简单 · 🔍 详细解释代码 · 💡 举个例子。
- **科目工作区**：每个科目或作业一个工作区（例如“OOP 实验 4”“高数 模块”“数据库 课程设计”），各自保存文件、
  任务、笔记、答辩模式和回答语言，切换时全部恢复。可在 **学习资料** 页面、**主页** 和 **会话** 页面切换。
- **学习资料**（按工作区）：一次添加多个文件（代码和文档）或整个文件夹、删除单个文件或清空资料，以及随工作区保存的
  **任务 / 实验指导 / 模块问题** 输入框；指示器显示文件数和估算的 token 数。
- **🎯 答辩前演练**：答辩前，应用根据你的文件和任务列出老师最可能问的 5–7 个问题，从基础到刁钻。每个问题都附有
  可以直接说出口的简短回答（默认折叠）以及它在资料中的出处。演练可复制为 Markdown，按工作区保存；文件、任务、
  模式或语言改变后会提示重新演练。
- **🗣 口语 / 提词器**：在会话页面或悬浮窗中一键开启，回答以自然口语写成，便于照读：短段落、口语过渡词、
  关键术语加粗高亮、大号高对比度字体。
- **智能截取**：放得下就发送整个文件，否则发送与问题和模式最相关的片段，并列出未包含的内容；资料中没有的事实会
  标记为 `[not in materials]`（使用回答语言），而不是编造。
- **图片**：在应用窗口中按 Ctrl+V、📋 剪贴板图片、📎 附加图片或屏幕区域截图，按当前模式回答；模型不支持图像时
  先用本地 OCR 识别文字。
- **问答记录与纪要**：**复制纪要**（Markdown）或 **导出 .md**。
- 本地语音识别（whisper.cpp），音频不上传、不写入磁盘；自带密钥（BYOK）：Ollama、LM Studio、OpenAI、
  Anthropic (Claude)、Google Gemini、AnyModel.org 或任何 OpenAI 兼容服务器。

## 两种模式
首次启动时选择模式，之后可在侧边栏切换。
- **💻 本地运行（离线 / 自带密钥）**：无需账户，免费开源。由你自己的模型回答：本机的 Ollama / LM Studio，或你的
  Anthropic、OpenAI、Gemini 或任何 OpenAI 兼容 API 的密钥。不会连接 Capri 服务器。
- **☁️ 通过 Telegram 登录（Capri Cloud）**：在 [@Capri_Academy_AI_bot](https://t.me/Capri_Academy_AI_bot) 中核对代码并确认。
  Free 每周 5 次 CoPilot 提示，Start 和 Pro 有每周额度。增加 **工作室** 和 **作业答辩**（云端 **实时提词**）标签页；
  每次回答消耗 1 次额度。

## 使用方法
0. 登录：点击 **通过 Telegram 登录** 并在机器人中确认（核对代码），或输入 @username / 电话号码后点击 **向 Telegram 发送请求**。
1. 首次运行：选择界面语言，允许麦克风和系统音频，下载语音模型（约 160 MB），选择回答模型。
2. 打开 **学习资料**，创建科目工作区（**+ 新建工作区**），添加文件或文件夹，并把任务、实验指导或模块问题
   粘贴到输入框中。
3. 答辩前打开 **答辩前演练**，点击 **🎯 用老师的问题演练**：先大声回答每个问题，再展开参考回答进行对照。
4. 在主页开始会话：**现场 / 排练**、**线上答辩（通话）** 或 **讲座（仅转录）**。
5. 答辩时用 `1` / `2` / `3` 选择模式，选择回答语言；`Ctrl+Alt+Enter` 立即回答；用追问按钮调整回答；
   **🗣 口语 / 提词器** 用大号字体显示口语化的回答。
6. 结束后在问答记录中点击 **复制纪要** 或 **导出 .md**。

| 类型 | 格式 | 限制 |
|---|---|---|
| 文档 | PDF、DOCX、TXT、Markdown | 每个文件最多 15 MB |
| 代码 | Python、C / C++、C#、Java、Kotlin、JavaScript / TypeScript、Go、Rust、Swift、PHP、Ruby、Pascal / Delphi、汇编、MATLAB / Objective-C、R、SQL、HTML / CSS、脚本、JSON / YAML / TOML / XML 等 | 每个文件最多 512 KB |
| 文件夹 | 以上全部，递归读取 | 最多 300 个文件、60 MB、12 层 |

`.env`、私钥等机密文件会被拒绝，代码中类似密钥的字符串在发送前替换为 `[secret]`。上下文预算在 **设置** 中
（默认 16 000 token，范围 2 000–200 000）。

## 快捷键
| 操作 | 快捷键 |
|---|---|
| 显示 / 隐藏悬浮窗 | `Ctrl+Alt+H` |
| 立即回答 | `Ctrl+Alt+Enter` |
| 暂停 / 继续（或开始会话） | `Ctrl+Alt+L` |
| 屏幕区域截图 | `Ctrl+Alt+S` |
| 详细 | `Ctrl+Alt+E` |
| 滚动回答 | `Ctrl+Alt+Up` / `Ctrl+Alt+Down` |
| 模式：实验答辩 / 作业 / 模块 | `Ctrl+Alt+1` / `Ctrl+Alt+2` / `Ctrl+Alt+3` |
| 紧急停止 | `Ctrl+Alt+Backspace` |

## 隐私
语音在本地识别。只有问题文本、最近的转录、所选资料和任务（以及你发送的图片）会发送给回答模型，并且只在你选择
云端模型并同意后才发送；使用 Ollama 或 LM Studio 时数据不会离开电脑。密钥由操作系统加密保存，界面无法读取。
登录通过 Telegram 完成（Capri Cloud：Free / Start / Pro）：在 Capri Academy 机器人中确认请求，无需密码。服务器只负责登录和提供你在机器人中的
资料库；问题、回答和资料直接从你的电脑发送到你选择的模型服务商。**从 Capri Academy 同步** 可把讲义、技能、速查表和测试复制到工作区。

## 系统要求与安装
- Windows 10 / 11 64 位，支持 AVX 的 CPU，Microsoft Visual C++ Redistributable 2015–2022 (x64)。
- 安装包约 170 MB；语音模型单独下载：快速（CPU）base 148 MB，更准确（CPU）small 488 MB，
  最高（NVIDIA 显卡）large-v3-turbo 574 MB + 685 MB CUDA 引擎。每次下载都会校验 SHA-256。
- 从 [Releases](https://github.com/Loks228/capri-copilot/releases) 下载。安装包尚未签名，SmartScreen 会提示未知发布者：
  点击 **更多信息 → 仍要运行**。数据保存在 `%APPDATA%\capri-copilot`。
- macOS（实验性）：仅 Apple Silicon、macOS 14.2+，需要 `brew install whisper-cpp`；未签名时可运行
  `xattr -dr com.apple.quarantine "/Applications/Capri CoPilot.app"`。

## 开发者
需要 Node.js 24 和 npm。

```bash
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci   # 类型检查、lint、测试和生产构建
npm run typecheck
npm run lint
npm test
npm run build
```

```bash
npm ci            # 完整安装（下载 Electron）
npm run dev       # 运行应用
npm run test:e2e  # 端到端测试：Playwright 在无头 Electron 中驱动构建好的应用
npm run dist      # Windows 安装包（在 Windows 上运行）
npm run dist:mac  # macOS arm64 .dmg（在 Mac 上运行）
```

API 密钥不会从环境变量读取，请在 **设置 → 提供商** 中输入。架构说明见 [`CLAUDE.md`](CLAUDE.md)。

## 致谢
Capri CoPilot 基于 [**Magerko/copilot**](https://github.com/Magerko/copilot)（MIT 许可证），原作者
[Magerko](https://github.com/Magerko)（Telegram [@magerdev1](https://t.me/magerdev1)），也感谢贡献者
[DenysShcheniatskyi](https://github.com/DenysShcheniatskyi) 和 [filooww](https://github.com/filooww)。原项目的完整历史保留在本仓库中，其版权声明见 [LICENSE](LICENSE)。

## 反馈与联系
- 问题和建议：[GitHub Issues](https://github.com/Loks228/capri-copilot/issues)（请附上 **设置 → 诊断** 中的诊断报告）。
- 中文文本尚未经过母语者校对，欢迎修改 `src/shared/i18n/dict.ts`。
- Capri Academy: [@Capri_Academy_AI_bot](https://t.me/Capri_Academy_AI_bot) · GitHub: <https://github.com/Loks228/capri-copilot> · 原项目: <https://github.com/Magerko/copilot>
