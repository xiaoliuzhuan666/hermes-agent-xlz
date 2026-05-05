---
sidebar_position: 12
title: "Kanban（多代理看板）"
description: "基于 SQLite 的持久任务看板，用来协调多个 Hermes profiles"
---

# Kanban：多代理 Profile 协作

> **想先看教程？** 阅读 [Kanban tutorial](./kanban-tutorial)。教程用四个用户故事讲清楚典型场景：solo dev、fleet farming、带 retry 的角色流水线、circuit breaker，并配有 dashboard 截图。本页是参考文档，tutorial 更偏叙事说明。

Hermes Kanban 是一个持久任务看板，所有 Hermes profiles 共享使用。它让多个具名 agents 可以协同处理工作，不需要依赖脆弱的进程内 subagent 群。每个任务都是 `~/.hermes/kanban.db` 里的一行；每次移交都是任何人都能读写的一行记录；每个 worker 都是一个完整的 OS process，有自己的身份。

它覆盖的是 `delegate_task` 不适合处理的工作形态：

- **研究分流**：多个 researcher 并行工作，再交给 analyst 与 writer，过程中可有人参与。
- **计划任务运维**：每天定时生成简报，并在数周内形成连续 journal。
- **数字分身**：持久的具名 assistants，例如 `inbox-triage`、`ops-review`，可以长期积累 memory。
- **工程流水线**：拆分任务、并行 worktree 实现、review、迭代、提交 PR。
- **批量对象管理**：一个 specialist 管理 N 个对象，例如 50 个社媒账号或 12 个监控服务。

完整设计理由、与 Cline Kanban / Paperclip / NanoClaw / Google Gemini Enterprise 的对比，以及 8 种标准协作模式，见仓库中的 `docs/hermes-kanban-v1-spec.pdf`。

## Kanban 与 `delegate_task`

它们看起来相似，但不是同一个基础能力。

| 维度 | `delegate_task` | Kanban |
|---|---|---|
| 形态 | RPC 调用（fork 到 join） | 持久消息队列 + 状态机 |
| 父 agent | 阻塞等待 child 返回 | `create` 后即可继续 |
| Child 身份 | 匿名 subagent | 带持久 memory 的具名 profile |
| 可恢复性 | 无，失败就是失败 | block、unblock、re-run；crash 后可 reclaim |
| 人参与 | 不支持 | 随时 comment / unblock |
| 单任务 agents 数量 | 一次调用等于一个 subagent | 任务生命周期内可有 N 个 agents，包括 retry、review、follow-up |
| 审计记录 | context compression 后会丢失 | 永久保存在 SQLite 行中 |
| 协调方式 | 层级式，caller 到 callee | 对等式，任何 profile 都能读写任务 |

**一句话区分：** `delegate_task` 是函数调用；Kanban 是工作队列，每次移交都是任意 profile 或人都能看到和编辑的一行记录。

**适合使用 `delegate_task` 的情况：** 父 agent 需要一个短 reasoning 答案才能继续；没有人参与；结果直接进入父 agent 的上下文。

**适合使用 Kanban 的情况：** 工作跨越 agent 边界；需要跨重启保留状态；可能需要人输入；可能由不同角色接手；或者事后需要查找记录。

二者可以共存：kanban worker 在处理任务时，也可以在内部调用 `delegate_task`。

## 核心概念

- **Task**：一行任务记录，包含 title、可选 body、一个 assignee（profile 名称）、status（`triage | todo | ready | running | blocked | done | archived`）、可选 tenant namespace、可选 idempotency key（用于自动化重试时去重）。
- **Link**：`task_links` 行，记录 parent 到 child 的依赖。dispatcher 会在所有 parents 都 `done` 后，将任务从 `todo` 推进到 `ready`。
- **Comment**：agents 之间的通信协议。Agents 和 humans 都可以追加 comments；worker 每次被重新启动时，都会把完整 comment thread 作为上下文的一部分读取。
- **Workspace**：worker 操作的目录。支持三种：
  - `scratch`（默认）：在 `~/.hermes/kanban/workspaces/<id>/` 下创建新的临时目录。
  - `dir:<path>`：已有的共享目录，例如 Obsidian vault、mail ops dir、per-account folder。**必须是绝对路径。** `dir:../tenants/foo/` 这类相对路径会在 dispatch 阶段被拒绝，因为它会取决于 dispatcher 当时的 CWD，含义不明确，也容易形成 confused-deputy 风险。除此之外，该路径被视为可信；这是你的机器、你的文件系统，worker 以你的 uid 运行。Kanban 按单机可信本地用户模型设计。
  - `worktree`：用于 coding tasks 的 git worktree，位于 `.worktrees/<id>/` 下。worker 侧的 `git worktree add` 会创建它。
- **Dispatcher**：一个长期运行的 loop，默认每 60 秒执行一次：reclaim stale claims、reclaim crashed workers（PID 消失但 TTL 还没过期）、promote ready tasks、原子 claim、启动 assigned profiles。默认运行在 **gateway 内部**（`kanban.dispatch_in_gateway: true`）。同一个 task 连续约 5 次 spawn failure 后，dispatcher 会自动将它 block，并把最后一次错误作为 reason，避免缺 profile、workspace 无法 mount 等任务一直反复失败。
- **Tenant**：可选字符串 namespace。一个 specialist fleet 可以服务多个业务，例如 `--tenant business-a`，通过 workspace path 和 memory key prefix 做数据分隔。

## 快速开始

```bash
# 1. 创建看板
hermes kanban init

# 2. 启动 gateway（内置 dispatcher）
hermes gateway start

# 3. 创建任务
hermes kanban create "research AI funding landscape" --assignee researcher

# 4. 实时查看活动
hermes kanban watch

# 5. 查看看板
hermes kanban list
hermes kanban stats
```

### Gateway 内置 dispatcher（默认）

dispatcher 运行在 gateway process 内。不需要安装额外服务，也不需要单独管理进程。只要 gateway 在运行，ready tasks 就会在下一次 tick 被取走，默认间隔 60 秒。

```yaml
# config.yaml
kanban:
  dispatch_in_gateway: true        # 默认
  dispatch_interval_seconds: 60    # 默认
```

调试时可以通过 `HERMES_KANBAN_DISPATCH_IN_GATEWAY=0` 临时覆盖配置。标准 gateway 监督方式仍然适用：可以直接运行 `hermes gateway start`，也可以把 gateway 配成 systemd user unit（见 gateway docs）。没有运行 gateway 时，`ready` tasks 会停在原处，直到 gateway 启动；`hermes kanban create` 会在创建时提示这一点。

单独运行 `hermes kanban daemon` 已经 **deprecated**；应使用 gateway。如果真的无法运行 gateway（例如 headless host policy 禁止长期服务），`--force` 这个临时入口会让旧的 standalone daemon 在一个 release cycle 内继续可用。但同时用 gateway 内置 dispatcher 和 standalone daemon 访问同一个 `kanban.db` 会造成 claim races，不受支持。

### 幂等创建（用于自动化 / webhooks）

```bash
# 第一次调用会创建任务。之后使用同一个 key 调用，
# 会返回已有 task id，而不是创建重复任务。
hermes kanban create "nightly ops review" \
    --assignee ops \
    --idempotency-key "nightly-ops-$(date -u +%Y-%m-%d)" \
    --json
```

### 批量 CLI verbs

所有 lifecycle verbs 都接受多个 ids，方便一次处理一组任务：

```bash
hermes kanban complete t_abc t_def t_hij --result "batch wrap"
hermes kanban archive  t_abc t_def t_hij
hermes kanban unblock  t_abc t_def
hermes kanban block    t_abc "need input" --ids t_def t_hij
```

## Workers 如何与看板交互

dispatcher 启动 worker 时，会在 child env 中设置 `HERMES_KANBAN_TASK`。这个环境变量会打开专用的 **kanban toolset**。这 7 个工具不会出现在普通 agent schema 中：

| Tool | 作用 |
|---|---|
| `kanban_show` | 读取当前任务，包括 title、body、prior attempts、parent handoffs、comments、完整 `worker_context`。默认使用 env 中的 task id。 |
| `kanban_complete` | 用 `summary` 与 `metadata` 形成结构化移交并完成任务。 |
| `kanban_block` | 请求人输入，将任务转为 blocked。 |
| `kanban_heartbeat` | 长任务中报告存活状态。 |
| `kanban_comment` | 向 task thread 追加 comment。 |
| `kanban_create` | orchestrator 用来创建 child tasks。 |
| `kanban_link` | orchestrator 用来补充 dependency edges。 |

**为什么用 tools，而不是让 worker 自己 shell 到 `hermes kanban`？** 有三个原因：

1. **Backend portability**：如果 worker 的 terminal tool 指向远程 backend（Docker / Modal / Singularity / SSH），`hermes kanban complete` 会在 container 内运行，而那里可能没有安装 `hermes`，也没有 mount DB。kanban tools 运行在 agent 自己的 Python process 里，无论 terminal backend 是什么，都能访问 `~/.hermes/kanban.db`。
2. **避免 shell quoting 脆弱性**：把 `--metadata '{"files": [...]}'` 经过 shlex 和 argparse 传递，很容易出错。结构化 tool args 不需要这样处理。
3. **错误更好处理**：tool results 是结构化 JSON，模型更容易理解；stderr strings 需要额外解析。

**普通 sessions 没有 schema 负担。** 常规 `hermes chat` session 的 schema 中不会出现任何 `kanban_*` tools。每个 tool 的 `check_fn` 只有在 `HERMES_KANBAN_TASK` 被设置时才返回 True，而这个环境变量只会由 dispatcher 启动 worker 时设置。没用 Kanban 的用户不会看到额外 tools。

`kanban-worker` 与 `kanban-orchestrator` skills 会告诉模型应该在什么顺序调用哪些工具。

### Worker skill

任何需要处理 Kanban tasks 的 profile 都应加载 `kanban-worker` skill。它会教 worker 完整生命周期：

1. 启动后调用 `kanban_show()`，读取 title、body、parent handoffs、prior attempts 和完整 comment thread。
2. `cd $HERMES_KANBAN_WORKSPACE`，在该目录完成工作。
3. 长时间运行时，每隔几分钟调用 `kanban_heartbeat(note="...")`。
4. 完成时调用 `kanban_complete(summary="...", metadata={...})`；如果受阻，调用 `kanban_block(reason="...")`。

安装方式：

```bash
hermes skills install devops/kanban-worker
```

dispatcher 启动每个 worker 时，也会自动传入 `--skills kanban-worker`，所以即使某个 profile 的默认 skills 配置里没有它，worker 也会获得这套行为说明。

### 给某个任务指定额外 skills

有时单个任务需要 assignee profile 默认不携带的专业上下文，例如翻译任务需要 `translation`，review 任务需要 `github-code-review`，安全审计需要 `security-pr-audit`。不必每次都修改 assignee 的 profile，可以直接把 skills 绑定到任务上：

```bash
# CLI：每个额外 skill 重复一次 --skill
hermes kanban create "translate README to Japanese" \
    --assignee linguist \
    --skill translation

# 多个 skills
hermes kanban create "audit auth flow" \
    --assignee reviewer \
    --skill security-pr-audit \
    --skill github-code-review
```

在 dashboard 的 inline create form 里，可以把 skills 用逗号分隔填入 **skills** 字段。使用 orchestrator pattern 时，也可以从另一个 agent 调用 `kanban_create(skills=[...])`：

```text
kanban_create(
    title="translate README to Japanese",
    assignee="linguist",
    skills=["translation"],
)
```

这些 skills 会叠加到内置的 `kanban-worker` 上。dispatcher 会为每个 skill（以及内置 skill）分别传入一个 `--skills <name>` flag，因此 worker 启动时会加载全部所需 skills。skill 名称必须匹配 assignee profile 上实际安装的 skills（用 `hermes skills list` 查看可用列表）；运行时不会自动安装。

### Orchestrator skill

一个表现良好的 orchestrator 不应该自己做具体工作。它会把用户目标拆成 tasks，建立 link，分配给 specialist，然后退出执行角色。`kanban-orchestrator` skill 编码了这种行为：防止自己执行任务的规则、标准 specialist roster（`researcher`、`writer`、`analyst`、`backend-eng`、`reviewer`、`ops`）以及拆解方法。

把它加载到你的 orchestrator profile：

```bash
hermes skills install devops/kanban-orchestrator
```

更好的做法是搭配一个 toolsets 受限的 profile，只给它 `kanban`、`gateway`、`memory` 等看板相关能力。这样 orchestrator 即使想执行实现任务，也没有对应工具。

## Dashboard（GUI）

`/kanban` CLI 和 slash command 已足够让看板以 headless 方式运行，但对需要人参与的场景，视觉看板往往更合适：triage、跨 profile 监督、阅读 comment threads、在列之间拖动 cards。Hermes 把它作为 **内置 dashboard plugin** 发布，位置是 `plugins/kanban/`。它不是 core feature，也不是独立服务，而是遵循 [Extending the Dashboard](./extending-the-dashboard) 所描述的 dashboard 扩展模型。

打开方式：

```bash
hermes kanban init      # 一次性：如果 kanban.db 不存在则创建
hermes dashboard        # nav 中会出现 "Kanban" tab，位置在 "Skills" 后面
```

### 插件提供什么

- **Kanban** tab：每个 status 一列，包括 `triage`、`todo`、`ready`、`running`、`blocked`、`done`，打开 toggle 后也显示 `archived`。
  - `triage` 是粗略想法暂存列，期望由 specifier 进一步完善。通过 `hermes kanban create --triage` 创建的任务，或在 Triage 列 inline create 的任务，会落在这里；dispatcher 不会处理它，直到人或 specifier 把它推进到 `todo` / `ready`。
- Cards 显示 task id、title、priority badge、tenant tag、assigned profile、comment/link counts、**progress pill**（当任务有 dependents 时显示 N/M children done）、以及 “created N ago”。每张 card 有 checkbox 支持多选。
- **Running 列内按 profile 分 lanes**：toolbar checkbox 可以切换 Running column 是否按 assignee 分组。
- **通过 WebSocket 实时更新**：plugin 会以短轮询 tail append-only 的 `task_events` table；任何 profile（CLI、gateway 或另一个 dashboard tab）操作后，board 会立即反映。多事件 burst 会合并成一次 refetch。
- **拖拽 cards 到不同列修改 status**。drop 会发送 `PATCH /api/plugins/kanban/tasks/:id`，并走和 CLI 相同的 `kanban_db` 代码路径，因此三种表面不会出现行为差异。移动到 destructive statuses（`done`、`archived`、`blocked`）会提示确认。触屏设备使用 pointer-based fallback，平板也能操作。
- **Inline create**：点击任意 column header 的 `+`，输入 title、assignee、priority，并可选 parent task。Triage 列创建的任务会自动进入 triage。
- **Multi-select 与 bulk actions**：shift/ctrl-click card 或勾选 checkbox 加入 selection。顶部会出现 bulk action bar，支持批量 status transitions、archive、reassign（profile dropdown 或 “unassign”）。destructive batches 会先确认。单个 id 的失败会单独报告，不会中断其他 id。
- **点击 card**（不带 shift/ctrl）打开侧边 drawer，可按 Escape 或点击外部关闭，里面包括：
  - **可编辑 title**：点击 heading 改名。
  - **可编辑 assignee / priority**：点击 meta row 修改。
  - **可编辑 description**：默认按 markdown 渲染，支持 headings、bold、italic、inline code、fenced code、`http(s)` / `mailto:` links、bullet lists；点击 edit 会切换到 textarea。Markdown renderer 很小并且 XSS-safe：所有替换都基于 HTML-escaped input，只有 `http(s)` / `mailto:` links 会通过，并且总是设置 `target="_blank"` 和 `rel="noopener noreferrer"`。
  - **Dependency editor**：parents 和 children 的 chip list，每个 chip 有 `×` 用于 unlink，并提供所有其他 task 的 dropdown 来添加 parent 或 child。cycle attempts 会在 server 侧拒绝，并给出清晰错误。
  - **Status action row**：支持 `→ triage`、`→ ready`、`→ running`、block、unblock、complete、archive；destructive transitions 会确认。
  - Result section、comment thread（Enter 提交）、最近 20 条 events，result 和 comments 也支持 markdown rendering。
- **Toolbar filters**：free-text search、tenant dropdown（默认来自 `config.yaml` 中的 `dashboard.kanban.default_tenant`）、assignee dropdown、show archived toggle、lanes by profile toggle，以及 **Nudge dispatcher** 按钮，让你不用等待下一次 60 秒 tick。

视觉目标接近 Linear / Fusion 布局：dark theme、带数量的 column headers、彩色 status dots、priority 与 tenant 的 pill chips。plugin 只读取 theme CSS vars（`--color-*`、`--radius`、`--font-mono` 等），因此会自动适配当前 dashboard theme。

### 架构

GUI 是严格的 **read-through-the-DB + write-through-kanban_db** 层，本身不包含领域逻辑：

```text
┌────────────────────────┐      WebSocket（tail task_events）
│   React SPA (plugin)   │ ◀──────────────────────────────────┐
│   HTML5 drag-and-drop  │                                    │
└──────────┬─────────────┘                                    │
           │ REST over fetchJSON                              │
           ▼                                                  │
┌────────────────────────┐     writes call kanban_db.*        │
│  FastAPI router        │     directly，同一代码路径          │
│  plugins/kanban/       │     供 CLI /kanban verbs 使用       │
│  dashboard/plugin_api.py                                    │
└──────────┬─────────────┘                                    │
           │                                                  │
           ▼                                                  │
┌────────────────────────┐                                    │
│  ~/.hermes/kanban.db   │ ───── append task_events ──────────┘
│  (WAL, shared)         │
└────────────────────────┘
```

### REST surface

所有 routes 都挂载在 `/api/plugins/kanban/` 下，并由 dashboard 的 ephemeral session token 保护：

| Method | Path | 作用 |
|---|---|---|
| `GET` | `/board?tenant=<name>&include_archived=…` | 按 status column 分组返回完整 board，并提供 tenants 与 assignees 给 filter dropdowns |
| `GET` | `/tasks/:id` | 返回 task、comments、events、links |
| `POST` | `/tasks` | 创建任务，封装 `kanban_db.create_task`，接受 `triage: bool` 与 `parents: [id, …]` |
| `PATCH` | `/tasks/:id` | 修改 status、assignee、priority、title、body、result |
| `POST` | `/tasks/bulk` | 对 `ids` 中每个 id 应用同一个 patch（status / archive / assignee / priority），单个 id 失败不会中断其他 id |
| `POST` | `/tasks/:id/comments` | 追加 comment |
| `POST` | `/links` | 添加 dependency（`parent_id` 到 `child_id`） |
| `DELETE` | `/links?parent_id=…&child_id=…` | 删除 dependency |
| `POST` | `/dispatch?max=…&dry_run=…` | 主动触发 dispatcher，跳过 60 秒等待 |
| `GET` | `/config` | 读取 `config.yaml` 中的 `dashboard.kanban` 偏好：`default_tenant`、`lane_by_profile`、`include_archived_by_default`、`render_markdown` |
| `WS` | `/events?since=<event_id>` | 实时推送 `task_events` rows |

每个 handler 都是薄封装。plugin 约 700 行 Python（router、WebSocket tail、bulk batcher、config reader），不添加新的业务逻辑。一个很小的 `_conn()` helper 会在每次读写时自动初始化 `kanban.db`，因此全新安装无论是先打开 dashboard、直接访问 REST API，还是先运行 `hermes kanban init`，都能正常工作。

### Dashboard config

在 `~/.hermes/config.yaml` 的 `dashboard.kanban` 下设置这些 key，可以改变 tab 默认值。plugin 会在加载时通过 `GET /config` 读取：

```yaml
dashboard:
  kanban:
    default_tenant: acme              # 预选 tenant filter
    lane_by_profile: true             # "lanes by profile" toggle 默认值
    include_archived_by_default: false
    render_markdown: true             # 设为 false 后使用普通 <pre> 渲染
```

每个 key 都是可选的，未设置时使用上面展示的默认值。

### 安全模型

dashboard 的 HTTP auth middleware 会 [明确跳过 `/api/plugins/`](./extending-the-dashboard#backend-api-routes)。plugin routes 设计上不做认证，因为 dashboard 默认只绑定 localhost。这意味着 kanban REST surface 对 host 上任何 process 都可访问。

WebSocket 多做了一步：它要求通过 `?token=…` query parameter 提供 dashboard 的 ephemeral session token（浏览器无法在 WebSocket upgrade request 里设置 `Authorization`），这和 in-browser PTY bridge 使用的模式一致。

如果运行 `hermes dashboard --host 0.0.0.0`，每个 plugin route，包括 kanban，都会被网络访问到。**不要在共享主机上这么做。** 看板包含 task bodies、comments 与 workspace paths；攻击者如果访问到这些 routes，就能读取整个协作面，也能创建、重分配、归档任务。

`~/.hermes/kanban.db` 中的 tasks 设计上是 profile-agnostic 的，因为这是协调原语。如果你用 `hermes -p <profile> dashboard` 打开 dashboard，看板仍会显示同一台机器上其他 profile 创建的任务。所有 profile 都属于同一个本地用户，但多个 personas 共存时需要知道这个行为。

### 实时更新

`task_events` 是 append-only SQLite table，带单调递增的 `id`。WebSocket endpoint 会记录每个 client 的 last-seen event id，并在新 rows 写入时推送。遇到事件 burst 时，frontend 会重新加载非常轻量的 board endpoint；这比尝试根据每种 event patch local state 更简单也更可靠。WAL mode 意味着读取 loop 不会阻塞 dispatcher 的 `BEGIN IMMEDIATE` claim transactions。

### 扩展方式

plugin 使用标准 Hermes dashboard plugin contract。完整 manifest reference、shell slots、page-scoped slots 与 Plugin SDK 见 [Extending the Dashboard](./extending-the-dashboard)。额外 columns、自定义 card chrome、tenant-filtered layouts，或者完整的 `tab.override` replacement，都可以不 fork 这个 plugin 实现。

如需禁用但不删除：在 `config.yaml` 中添加 `dashboard.plugins.kanban.enabled: false`，或删除 `plugins/kanban/dashboard/manifest.json`。

### 范围边界

GUI 有意保持很薄。plugin 做的所有事情都能通过 CLI 完成；plugin 只是让人使用起来更舒服。自动分配、预算、治理规则、org-chart 视图仍属于用户空间：可以由 router profile、另一个 plugin，或者复用 `tools/approval.py` 实现，这与设计 spec 中的 out-of-scope 部分一致。

## CLI command reference

```bash
hermes kanban init                                     # 创建 kanban.db 并打印 daemon hint
hermes kanban create "<title>" [--body ...] [--assignee <profile>]
                                [--parent <id>]... [--tenant <name>]
                                [--workspace scratch|worktree|dir:<path>]
                                [--priority N] [--triage] [--idempotency-key KEY]
                                [--max-runtime 30m|2h|1d|<seconds>]
                                [--skill <name>]...
                                [--json]
hermes kanban list [--mine] [--assignee P] [--status S] [--tenant T] [--archived] [--json]
hermes kanban show <id> [--json]
hermes kanban assign <id> <profile>                    # 或用 'none' 取消 assignee
hermes kanban link <parent_id> <child_id>
hermes kanban unlink <parent_id> <child_id>
hermes kanban claim <id> [--ttl SECONDS]
hermes kanban comment <id> "<text>" [--author NAME]

# 批量 verbs，接受多个 ids：
hermes kanban complete <id>... [--result "..."]
hermes kanban block <id> "<reason>" [--ids <id>...]
hermes kanban unblock <id>...
hermes kanban archive <id>...

hermes kanban tail <id>                                # 跟随单个 task 的 event stream
hermes kanban watch [--assignee P] [--tenant T]        # 在 terminal 实时流式展示所有 events
        [--kinds completed,blocked,…] [--interval SECS]
hermes kanban heartbeat <id> [--note "..."]            # 长任务 worker liveness signal
hermes kanban runs <id> [--json]                       # attempt history，每个 run 一行
hermes kanban assignees [--json]                       # 磁盘上的 profiles + 每个 assignee 的 task counts
hermes kanban dispatch [--dry-run] [--max N]           # 单次 dispatch pass
        [--failure-limit N] [--json]
hermes kanban daemon --force                           # DEPRECATED，standalone dispatcher；改用 `hermes gateway start`
        [--failure-limit N] [--pidfile PATH] [-v]
hermes kanban stats [--json]                           # per-status + per-assignee counts
hermes kanban log <id> [--tail BYTES]                  # ~/.hermes/kanban/logs/ 中的 worker log
hermes kanban notify-subscribe <id>                    # gateway bridge hook，供 gateway 中的 /kanban 使用
        --platform <name> --chat-id <id> [--thread-id <id>] [--user-id <id>]
hermes kanban notify-list [<id>] [--json]
hermes kanban notify-unsubscribe <id>
        --platform <name> --chat-id <id> [--thread-id <id>]
hermes kanban context <id>                             # worker 会看到的上下文
hermes kanban gc [--event-retention-days N]            # workspaces + old events + old logs
        [--log-retention-days N]
```

所有 commands 也都可以作为 gateway 中的 slash command 使用（`/kanban list`、`/kanban comment t_abc "need docs"` 等）。该 slash command 会绕过 running-agent guard，所以当 main agent 仍在聊天时，你也可以 `/kanban unblock` 一个 stuck worker。

## 协作模式

看板不需要新增原语，就支持以下 8 类模式：

| Pattern | 形态 | 示例 |
|---|---|---|
| **P1 Fan-out** | N 个同角色 siblings | “从 5 个角度并行研究” |
| **P2 Pipeline** | 角色链：scout → editor → writer | daily brief assembly |
| **P3 Voting / quorum** | N 个 siblings + 1 个 aggregator | 3 个 researchers → 1 个 reviewer 选择 |
| **P4 Long-running journal** | 同一个 profile + shared dir + cron | Obsidian vault |
| **P5 Human-in-the-loop** | worker blocks → user comments → unblock | 模糊决策 |
| **P6 `@mention`** | 从 prose 中 inline routing | `@reviewer look at this` |
| **P7 Thread-scoped workspace** | thread 中 `/kanban here` | per-project gateway threads |
| **P8 Fleet farming** | 一个 profile，N 个 subjects | 50 个社媒账号 |
| **P9 Triage specifier** | 粗略想法 → `triage` → specifier 扩写 body → `todo` | “把这一句话变成 spec task” |

每种模式的完整示例见 `docs/hermes-kanban-v1-spec.pdf`。

## Multi-tenant usage

当一组 specialist fleet 服务多个业务时，可以给每个 task 打 tenant：

```bash
hermes kanban create "monthly report" \
    --assignee researcher \
    --tenant business-a \
    --workspace dir:~/tenants/business-a/data/
```

Workers 会收到 `$HERMES_TENANT`，并用 prefix 给 memory writes 分命名空间。board、dispatcher 与 profile definitions 共享；只有数据是按 tenant 分隔的。

## Gateway notifications

从 gateway（Telegram、Discord、Slack 等）运行 `/kanban create …` 时，发起该命令的 chat 会自动订阅新任务。gateway 的后台 notifier 每隔几秒轮询 `task_events`，并把 terminal events（`completed`、`blocked`、`gave_up`、`crashed`、`timed_out`）逐条发送到该 chat。Completed tasks 也会发送 worker `--result` 的第一行，让你不用 `/kanban show` 也能看到结果。

也可以从 CLI 显式管理 subscriptions。当 script 或 cron job 想通知一个不是任务发起来源的 chat 时，这很有用：

```bash
hermes kanban notify-subscribe t_abcd \
    --platform telegram --chat-id 12345678 --thread-id 7
hermes kanban notify-list
hermes kanban notify-unsubscribe t_abcd \
    --platform telegram --chat-id 12345678 --thread-id 7
```

任务到达 `done` 或 `archived` 后，subscription 会自动删除，无需手动清理。

## Runs：每次 attempt 一行

task 是一个逻辑工作单元；**run** 是一次执行尝试。dispatcher claim 一个 ready task 时，会在 `task_runs` 中创建一行，并把 `tasks.current_run_id` 指向它。当这次尝试结束时，无论是 completed、blocked、crashed、timed out、spawn-failed 还是 reclaimed，run row 都会带着 `outcome` 关闭，task 上的 pointer 也会清空。一个尝试了三次的 task 会有三行 `task_runs`。

为什么用两张表而不是只改 task？真实项目需要完整 attempt history，例如“第二次 reviewer attempt 到了 approve，第三次 merged”；同时也需要一个清晰位置挂载 per-attempt metadata：改了哪些文件、跑了哪些测试、reviewer 记录了哪些 findings。这些是 run facts，不是 task facts。

Runs 也是 **structured handoff** 的存放位置。worker 完成任务时可以传：

- `--result "<short log line>"`：和以前一样，写到 task row 上，保持 backward compatibility。
- `--summary "<human handoff>"`：写到 run 上；下游 children 会在 `build_worker_context` 中看到它。
- `--metadata '{"changed_files": [...], "tests_run": 12}'`：run 上的 JSON dict；children 会和 summary 一起看到序列化内容。

下游 children 会读取每个 parent 最近一次 completed run 的 summary 与 metadata。重试 worker 会读取自己 task 上的 prior attempts（outcome、summary、error），避免重复走已经失败的路径。

```bash
# Worker 带 structured handoff 完成：
hermes kanban complete t_abcd \
    --result "rate limiter shipped" \
    --summary "implemented token bucket, keys on user_id with IP fallback, all tests pass" \
    --metadata '{"changed_files": ["limiter.py", "tests/test_limiter.py"], "tests_run": 14}'

# 查看 retried task 的 attempt history：
hermes kanban runs t_abcd
#   #  OUTCOME       PROFILE           ELAPSED  STARTED
#   1  blocked       worker               12s  2026-04-27 14:02
#        → BLOCKED: need decision on rate-limit key
#   2  completed     worker                8m   2026-04-27 15:18
#        → implemented token bucket, keys on user_id with IP fallback
```

Runs 会显示在 dashboard 上（drawer 中的 Run History section，每次 attempt 一行带颜色），也暴露在 REST API 中（`GET /api/plugins/kanban/tasks/:id` 返回 `runs[]` array）。`PATCH /api/plugins/kanban/tasks/:id` 带 `{status: "done", summary, metadata}` 时，会把二者转发到 kernel，因此 dashboard 的 “mark done” 按钮与 CLI 等价。`task_events` rows 会携带所属 `run_id`，让 UI 可以按 attempt 分组；`completed` event 会在 payload 中嵌入第一行 summary（最多 400 chars），让 gateway notifiers 不需要第二次 SQL round-trip 就能渲染 structured handoff。

**批量关闭注意事项。** `hermes kanban complete a b c --summary X` 会被拒绝，因为 structured handoff 是 per-run 的，把同一个 summary 复制给 N 个任务通常是错的。没有 `--summary` / `--metadata` 的 bulk close 仍然可用，适合“我完成了一堆 admin tasks”这种常见情况。

**状态变更 reclaim runs。** 如果你在 dashboard 中把 running task 从 `running` 拖到其他状态（回到 `ready`，或者直接到 `todo`），或者归档一个仍在运行的 task，in-flight run 会以 `outcome='reclaimed'` 关闭，而不是变成 orphan。只要 `tasks.current_run_id` 是 `NULL`，对应 `task_runs` row 就一定处于 terminal state，反之亦然；这个 invariant 在 CLI、dashboard、dispatcher 与 notifier 中都保持成立。

**从未 claim 的 completion 生成 synthetic runs。** 如果完成或 block 一个从未被 claim 的 task（例如人从 dashboard 关闭一个 `ready` task 并带 summary，或者 CLI 用户运行 `hermes kanban complete <ready-task> --summary X`），否则 handoff 会丢失。kernel 会插入一条 zero-duration run row（`started_at == ended_at`），承载 summary / metadata / reason，让 attempt history 仍然完整。`completed` / `blocked` event 的 `run_id` 会指向这行。

**Live drawer refresh。** 当 dashboard 的 WebSocket event stream 收到当前正在查看 task 的新 events 时，drawer 会自动重新加载（通过 per-task event counter 进入 `useEffect` dependency list）。不再需要关闭再打开 drawer 才能看到新的 run row 或 updated outcome。

### Forward compatibility

`tasks` 上有两个 nullable columns 为 v2 workflow routing 预留：`workflow_template_id`（该 task 属于哪个 template）和 `current_step_key`（当前处于 template 的哪个 step）。v1 kernel 不用它们做 routing，但允许 clients 写入，因此 v2 release 可以不做额外 schema migration 就加入 routing 机制。

## Event reference

每次 transition 都会向 `task_events` 追加一行。每行带可选 `run_id`，让 UIs 能按 attempt 对 events 分组。Kinds 分成三类，便于过滤（`hermes kanban watch --kinds completed,gave_up,timed_out`）：

**Lifecycle**（task 作为逻辑单元发生了什么变化）：

| Kind | Payload | 触发时机 |
|---|---|---|
| `created` | `{assignee, status, parents, tenant}` | Task inserted。`run_id` 是 `NULL`。 |
| `promoted` | — | 因为所有 parents 都到达 `done`，`todo → ready`。`run_id` 是 `NULL`。 |
| `claimed` | `{lock, expires, run_id}` | dispatcher 原子 claim 一个 `ready` task，准备 spawn。 |
| `completed` | `{result_len, summary?}` | worker 写入 `--result` / `--summary`，task 到达 `done`。`summary` 是第一行 handoff（最多 400 chars）；完整版本在 run row 上。如果 `complete_task` 在 never-claimed task 上携带 handoff fields，会合成 zero-duration run，让 `run_id` 仍然指向有效对象。 |
| `blocked` | `{reason}` | worker 或 human 把 task 转成 `blocked`。在 never-claimed task 上带 `--reason` 调用时，也会合成 zero-duration run。 |
| `unblocked` | — | `blocked → ready`，可以手动触发或通过 `/unblock`。`run_id` 是 `NULL`。 |
| `archived` | — | 从默认 board 隐藏。如果 task 当时仍在 running，会携带作为副作用被 reclaimed 的 run 的 `run_id`。 |

**Edits**（人驱动的非 transition 改动）：

| Kind | Payload | 触发时机 |
|---|---|---|
| `assigned` | `{assignee}` | assignee 变化，包括取消分配。 |
| `edited` | `{fields}` | title 或 body 更新。 |
| `reprioritized` | `{priority}` | priority 变化。 |
| `status` | `{status}` | dashboard drag-drop 直接写入 status，例如 `todo → ready`。如果从 `running` 拖走导致 run reclaimed，会携带该 run 的 `run_id`；否则 `run_id` 是 NULL。 |

**Worker telemetry**（关于执行进程，而不是逻辑 task）：

| Kind | Payload | 触发时机 |
|---|---|---|
| `spawned` | `{pid}` | dispatcher 成功启动 worker process。 |
| `heartbeat` | `{note?}` | worker 调用 `hermes kanban heartbeat $TASK` 报告长任务存活。 |
| `reclaimed` | `{stale_lock}` | claim TTL 到期且没有 completion；task 回到 `ready`。 |
| `crashed` | `{pid, claimer}` | worker PID 不再存活，但 TTL 还没过期。 |
| `timed_out` | `{pid, elapsed_seconds, limit_seconds, sigkill}` | 超过 `max_runtime_seconds`；dispatcher 发出 SIGTERM，5 秒 grace 后再 SIGKILL，并重新入队。 |
| `spawn_failed` | `{error, failures}` | 一次 spawn attempt 失败，例如 PATH 缺失、workspace 不可 mount 等。counter 增加，task 回到 `ready` 等待 retry。 |
| `gave_up` | `{failures, error}` | circuit breaker 在连续 N 次 `spawn_failed` 后触发。task 会以最后一次错误自动 block。默认 N = 5；可用 `--failure-limit` 覆盖。 |

`hermes kanban tail <id>` 会展示单个 task 的这些 events。`hermes kanban watch` 会在 board 范围内流式展示。

## Out of scope

Kanban 有意保持单机设计。`~/.hermes/kanban.db` 是本地 SQLite 文件，dispatcher 在同一台机器上启动 workers。不支持两台主机共享同一个 board；目前没有“worker X 在 host A、worker Y 在 host B”的协调原语，而且 crash detection 也假设 PID 是 host-local 的。如果需要 multi-host，请每台 host 运行独立 board，再用 `delegate_task` 或 message queue 连接。

## Design spec

完整设计，包括架构、并发正确性、与其他系统的对比、实现计划、风险和开放问题，都在 `docs/hermes-kanban-v1-spec.pdf`。提交行为变更 PR 前请先阅读该文档。
