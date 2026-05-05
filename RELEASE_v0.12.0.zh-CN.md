# Hermes Agent v0.12.0 (v2026.4.30) 中文版

**发布日期：** 2026 年 4 月 30 日
**相较 v0.11.0：** 1,096 个提交 · 550 个已合并 PR · 1,270 个文件变更 · 217,776 行新增 · 213 位社区贡献者（包含 co-authors）

> Curator 版本：Hermes Agent 现在可以维护自己了。一个自主后台 Curator 会按自己的计划对你的 skill library 评分、清理和合并。负责判断“哪些内容值得保存”的自我改进流程也有了较大升级。此外，本版本新增 4 个推理 provider、第 18 个消息平台、通过 Teams 插件接入第 19 个消息平台、原生 Spotify 与 Google Meet 集成，ComfyUI 与 TouchDesigner-MCP 从可选项升级为默认内置，并将 TUI 可见冷启动时间减少约 57%。

---

## 亮点

- **Autonomous Curator**：`hermes curator` 现在会作为后台 agent 在 gateway 的 cron ticker 上运行，默认 7 天一个周期。它会评估你的 skill library、合并相关 skills、清理废弃项，并把每次运行报告写入 `logs/curator/run.json` 与 `REPORT.md`。归档 skills 会通过模型和启发式规则区分为“已合并”和“已清理”。多层保护会避免内置 skills 与 hub skills 被修改。配置统一放在 `auxiliary.curator` 下，可以在 `hermes model` 里选择 curator 模型，也可以在 dashboard 管理。`hermes curator status` 会按使用量展示最常用和最少使用的 skills。([#17277](https://github.com/NousResearch/hermes-agent/pull/17277), [#17307](https://github.com/NousResearch/hermes-agent/pull/17307), [#17941](https://github.com/NousResearch/hermes-agent/pull/17941), [#17868](https://github.com/NousResearch/hermes-agent/pull/17868), [#18033](https://github.com/NousResearch/hermes-agent/pull/18033))

- **Self-improvement loop 大幅升级**：后台 review fork 是 Hermes 自我改进的核心。每次对话结束后，它会判断哪些 memories 或 skills 应该保存或更新。现在它采用 class-first 的评分规则，不再依赖自由格式判断；更偏向更新 agent 刚刚加载过的 skill；支持 `references/` 和 `templates/` 子文件；也能正确继承父进程的实时运行配置，包括 provider、model 和 credentials。该 fork 被限制在 memory 与 skills toolsets 内，避免任务范围扩散。Memory providers 现在也会干净退出。前一轮的 tool messages 会从摘要里排除，让 review fork 看到更清爽的上下文。([#16026](https://github.com/NousResearch/hermes-agent/pull/16026), [#17213](https://github.com/NousResearch/hermes-agent/pull/17213), [#16099](https://github.com/NousResearch/hermes-agent/pull/16099), [#16569](https://github.com/NousResearch/hermes-agent/pull/16569), [#16204](https://github.com/NousResearch/hermes-agent/pull/16204), [#15057](https://github.com/NousResearch/hermes-agent/pull/15057))

- **Skill integrations 大幅扩展**：**ComfyUI v5** 加入官方 CLI、REST 和硬件门控本地安装，并从 optional 升级为 **默认内置**。**TouchDesigner-MCP** 默认内置，并扩展了 GLSL、post-FX、audio、geometry 与 9 篇新的 reference docs。**Humanizer** skill 移植了一个文本清理器，用于去除 AI 腔。还新增了 **claude-design** HTML artifact skill、design-md（Google DESIGN.md 规范）、airtable salvage、`external_dirs` 中的 `skill_manage` 编辑、通过 URL 直接安装 skill，以及 `/reload-skills` slash command。([#17610](https://github.com/NousResearch/hermes-agent/pull/17610), [#17631](https://github.com/NousResearch/hermes-agent/pull/17631), [#17734](https://github.com/NousResearch/hermes-agent/pull/17734), [#16753](https://github.com/NousResearch/hermes-agent/pull/16753), [#16624](https://github.com/NousResearch/hermes-agent/pull/16624), [#16768](https://github.com/NousResearch/hermes-agent/pull/16768), [#16787](https://github.com/NousResearch/hermes-agent/pull/16787), [#16358](https://github.com/NousResearch/hermes-agent/pull/16358), [#14876](https://github.com/NousResearch/hermes-agent/pull/14876), [#16291](https://github.com/NousResearch/hermes-agent/pull/16291), [#17512](https://github.com/NousResearch/hermes-agent/pull/17512), [#16323](https://github.com/NousResearch/hermes-agent/pull/16323), [#17744](https://github.com/NousResearch/hermes-agent/pull/17744))

- **LM Studio 成为一等 provider**：LM Studio 从 custom endpoint alias 升级成完整的原生 provider，支持独立认证、`hermes doctor` 检查、reasoning 传输和实时 `/models` 列表。([#17102](https://github.com/NousResearch/hermes-agent/pull/17102))

- **新增 4 个推理 provider**：**GMI Cloud**、**Azure AI Foundry**（自动检测）、**MiniMax OAuth**（PKCE 浏览器流程）和 **Tencent Tokenhub**。([#16663](https://github.com/NousResearch/hermes-agent/pull/16663), [#15845](https://github.com/NousResearch/hermes-agent/pull/15845), [#17524](https://github.com/NousResearch/hermes-agent/pull/17524), [#16960](https://github.com/NousResearch/hermes-agent/pull/16960))

- **可插拔 gateway platforms 与 Microsoft Teams**：gateway 现在是一个 plugin host。消息平台 adapter 可以放在 core 之外，Microsoft Teams 是第一个以插件形式交付的平台。([#17751](https://github.com/NousResearch/hermes-agent/pull/17751), [#17828](https://github.com/NousResearch/hermes-agent/pull/17828))

- **腾讯元宝成为第 18 个消息平台**：新增原生 gateway adapter，支持文本和媒体投递。([#16298](https://github.com/NousResearch/hermes-agent/pull/16298), [#17424](https://github.com/NousResearch/hermes-agent/pull/17424))

- **Spotify 原生 tools、内置 skill 与向导**：通过 PKCE OAuth 提供 7 个工具，覆盖播放、搜索、队列、播放列表和设备，并提供交互式 setup wizard、内置 skill、`hermes tools` 展示和 cron 用法文档。([#15121](https://github.com/NousResearch/hermes-agent/pull/15121), [#15130](https://github.com/NousResearch/hermes-agent/pull/15130), [#15154](https://github.com/NousResearch/hermes-agent/pull/15154), [#15180](https://github.com/NousResearch/hermes-agent/pull/15180))

- **Google Meet 插件**：支持加入会议、转录、发言和会后跟进。它使用 OpenAI Realtime transport 与 Node bot server，完整流程以插件形式内置。([#16364](https://github.com/NousResearch/hermes-agent/pull/16364))

- **`hermes -z` 一次性模式与 `hermes update --check`**：新增非交互式 `hermes -z <prompt>`，支持 `--model`、`--provider` 与 `HERMES_INFERENCE_MODEL`。`hermes update --check` 提供更新前检查，并支持可选的更新前 HERMES_HOME 备份。([#15702](https://github.com/NousResearch/hermes-agent/pull/15702), [#15704](https://github.com/NousResearch/hermes-agent/pull/15704), [#15841](https://github.com/NousResearch/hermes-agent/pull/15841), [#16539](https://github.com/NousResearch/hermes-agent/pull/16539), [#16566](https://github.com/NousResearch/hermes-agent/pull/16566))

- **Models dashboard tab 与浏览器内模型配置**：新增更丰富的 per-model analytics，并支持从 dashboard 切换 main 与 auxiliary models。([#17745](https://github.com/NousResearch/hermes-agent/pull/17745), [#17802](https://github.com/NousResearch/hermes-agent/pull/17802))

- **远程模型目录 manifest**：OpenRouter 与 Nous Portal 模型目录现在从远程 manifest 拉取，新模型无需等待 Hermes 发版即可展示。([#16033](https://github.com/NousResearch/hermes-agent/pull/16033))

- **原生 multimodal image routing**：图片现在按模型真实的视觉能力路由，而不是按 provider 默认值路由。([#16506](https://github.com/NousResearch/hermes-agent/pull/16506))

- **Gateway media parity**：Telegram、Discord、Slack、Mattermost、Email 与 Signal 支持原生多图发送；音频路由集中化，并支持 FLAC 和 Telegram document fallback。([#17909](https://github.com/NousResearch/hermes-agent/pull/17909), [#17833](https://github.com/NousResearch/hermes-agent/pull/17833))

- **TUI 追上并超过 classic CLI**：支持 LaTeX 渲染、`/reload` 热加载 `.env`、可插拔 busy indicator 样式、可选的最近 session 自动恢复、更完整的浅色终端检测、在 `/resume` picker 里按 `d` 删除 session、修改 mouse-wheel 行滚动，以及用于处理 ConPTY phantom mouse injection 的 `/mouse` 开关。([#17175](https://github.com/NousResearch/hermes-agent/pull/17175), [#17286](https://github.com/NousResearch/hermes-agent/pull/17286), [#17150](https://github.com/NousResearch/hermes-agent/pull/17150), [#17130](https://github.com/NousResearch/hermes-agent/pull/17130), [#17113](https://github.com/NousResearch/hermes-agent/pull/17113), [#17668](https://github.com/NousResearch/hermes-agent/pull/17668), [#17669](https://github.com/NousResearch/hermes-agent/pull/17669), [#15488](https://github.com/NousResearch/hermes-agent/pull/15488))

- **Observability 与 achievements 插件**：内置 Langfuse observability 插件，以及扫描完整 session history 的 hermes-achievements 插件。([#16917](https://github.com/NousResearch/hermes-agent/pull/16917), [#17754](https://github.com/NousResearch/hermes-agent/pull/17754))

- **TTS provider registry 与 Piper 本地 TTS**：新增 `tts.providers.<name>` 可插拔 registry，Piper 作为原生本地 TTS provider 一起发布。([#17843](https://github.com/NousResearch/hermes-agent/pull/17843), [#17885](https://github.com/NousResearch/hermes-agent/pull/17885))

- **Vercel Sandbox backend**：Vercel sandboxes 可作为 `execute_code` / terminal backend 使用。([#17445](https://github.com/NousResearch/hermes-agent/pull/17445))

- **默认关闭 secret redaction**：默认值改为关闭，避免过去那类“看起来像 secret 的字符串”被误替换后破坏 patch 或 tool output 的问题。需要时可通过 `redaction.enabled: true` 开启。([#16794](https://github.com/NousResearch/hermes-agent/pull/16794))

- **冷启动性能**：通过 lazy agent init、OpenAI / Anthropic / Firecrawl / account_usage lazy import、mtime 缓存的 `load_config()`、带 TTL 缓存的 `get_tool_definitions()` 与 `check_fn` 结果、预编译危险命令 patterns，TUI 可见冷启动时间减少约 **57%**。([#17190](https://github.com/NousResearch/hermes-agent/pull/17190), [#17046](https://github.com/NousResearch/hermes-agent/pull/17046), [#17041](https://github.com/NousResearch/hermes-agent/pull/17041), [#17098](https://github.com/NousResearch/hermes-agent/pull/17098), [#17206](https://github.com/NousResearch/hermes-agent/pull/17206))

- **可配置 prompt cache TTL**：新增 `prompt_caching.cache_ttl`，默认 5 分钟，可选择 1 小时，适合需要让 cache 保持温热的高频会话以节省成本。([#15065](https://github.com/NousResearch/hermes-agent/pull/15065))

---

## Autonomous Curator 与 Self-Improvement Loop

### Curator：自主维护 skill library

- **`hermes curator` 作为后台 agent**：运行在 gateway 的 cron ticker 上，默认 7 天一次，使用 umbrella-first prompt，继承父配置，不限制 iterations。([#17277](https://github.com/NousResearch/hermes-agent/pull/17277))
- **每次运行生成报告**：每个周期生成 `logs/curator/run.json` 与 `REPORT.md`。([#17307](https://github.com/NousResearch/hermes-agent/pull/17307))
- **区分“已合并”和“已清理”**：归档 skills 通过模型与启发式规则分类。([#17941](https://github.com/NousResearch/hermes-agent/pull/17941))
- **`hermes curator status`**：按使用量展示 skills，包含最常用与最少使用。([#18033](https://github.com/NousResearch/hermes-agent/pull/18033))
- **统一放在 `auxiliary.curator` 下**：可以在 `hermes model` 里选择模型，也可以在 dashboard 配置。([#17868](https://github.com/NousResearch/hermes-agent/pull/17868))
- **文档**：新增独立 curator feature 页面。([#17563](https://github.com/NousResearch/hermes-agent/pull/17563))
- 修复：更新时写入默认值，创建 `logs/curator/` 目录，并延迟导入 fire。([#17927](https://github.com/NousResearch/hermes-agent/pull/17927))
- 修复：`restore_skill` 会扫描嵌套 archive 子目录。([#17951](https://github.com/NousResearch/hermes-agent/pull/17951))
- 修复：curator status 使用真实 skill 活动。([#17953](https://github.com/NousResearch/hermes-agent/pull/17953))
- 修复：`skill_manage` 拒绝写入 pinned skills；pinning 现在会阻止 curator 写入。([#17562](https://github.com/NousResearch/hermes-agent/pull/17562), [#17578](https://github.com/NousResearch/hermes-agent/pull/17578))
- 修复：`bump_use()` 接入 skill invocation、preload 与 skill_view。([#17932](https://github.com/NousResearch/hermes-agent/pull/17932))

### Self-improvement loop（后台 review fork）

- **Class-first skill-review prompt**：基于评分规则，而不是自由格式判断“是否应该更新”。([#16026](https://github.com/NousResearch/hermes-agent/pull/16026))
- **Active-update bias**：优先更新 agent 刚刚加载过的 skills，并支持 `references/` 与 `templates/` 子文件。([#17213](https://github.com/NousResearch/hermes-agent/pull/17213))
- **Fork 继承父进程实时运行配置**：provider、model、credentials 现在会正确传递。([#16099](https://github.com/NousResearch/hermes-agent/pull/16099))
- **限制 toolsets**：review fork 只允许 memory 与 skills，不开放 shell 或 web。([#16569](https://github.com/NousResearch/hermes-agent/pull/16569))
- **干净退出**：后台 review 的 memory providers 会正确关闭。([#16204](https://github.com/NousResearch/hermes-agent/pull/16204))
- **干净上下文**：review summary 会排除上一轮 history 中的 tool messages。([#15057](https://github.com/NousResearch/hermes-agent/pull/15057))

---

## Skills 生态

### 新内置或升级为内置的 skills

- **ComfyUI v5**：官方 CLI、REST、硬件门控本地安装，从 optional 升级为 built-in。([#17610](https://github.com/NousResearch/hermes-agent/pull/17610), [#17631](https://github.com/NousResearch/hermes-agent/pull/17631), [#17734](https://github.com/NousResearch/hermes-agent/pull/17734), [#17612](https://github.com/NousResearch/hermes-agent/pull/17612))
- **TouchDesigner-MCP**：默认内置，并扩展 GLSL、post-FX、audio、geometry references 与 9 篇新 reference docs。([#16753](https://github.com/NousResearch/hermes-agent/pull/16753), [#16624](https://github.com/NousResearch/hermes-agent/pull/16624), [#16768](https://github.com/NousResearch/hermes-agent/pull/16768))
- **Humanizer**：清理文本中的 AI 腔。([#16787](https://github.com/NousResearch/hermes-agent/pull/16787))
- **claude-design**：HTML artifact skill，并和其他 design skills 做区分。([#16358](https://github.com/NousResearch/hermes-agent/pull/16358))
- **design-md**：Google DESIGN.md 规范 skill。([#14876](https://github.com/NousResearch/hermes-agent/pull/14876))
- **airtable**：salvaged skill，并把 skill API keys 接入 `.env`。([#16291](https://github.com/NousResearch/hermes-agent/pull/16291))
- **pretext**：使用 `@chenglou/pretext` 制作创意浏览器 demos。([#17259](https://github.com/NousResearch/hermes-agent/pull/17259))
- **spike** 与 **sketch**：一次性实验和 HTML mockups，来自 gsd-build 的适配。([#17421](https://github.com/NousResearch/hermes-agent/pull/17421))

### Skills 使用体验

- **从 HTTP(S) URL 直接安装 skill**：`hermes skills install <url>`。([#16323](https://github.com/NousResearch/hermes-agent/pull/16323))
- **`/reload-skills`** slash command。([#17744](https://github.com/NousResearch/hermes-agent/pull/17744))
- **`hermes skills list`** 显示 enabled / disabled 状态。([#16129](https://github.com/NousResearch/hermes-agent/pull/16129))
- **`skill_manage` 拒绝写入 pinned skills**。([#17562](https://github.com/NousResearch/hermes-agent/pull/17562))
- **`skill_manage` 可以原地编辑 external_dirs 中的 skills**。([#17512](https://github.com/NousResearch/hermes-agent/pull/17512), [#17289](https://github.com/NousResearch/hermes-agent/pull/17289))
- 修复：`skill_view` 中 inline shell 的渲染。([#15376](https://github.com/NousResearch/hermes-agent/pull/15376))
- 修复：skill index walk 排除 `.archive/`。([#17931](https://github.com/NousResearch/hermes-agent/pull/17931))
- 修复：为 bundled 与 optional skill 生成独立 docs 页面。([#14929](https://github.com/NousResearch/hermes-agent/pull/14929))
- 修复：`google-workspace` 使用共享 HERMES_HOME helper，并把依赖作为 optional extra 发布。([#15405](https://github.com/NousResearch/hermes-agent/pull/15405))
- 修复：生成 skill 页面时自动包裹 ASCII art code blocks。([#16497](https://github.com/NousResearch/hermes-agent/pull/16497))
- 让 agent 面向 Hermes 问题时指向 `hermes-agent` skill 与 docs site。([#16535](https://github.com/NousResearch/hermes-agent/pull/16535))

---

## Core Agent 与架构

### Provider 与模型支持

#### 新 provider

- **GMI Cloud**：与 Arcee、Kilocode、Xiaomi 同级的一等 API-key provider。([#16663](https://github.com/NousResearch/hermes-agent/pull/16663))
- **Azure AI Foundry**：自动检测，完整接入。([#15845](https://github.com/NousResearch/hermes-agent/pull/15845))
- **LM Studio**：从 custom-endpoint alias 升级为一等 provider，支持独立认证、doctor 检查、reasoning transport 与实时 `/models`。([#17102](https://github.com/NousResearch/hermes-agent/pull/17102))
- **MiniMax OAuth**：完整 PKCE browser flow OAuth 集成。([#17524](https://github.com/NousResearch/hermes-agent/pull/17524))
- **Tencent Tokenhub**：新增 provider。([#16960](https://github.com/NousResearch/hermes-agent/pull/16960))

#### 模型目录

- **远程模型目录 manifest**：OpenRouter 与 Nous Portal catalog 从远程 manifest 拉取，新模型无需发版即可出现。([#16033](https://github.com/NousResearch/hermes-agent/pull/16033))
- 新增 `openai/gpt-5.5` 与 `gpt-5.5-pro` 到 OpenRouter 与 Nous Portal。([#15343](https://github.com/NousResearch/hermes-agent/pull/15343))
- 新增 `deepseek-v4-pro` 与 `deepseek-v4-flash`。([#14934](https://github.com/NousResearch/hermes-agent/pull/14934))
- 新增 Alibaba 支持模型 `qwen3.6-plus`。([#16896](https://github.com/NousResearch/hermes-agent/pull/16896))
- setup 时阻止 Gemini free-tier keys，并提示 429 相关说明。([#15100](https://github.com/NousResearch/hermes-agent/pull/15100))

#### 模型配置

- **可配置 `prompt_caching.cache_ttl`**：默认 5 分钟，可选择 1 小时。([#15065](https://github.com/NousResearch/hermes-agent/pull/15065))
- `/fast` 白名单扩展到所有 OpenAI 与 Anthropic 模型。([#16883](https://github.com/NousResearch/hermes-agent/pull/16883))
- `auxiliary.extra_body.reasoning` 会转换到 Codex Responses API。([#17004](https://github.com/NousResearch/hermes-agent/pull/17004))
- 新增 `hermes fallback` 命令，用于管理 fallback providers。([#16052](https://github.com/NousResearch/hermes-agent/pull/16052))

### Agent Loop 与对话

- **原生 multimodal image routing**：按模型 vision capability 路由，而不是 provider 默认值。([#16506](https://github.com/NousResearch/hermes-agent/pull/16506))
- **Delegate `child_timeout_seconds` 默认值提升到 600 秒**。([#14809](https://github.com/NousResearch/hermes-agent/pull/14809))
- **subagent 超时且 0 API calls 时输出 diagnostic dump**。([#15105](https://github.com/NousResearch/hermes-agent/pull/15105))
- **gateway 在 compression/context_length 配置变更时清掉 cached agent**。([#17008](https://github.com/NousResearch/hermes-agent/pull/17008))
- **可选 final replies runtime-metadata footer**。([#17026](https://github.com/NousResearch/hermes-agent/pull/17026))
- `/reload-mcp` 感知：重建 cached agents，并提示 prompt-cache 成本。([#17729](https://github.com/NousResearch/hermes-agent/pull/17729))
- 修复：修正 CamelCase 与 `_tool` suffix tool-call 输出。([#15124](https://github.com/NousResearch/hermes-agent/pull/15124))
- 修复：遇到 `json.JSONDecodeError` 时重试，而不是当成本地 validation error。([#15107](https://github.com/NousResearch/hermes-agent/pull/15107))
- 修复：处理 `tool_call.arguments` 中未转义 control chars。([#15356](https://github.com/NousResearch/hermes-agent/pull/15356))
- 修复：`_copy_reasoning_content_for_api` ordering，隔离跨 provider reasoning。([#15749](https://github.com/NousResearch/hermes-agent/pull/15749))
- 修复：DeepSeek / Kimi `tool_calls` 无条件注入空 `reasoning_content`。([#15762](https://github.com/NousResearch/hermes-agent/pull/15762))
- 修复：assistant turns 上持久化 streamed `reasoning_content`。([#16892](https://github.com/NousResearch/hermes-agent/pull/16892))
- 修复：timeout 时取消 coroutine，让 worker thread 退出；tool failure 输出完整 traceback。([#17428](https://github.com/NousResearch/hermes-agent/pull/17428))
- 修复：隔离 `get_tool_definitions` quiet_mode cache，并去重 LCM 注入。([#17889](https://github.com/NousResearch/hermes-agent/pull/17889))
- 修复：序列化 `execute_code` 发起的并发 `hermes_tools` RPC 调用。([#17894](https://github.com/NousResearch/hermes-agent/pull/17894), [#17902](https://github.com/NousResearch/hermes-agent/pull/17902))
- 修复：把所有 user-injected markers 中的 `[SYSTEM:` 改为 `[IMPORTANT:`，绕开 Azure 内容过滤误报。([#16114](https://github.com/NousResearch/hermes-agent/pull/16114))

### Compression

- **未知错误时先用 main model 重试 summary，再决定失败**。([#16774](https://github.com/NousResearch/hermes-agent/pull/16774))
- **aux model 失败时通知用户，即使 main-model fallback 已恢复**。([#16775](https://github.com/NousResearch/hermes-agent/pull/16775))
- `/compress` 包在 `_busy_command` 中，压缩时阻止输入。([#15388](https://github.com/NousResearch/hermes-agent/pull/15388))
- 修复：aux 绑定 threshold 时预留 system 与 tools headroom。([#15631](https://github.com/NousResearch/hermes-agent/pull/15631))
- 修复：`_find_tail_cut_by_tokens` 中的 multimodal token 估算使用 text-char sum。([#16369](https://github.com/NousResearch/hermes-agent/pull/16369))

### Session、Memory 与 State

- **CJK 搜索使用 trigram FTS5 index，替换 LIKE fallback**。([#16651](https://github.com/NousResearch/hermes-agent/pull/16651))
- **FTS5 索引 `tool_name` 与 `tool_calls`，并带 repair 与 migration**。([#16914](https://github.com/NousResearch/hermes-agent/pull/16914))
- **Checkpoints：启动时自动清理 orphan 与 stale shadow repos**。([#16303](https://github.com/NousResearch/hermes-agent/pull/16303))
- **mid-process session_id rotation 时通知 memory providers**。([#17409](https://github.com/NousResearch/hermes-agent/pull/17409))
- 修复：FTS5 query sanitization 中 quote underscored terms。([#16915](https://github.com/NousResearch/hermes-agent/pull/16915))
- 修复：解决 viking_read 在 file URIs 与 pseudo-summary URIs 上的 500/412。([#17869](https://github.com/NousResearch/hermes-agent/pull/17869))
- 修复：interrupted turns 跳过 external-provider sync。([#15395](https://github.com/NousResearch/hermes-agent/pull/15395))
- 修复：嵌入式 Hindsight async client 干净关闭。([#16209](https://github.com/NousResearch/hermes-agent/pull/16209))
- 修复：gateway 与 CLI 的 `shutdown_memory_provider` 会收到 session transcript。([#16571](https://github.com/NousResearch/hermes-agent/pull/16571))
- 修复：write-origin metadata seam。([#15346](https://github.com/NousResearch/hermes-agent/pull/15346))
- 修复：atomic file writes 时保留 symlinks。([#16980](https://github.com/NousResearch/hermes-agent/pull/16980))
- 重构：完全移除 `flush_memories`。([#15696](https://github.com/NousResearch/hermes-agent/pull/15696))

### Auxiliary models

- 修复：在 UI 中显示 auxiliary failures，之前会静默失败。([#15324](https://github.com/NousResearch/hermes-agent/pull/15324))
- 修复：显示 title-gen auxiliary failures，不再静默丢弃。([#16371](https://github.com/NousResearch/hermes-agent/pull/16371))
- 修复：泛化 unsupported-parameter detector，并加强 `max_tokens` retry。([#15633](https://github.com/NousResearch/hermes-agent/pull/15633))

---

## Messaging Platforms（Gateway）

### 新平台

- **Microsoft Teams（第 19 个平台）**：以插件形式提供，并加入 xdist collision guard。([#17828](https://github.com/NousResearch/hermes-agent/pull/17828))
- **Yuanbao（腾讯元宝，第 18 个平台）**：原生 adapter，支持文本与媒体投递。([#16298](https://github.com/NousResearch/hermes-agent/pull/16298), [#17424](https://github.com/NousResearch/hermes-agent/pull/17424), [#16880](https://github.com/NousResearch/hermes-agent/pull/16880))

### 可插拔 Gateway Platforms

- **Drop-in messaging adapters**：gateway 现在可作为 platforms 的 plugin host。([#17751](https://github.com/NousResearch/hermes-agent/pull/17751))

### Telegram

- **群组与论坛的 chat allowlists**。([#15027](https://github.com/NousResearch/hermes-agent/pull/15027))
- **对 stale preview streams 发送 fresh finals**。([#16261](https://github.com/NousResearch/hermes-agent/pull/16261))
- **Markdown 表格渲染为 row-group bullets，并加入 prompt hint**。([#16997](https://github.com/NousResearch/hermes-agent/pull/16997))
- 在 centralized audio routing 中记录 document fallback。([#17833](https://github.com/NousResearch/hermes-agent/pull/17833))
- 原生多图发送。([#17909](https://github.com/NousResearch/hermes-agent/pull/17909))

### Discord

- **可选 toolsets、ID injection、tool split 与 Feishu 接入**。([#15610](https://github.com/NousResearch/hermes-agent/pull/15610), [#15613](https://github.com/NousResearch/hermes-agent/pull/15613))
- 修复：`limit` 参数在调用 `min()` 前转为 int。([#16319](https://github.com/NousResearch/hermes-agent/pull/16319))

### Slack

- **把所有 gateway commands 注册为原生 slash，和 Discord/Telegram 对齐**。([#16164](https://github.com/NousResearch/hermes-agent/pull/16164))
- **`strict_mention` 配置**：避免 thread 自动参与。([#16193](https://github.com/NousResearch/hermes-agent/pull/16193))
- **`channel_skill_bindings`**：为特定 Slack channel 绑定特定 skills。([#16283](https://github.com/NousResearch/hermes-agent/pull/16283))

### Signal

- **原生 formatting**：markdown 转 bodyRanges、reply quotes 与 reactions。([#17417](https://github.com/NousResearch/hermes-agent/pull/17417))
- 原生多图发送。([#17909](https://github.com/NousResearch/hermes-agent/pull/17909))

### Feishu / Mattermost / Email / Signal

- 全部参与 **原生多图发送**。([#17909](https://github.com/NousResearch/hermes-agent/pull/17909))

### Gateway Core

- **集中化 audio routing，支持 FLAC 与 Telegram doc fallback**。([#17833](https://github.com/NousResearch/hermes-agent/pull/17833))
- **原生多图发送**：覆盖 Telegram、Discord、Slack、Mattermost、Email、Signal。([#17909](https://github.com/NousResearch/hermes-agent/pull/17909))
- **hygiene hard message limit 可配置**。([#17000](https://github.com/NousResearch/hermes-agent/pull/17000))
- **可选 final replies runtime-metadata footer**。([#17026](https://github.com/NousResearch/hermes-agent/pull/17026))
- **`pre_gateway_dispatch` hook**：plugins 可在 dispatch 前拦截。([#15050](https://github.com/NousResearch/hermes-agent/pull/15050))
- **`pre_approval_request` / `post_approval_response` hooks**。([#16776](https://github.com/NousResearch/hermes-agent/pull/16776))
- 修复：timeouts，保护 `load_config()` 调用不受 runtime exceptions 影响。([#16318](https://github.com/NousResearch/hermes-agent/pull/16318))
- 修复：支持通过 registry 传 handler tools。([#15613](https://github.com/NousResearch/hermes-agent/pull/15613))

---

## Tool System

### Plugin-first 架构

- **可插拔 gateway platforms**：platforms 可通过 plugins 发布。([#17751](https://github.com/NousResearch/hermes-agent/pull/17751))
- **Microsoft Teams 作为第一个插件交付的平台**。([#17828](https://github.com/NousResearch/hermes-agent/pull/17828))
- **`pre_gateway_dispatch` hook**。([#15050](https://github.com/NousResearch/hermes-agent/pull/15050))
- **`pre_approval_request` 与 `post_approval_response` hooks**。([#16776](https://github.com/NousResearch/hermes-agent/pull/16776))
- **`post_tool_call` 增加 `duration_ms`**。([#15429](https://github.com/NousResearch/hermes-agent/pull/15429))
- **内置 plugins**：Spotify、Google Meet、Langfuse observability、hermes-achievements。([#15174](https://github.com/NousResearch/hermes-agent/pull/15174), [#16364](https://github.com/NousResearch/hermes-agent/pull/16364), [#16917](https://github.com/NousResearch/hermes-agent/pull/16917), [#17754](https://github.com/NousResearch/hermes-agent/pull/17754))
- **内置 dashboard pages 的 page-scoped plugin slots**。([#15658](https://github.com/NousResearch/hermes-agent/pull/15658))
- **NixOS module 的 declarative plugin installation**。([#15953](https://github.com/NousResearch/hermes-agent/pull/15953))

### Browser

- **CDP supervisor**：dialog detection 与 response、cross-origin iframe eval。([#14540](https://github.com/NousResearch/hermes-agent/pull/14540))
- **为 LAN / localhost URLs 自动启动本地 Chromium**，前提是配置了 cloud provider。([#16136](https://github.com/NousResearch/hermes-agent/pull/16136))

### Execute code / Terminal

- **Vercel Sandbox backend**：可用于 `execute_code` / terminal。([#17445](https://github.com/NousResearch/hermes-agent/pull/17445))
- **把 subagent `task_id`s 合并到 shared container**。([#16177](https://github.com/NousResearch/hermes-agent/pull/16177))
- **Docker 以 host user 运行 container**，避免 bind mounts 被 root 拥有。([#17305](https://github.com/NousResearch/hermes-agent/pull/17305))
- 修复：安全 quote `~/` 子路径中的 wrapped `cd` commands。([#15394](https://github.com/NousResearch/hermes-agent/pull/15394))
- 修复：`LocalEnvironment._update_cwd` 中关闭 file descriptor。([#17300](https://github.com/NousResearch/hermes-agent/pull/17300))
- 修复：SSH，防止 tar 覆盖远端 home dir 权限。([#17898](https://github.com/NousResearch/hermes-agent/pull/17898), [#17867](https://github.com/NousResearch/hermes-agent/pull/17867))

### Image generation

- 参见 Provider 部分；本次窗口没有新增 image providers。

### TTS / Voice

- **`tts.providers.<name>` 下的可插拔 TTS provider registry**。([#17843](https://github.com/NousResearch/hermes-agent/pull/17843))
- **Piper 作为原生本地 TTS provider**。([#17885](https://github.com/NousResearch/hermes-agent/pull/17885))
- **TUI 中的 voice mode CLI parity**：VAD loop、TTS 与 crash forensics。([#14810](https://github.com/NousResearch/hermes-agent/pull/14810))
- 修复：vision cache dir 使用 HERMES_HOME，而不是 cwd。([#17719](https://github.com/NousResearch/hermes-agent/pull/17719))

### Cron

- **cron platform 遵循 `hermes tools` 配置**。([#14798](https://github.com/NousResearch/hermes-agent/pull/14798))
- **per-job `workdir`**：让 cron run 感知项目目录。([#15110](https://github.com/NousResearch/hermes-agent/pull/15110))
- **`context_from` 字段**：串联 cron job 输出。([#15606](https://github.com/NousResearch/hermes-agent/pull/15606))
- 修复：`croniter` 升级为 core dependency。([#17577](https://github.com/NousResearch/hermes-agent/pull/17577))

### Web search

- **为 `web_search` 暴露 `limit` 参数**。([#16934](https://github.com/NousResearch/hermes-agent/pull/16934))

### Maps

- 修复：timezone UTC offset output 包含 seconds。([#16300](https://github.com/NousResearch/hermes-agent/pull/16300))

### Approvals

- **针对不可恢复命令的 hardline blocklist**。([#15878](https://github.com/NousResearch/hermes-agent/pull/15878))
- 性能：预编译 DANGEROUS_PATTERNS 与 HARDLINE_PATTERNS。([#17206](https://github.com/NousResearch/hermes-agent/pull/17206))

### ACP

- **声明并转发 image prompts**。([#18030](https://github.com/NousResearch/hermes-agent/pull/18030))

### API Server

- **POST `/v1/runs/{run_id}/stop`**。([#15842](https://github.com/NousResearch/hermes-agent/pull/15842))
- **为外部 UI 暴露 run status**。([#17458](https://github.com/NousResearch/hermes-agent/pull/17458))

### Nix

- **NixOS module 的 declarative plugin installation**。([#15953](https://github.com/NousResearch/hermes-agent/pull/15953))
- 修复：fix-lockfiles 使用 `--rebuild`，绕过 cached FOD store paths。([#15444](https://github.com/NousResearch/hermes-agent/pull/15444))
- 修复：`extraPackages` 现在通过 per-user profile 真正生效。([#17047](https://github.com/NousResearch/hermes-agent/pull/17047))
- 修复：刷新 web npm-deps hash，让 main builds 不再受阻。([#17174](https://github.com/NousResearch/hermes-agent/pull/17174))
- 修复：用 Cachix 替换 magic-nix-cache。([#17928](https://github.com/NousResearch/hermes-agent/pull/17928))

---

## TUI

### 新功能

- **LaTeX 渲染**。([#17175](https://github.com/NousResearch/hermes-agent/pull/17175))
- **`/reload` `.env` 热加载**：从 classic CLI 移植。([#17286](https://github.com/NousResearch/hermes-agent/pull/17286))
- **可插拔 busy-indicator 样式**。([#17150](https://github.com/NousResearch/hermes-agent/pull/17150))
- **可选的最近 session 自动恢复**。([#17130](https://github.com/NousResearch/hermes-agent/pull/17130))
- **更完整的浅色终端自动检测**：`HERMES_TUI_THEME` 与 background hex。([#17113](https://github.com/NousResearch/hermes-agent/pull/17113))
- **在 `/resume` picker 中按 `d` 删除 sessions**。([#17668](https://github.com/NousResearch/hermes-agent/pull/17668))
- **修改 mouse wheel 时逐行滚动**。([#17669](https://github.com/NousResearch/hermes-agent/pull/17669))
- **编辑时用 ctrl-x 删除 queued message，用 esc 取消**。([#16707](https://github.com/NousResearch/hermes-agent/pull/16707))
- **details accordion 支持 per-section visibility**。([#14968](https://github.com/NousResearch/hermes-agent/pull/14968))
- **Voice mode CLI parity**：VAD loop、TTS 与 crash forensics。([#14810](https://github.com/NousResearch/hermes-agent/pull/14810))
- **把 contextual first-touch hints 移植到 TUI**：`/busy`、`/verbose`。([#16054](https://github.com/NousResearch/hermes-agent/pull/16054))
- **输入框中按 `?` 打开 mini help menu**。([#18043](https://github.com/NousResearch/hermes-agent/pull/18043))

### 修复

- 修复：主动关闭 ConPTY mouse，并提供 `/mouse` toggle command，解决 WSL2 ghost-mouse。([#15488](https://github.com/NousResearch/hermes-agent/pull/15488))
- 修复：恢复 skills search RPC。([#15870](https://github.com/NousResearch/hermes-agent/pull/15870))
- 性能：缓存 yoga flex re-pass 中的 text measurements。([#14818](https://github.com/NousResearch/hermes-agent/pull/14818))
- 性能：稳定长 session scrolling。([#15926](https://github.com/NousResearch/hermes-agent/pull/15926))
- 性能：lazy seed virtual history heights。([#16523](https://github.com/NousResearch/hermes-agent/pull/16523))
- 性能：通过 lazy agent init 将可见 cold start 减少约 57%。([#17190](https://github.com/NousResearch/hermes-agent/pull/17190))

---

## CLI 与用户体验

### 新命令

- **`hermes -z <prompt>`**：非交互式一次性模式。([#15702](https://github.com/NousResearch/hermes-agent/pull/15702))
- **`hermes -z` 支持 `--model` / `--provider` / `HERMES_INFERENCE_MODEL`**。([#15704](https://github.com/NousResearch/hermes-agent/pull/15704))
- **`hermes update --check`**：更新前检查 flag。([#15841](https://github.com/NousResearch/hermes-agent/pull/15841))
- **`hermes fallback`**：管理 fallback providers。([#16052](https://github.com/NousResearch/hermes-agent/pull/16052))
- **`/busy`** slash command，用于 busy input mode。([#15382](https://github.com/NousResearch/hermes-agent/pull/15382))
- **`/busy` input mode 新增 `steer` 作为第三个选项**。([#16279](https://github.com/NousResearch/hermes-agent/pull/16279))
- **`/btw` 作为 `/background` alias**。([#16053](https://github.com/NousResearch/hermes-agent/pull/16053))
- **`/reload-skills`** slash command。([#17744](https://github.com/NousResearch/hermes-agent/pull/17744))
- **在 agent-running placeholder 中展示 `/queue`、`/bg`、`/steer`**。([#16118](https://github.com/NousResearch/hermes-agent/pull/16118))

### Setup / onboarding

- **已有安装自动重新配置**。([#15879](https://github.com/NousResearch/hermes-agent/pull/15879))
- **`/busy` 与 `/verbose` 的 contextual first-touch hints**。([#16046](https://github.com/NousResearch/hermes-agent/pull/16046))
- **来自 4 月 30 日 tip-of-the-day 的成本节省建议**。([#17841](https://github.com/NousResearch/hermes-agent/pull/17841))
- **启动 banner title 链接到最新 GitHub Release**。([#14945](https://github.com/NousResearch/hermes-agent/pull/14945))

### Update / backup

- **`git pull` 前 snapshot pairing data**。([#16383](https://github.com/NousResearch/hermes-agent/pull/16383))
- **`hermes update` 前自动备份 HERMES_HOME**：可选，默认关闭。([#16539](https://github.com/NousResearch/hermes-agent/pull/16539), [#16566](https://github.com/NousResearch/hermes-agent/pull/16566))
- **backups 排除 `checkpoints/`**。([#16572](https://github.com/NousResearch/hermes-agent/pull/16572))
- **backups 排除 SQLite WAL/SHM/journal sidecars**。([#16576](https://github.com/NousResearch/hermes-agent/pull/16576))
- **Linux root installs 的 installer FHS layout**。([#15608](https://github.com/NousResearch/hermes-agent/pull/15608))
- 修复：kill stale dashboards，而不是只 warning。([#17832](https://github.com/NousResearch/hermes-agent/pull/17832))
- 修复：在 nix-built hermes 上显示正确 update status。([#17550](https://github.com/NousResearch/hermes-agent/pull/17550))

### Slash-command housekeeping

- 重构：移除 `/provider`、`/plan` handler，并清理 slash registry。([#15047](https://github.com/NousResearch/hermes-agent/pull/15047))
- 重构：移除 `persist_session` plumbing，并修复 `/btw` mid-turn bypass。([#16075](https://github.com/NousResearch/hermes-agent/pull/16075))

### OpenClaw migration（给从 OpenClaw 迁移过来的用户）

- **强化 OpenClaw import**：先生成 plan 再 apply，加入 redaction 与迁移前备份。([#16911](https://github.com/NousResearch/hermes-agent/pull/16911))
- 修复：保留大小写的品牌名改写，并展示一次性 `~/.openclaw` residue banner。([#16327](https://github.com/NousResearch/hermes-agent/pull/16327))
- 修复：从 `agents.defaults.workspace` 解析 `openclaw` workspace files。([#16879](https://github.com/NousResearch/hermes-agent/pull/16879))
- 修复：根据真实 OpenClaw catalog schema 解析 model aliases。([#16977](https://github.com/NousResearch/hermes-agent/pull/16977))

---

## Web Dashboard

- **Models tab**：丰富的 per-model analytics。([#17745](https://github.com/NousResearch/hermes-agent/pull/17745))
- **从 Models 页面配置 main 与 auxiliary models**。([#17802](https://github.com/NousResearch/hermes-agent/pull/17802))
- **Dashboard Chat tab**：xterm.js 与 JSON-RPC sidecar。([#14890](https://github.com/NousResearch/hermes-agent/pull/14890))
- **Dashboard layout refresh**。([#14899](https://github.com/NousResearch/hermes-agent/pull/14899))
- **dashboard CLI 增加 `--stop` 与 `--status` flags**。([#17840](https://github.com/NousResearch/hermes-agent/pull/17840))
- **内置页面支持 page-scoped plugin slots**。([#15658](https://github.com/NousResearch/hermes-agent/pull/15658))
- 修复：把所有 buttons 替换为 design system buttons。([#17007](https://github.com/NousResearch/hermes-agent/pull/17007))

---

## Performance

- **TUI 可见 cold start 减少约 57%**：通过 lazy agent init。([#17190](https://github.com/NousResearch/hermes-agent/pull/17190))
- **Lazy-import OpenAI、Anthropic、Firecrawl、account_usage**。([#17046](https://github.com/NousResearch/hermes-agent/pull/17046))
- **mtime-cache `load_config()` 与 `read_raw_config()`**。([#17041](https://github.com/NousResearch/hermes-agent/pull/17041))
- **Memoize `get_tool_definitions()`，并对 `check_fn` 结果做 TTL-cache**。([#17098](https://github.com/NousResearch/hermes-agent/pull/17098))
- **预编译 DANGEROUS_PATTERNS 与 HARDLINE_PATTERNS**。([#17206](https://github.com/NousResearch/hermes-agent/pull/17206))
- **缓存 yoga flex re-pass 中的 Ink text measurements**。([#14818](https://github.com/NousResearch/hermes-agent/pull/14818))
- **稳定 long-session scrolling**。([#15926](https://github.com/NousResearch/hermes-agent/pull/15926))
- **Lazy seed virtual history heights**。([#16523](https://github.com/NousResearch/hermes-agent/pull/16523))

---

## Security 与 Reliability

- **默认关闭 secret redaction**：避免 fake-key 替换破坏 patches 或 API payloads。需要时通过 `redaction.enabled: true` 开启。([#16794](https://github.com/NousResearch/hermes-agent/pull/16794))
- **把 user-injected markers 中的 `[SYSTEM:` 改为 `[IMPORTANT:`**，避开 Azure content filter。([#16114](https://github.com/NousResearch/hermes-agent/pull/16114))
- **不可恢复命令 hardline blocklist**。([#15878](https://github.com/NousResearch/hermes-agent/pull/15878))
- **Canonical `mask_secret` helper；修复 status.py DIM drift**。([#17207](https://github.com/NousResearch/hermes-agent/pull/17207))
- **按真实 timer 清理过期 paste.rs uploads**。([#16431](https://github.com/NousResearch/hermes-agent/pull/16431))
- **atomic file writes 时保留 symlinks**。([#16980](https://github.com/NousResearch/hermes-agent/pull/16980))
- **通过打开 `/dev/tty` 来 probe，而不是只检查路径是否存在**。([#17024](https://github.com/NousResearch/hermes-agent/pull/17024))

---

## 重要 Bug 修复

本窗口包含 360 个 `fix:` PR。这里列出跨 stack 的代表项：

- **后台 review fork 继承父进程实时运行配置**：provider、model、creds 现在会正确传递。([#16099](https://github.com/NousResearch/hermes-agent/pull/16099))
- **Hindsight 支持 `HINDSIGHT_TIMEOUT` 环境变量配置**。([#15077](https://github.com/NousResearch/hermes-agent/pull/15077))
- **Tools：normalize numeric entries，并在 `_save_platform_tools` 中清理 stale `no_mcp`**。([#15607](https://github.com/NousResearch/hermes-agent/pull/15607))
- **MCP：把 input schemas 中的 `definitions` refs 改写到 `$defs`**，避免 provider-side 400。
- **Azure content filter 兼容性**：重命名 `[SYSTEM:` markers，减少误报。([#16114](https://github.com/NousResearch/hermes-agent/pull/16114))
- **Vision cache 使用 HERMES_HOME，而不是 cwd**。([#17719](https://github.com/NousResearch/hermes-agent/pull/17719))
- **FTS5 search**：索引 tool_name 与 tool_calls，并加入 repair 和 migration。([#16914](https://github.com/NousResearch/hermes-agent/pull/16914))
- **assistant turns 上持久化 streaming reasoning**。([#16892](https://github.com/NousResearch/hermes-agent/pull/16892))
- **序列化 execute_code 并发 RPC**。([#17894](https://github.com/NousResearch/hermes-agent/pull/17894), [#17902](https://github.com/NousResearch/hermes-agent/pull/17902))
- **后台 reviewer 限制为 memory 与 skills toolsets**，不再意外访问 web 或 shell。([#16569](https://github.com/NousResearch/hermes-agent/pull/16569))
- **Compression recovery**：失败前先用 main 重试；aux 失败时通知用户。([#16774](https://github.com/NousResearch/hermes-agent/pull/16774), [#16775](https://github.com/NousResearch/hermes-agent/pull/16775))
- **`croniter` 升级为 core dependency**。([#17577](https://github.com/NousResearch/hermes-agent/pull/17577))
- **Discord tool `limit` 参数在 `min()` 前转为 int**。([#16319](https://github.com/NousResearch/hermes-agent/pull/16319))
- **元宝消息平台入口修复**。([#16880](https://github.com/NousResearch/hermes-agent/pull/16880))
- **ACP 声明并转发 image prompts**。([#18030](https://github.com/NousResearch/hermes-agent/pull/18030))
- **DeepSeek / Kimi 跨 provider reasoning_content 隔离**。([#15749](https://github.com/NousResearch/hermes-agent/pull/15749), [#15762](https://github.com/NousResearch/hermes-agent/pull/15762))
- **保留 DeepSeek v4 与 Kimi/Moonshot thinking 的 reasoning_content replay**。([#18045](https://github.com/NousResearch/hermes-agent/pull/18045))

绝大多数 360 个修复集中在 streaming、compression、tool-calling 路径，覆盖 DeepSeek、Kimi、Moonshot、GLM、Qwen、MiniMax、Gemini、Anthropic、OpenAI 等 provider，同时也包含 TUI polish 与 gateway 平台边缘情况。

---

## Testing 与 CI

- 保持 `scripts/run_tests.sh` 的 hermetic test parity。
- **Microsoft Teams xdist collision guard**：避免 Teams platform tests 并行运行时 worker 冲突。([#17828](https://github.com/NousResearch/hermes-agent/pull/17828))
- Chore：移除未使用 imports 与 dead locals（ruff F401、F841）。([#17010](https://github.com/NousResearch/hermes-agent/pull/17010))

---

## Documentation

- **新增 Curator feature page**。([#17563](https://github.com/NousResearch/hermes-agent/pull/17563))
- **记录 pin 也会阻止 `skill_manage` 写入**。([#17578](https://github.com/NousResearch/hermes-agent/pull/17578))
- **在 features、reference、guide 与 `hermes-agent` skill 中记录 direct-URL skill install**。([#16355](https://github.com/NousResearch/hermes-agent/pull/16355))
- **Hooks tutorial：构建 BOOT.md startup checklist**，替代已移除的 built-in hook。([#17202](https://github.com/NousResearch/hermes-agent/pull/17202))
- **ComfyUI docs：先询问 local 或 cloud，再做 hardware check**。([#17612](https://github.com/NousResearch/hermes-agent/pull/17612))
- **Obliteratus skill：在 SKILL.md 中链接 YouTube video guide**。([#15808](https://github.com/NousResearch/hermes-agent/pull/15808))
- 为 bundled 与 optional skills 生成 per-skill docs pages；ASCII art code blocks 自动包裹。([#14929](https://github.com/NousResearch/hermes-agent/pull/14929), [#16497](https://github.com/NousResearch/hermes-agent/pull/16497))

---

## Removed / Reverted

- **Kanban multi-profile collaboration board**：在 #16081 中进入，随后在 [#16098](https://github.com/NousResearch/hermes-agent/pull/16098) 中 revert，原因是设计仍在调整。
- **computer-use cua-driver**：3 个准备 PR 进入后，在 [#16927](https://github.com/NousResearch/hermes-agent/pull/16927) 中 revert。
- **BOOT.md built-in hook** 被移除；hooks tutorial（[#17202](https://github.com/NousResearch/hermes-agent/pull/17202)）展示了如何用 shell hook 自行搭建同类工作流。
- **移除 `/provider` 与 `/plan` slash commands**。([#15047](https://github.com/NousResearch/hermes-agent/pull/15047))
- **完全移除 `flush_memories`**。([#15696](https://github.com/NousResearch/hermes-agent/pull/15696))

---

## Contributors

### Core

- **@teknium1** (Teknium)

### Top Community Contributors（按 v0.11.0 以来的已合并 PR 数量）

- **@OutThisLife** (Brooklyn)：52 PRs · TUI，包括浅色终端检测、可插拔 busy 样式、auto-resume、从 /resume 删除 session、mouse-wheel scrolling、xterm.js dashboard Chat tab、cold-start 优化、accordion polish
- **@kshitijk4poor**：12 PRs · LM Studio 一等 provider、Vercel Sandbox backend、GMI Cloud salvage、默认内置 touchdesigner-mcp，以及多项 tool-call / reasoning 修复
- **@helix4u**：10 PRs · MCP schema robustness 与多项稳定性修复
- **@alt-glitch**：8 PRs · trigram FTS5 CJK search、declarative Nix plugin install、matrix/feishu hints 与修复
- **@ethernet8023**：4 PRs
- **@austinpickett**：4 PRs · TUI LaTeX rendering、dashboard layout refresh
- **@benbarclay**：3 PRs · Docker run-as-host-user，避免 bind mounts 被 root 拥有
- **@vominh1919**：2 PRs
- **@stephenschoettler**：2 PRs
- **@kevin-ho**：ConPTY mouse-injection fix (#15488)
- **@Zjianru**：cross-provider reasoning_content isolation 与 DeepSeek/Kimi empty-reasoning injection (#15749, #15762)
- **@web3blind**：Telegram groups 与 forums 的 chat allowlists (#15027)
- **@SHL0MS**：9 篇新的 TouchDesigner-MCP reference docs (#16768)
- **@0xDevNinja**：curator `restore_skill` nested-archive fix (#17951)
- **@y0shua1ee**：curator `use` activity fix (#17953)

### 其他贡献者

包括 **@isaachuangGMICLOUD**（GMI Cloud）的 salvaged 或 co-authored 工作、各 salvage 链条原作者的早期 upstream PR，以及大量一次性修复、文档改进和 skill contributions。

### All Contributors（按字母排序，不含 @teknium1）

@0xbyt4, @0xharryriddle, @0xDevNinja, @0z1-ghb, @5park1e, @A-FdL-Prog, @aj-nt, @akhater, @alblez, @alexg0bot,
@alexzhu0, @AllardQuek, @alt-glitch, @amanning3390, @amanuel2, @AndreKurait, @andrewhosf, @Andy283, @andyylin,
@angel12, @AntAISecurityLab, @ash, @austinpickett, @badgerbees, @BadTechBandit, @Bartok9, @beenherebefore,
@beesrsj2500, @BeliefanX, @benbarclay, @benjaminsehl, @BlackishGreen33, @bloodcarter, @BlueBirdBack,
@briandevans, @brooklynnicholson, @bsgdigital, @buray, @bwjoke, @camaragon, @cdanis, @cgarwood82,
@charles-brooks, @chen1749144759, @chengoak, @ching-kaching, @Contentment003111, @crayfish-ai, @CruxExperts,
@cyclingwithelephants, @dandaka, @danklynn, @ddupont808, @dhabibi, @difujia, @dimitrovi, @dlkakbs,
@dontcallmejames, @EKKOLearnAI, @emozilla, @ericnicolaides, @Erosika, @ethernet8023, @exiao, @Feranmi10,
@flobo3, @foxion37, @georgeglessner, @georgex8001, @ghostmfr, @H-Ali13381, @HangGlidersRule, @harryplusplus,
@haru398801, @heathley, @hejuntt1014, @hekaru-agent, @helix4u, @Heltman, @HenkDz, @heyitsaamir, @hharry11,
@hhhonzik, @hhuang91, @HiddenPuppy, @htsh, @iamagenius00, @in-liberty420, @innocarpe, @irispillars, @iRonin,
@isaachuangGMICLOUD, @Ito-69, @j3ffffff, @jackjin1997, @jakubkrcmar, @Jason2031, @JayGwod, @jerome-benoit,
@johnncenae, @Kailigithub, @keiravoss94, @kevin-ho, @knockyai, @konsisumer, @kshitijk4poor, @kunlabs, @l0hde,
@Leihb, @leoneparise, @LeonSGP43, @liizfq, @liuhao1024, @loongzhao, @lsdsjy, @luyao618, @ma-pony, @Magaav,
@MagicRay1217, @math0r-be, @MattMaximo, @maxims-oss, @MaxyMoos, @maymuneth, @mcndjxlefnd, @memosr,
@MestreY0d4-Uninter, @mewwts, @Mirac1eSky, @MorAlekss, @mrhwick, @mrunmayee17, @mssteuer, @Nanako0129,
@nazirulhafiy, @Nerijusas, @Nicecsh, @nicoloboschi, @nightq, @ningfangbin, @octo-patch, @Octopus,
@OutThisLife, @Paperclip, @pein892, @perlowja, @prasadus92, @qike-ms, @qiyin-code, @Readon, @ReginaldasR,
@revaraver, @rfilgueiras, @rmoen, @romanornr, @rugvedS07, @rylena, @samrusani, @Sanjays2402, @sasha-id,
@Satoshi-agi, @scheidti, @scotttrinh, @season179, @SeeYangZhi, @sgaofen, @shamork, @shannonsands, @SHL0MS,
@simbam99, @Societus, @socrates1024, @Sonoyunchu, @sprmn24, @stephenschoettler, @tangyuanjc, @TechPrototyper,
@tekgnosis-net, @ThomassJonax, @tmimmanuel, @tochukwuada, @Tosko4, @Tranquil-Flow, @twozle, @txbxxx,
@UgwujaGeorge, @Versun, @vlwkaos, @voidborne-d, @vominh1919, @Wang-tianhao, @Wangshengyang2004, @web3blind,
@westers, @Wysie, @xandersbell, @xiahu88988, @XieNBi, @xinbenlv, @xnbi, @y0shua1ee, @yatesjalex, @yes999zc,
@yeyitech, @Yoimex, @YueLich, @Yukipukii1, @zhiyanliu, @zicochaos, @Zjianru, @zkl2333, @zons-zhaozhy,
@ztexydt-cqh.

另外还有：@Siddharth Balyan, @YuShu.

---

**完整 Changelog**：[v2026.4.23...v2026.4.30](https://github.com/NousResearch/hermes-agent/compare/v2026.4.23...v2026.4.30)
