# OpenClaw 迁移到 Hermes 执行清单

这份清单是给另一台电脑上的 OpenClaw 用的。

目标只有一件事：把那台机器上和当前 agent 相关的配置、技能、记忆、模型配置整理出来，拷到这台 Hermes 机器后，直接执行 `hermes claw migrate`。

## A. 另一台 OpenClaw 机器需要先整理的内容

### 1. 优先方案

直接打包整个 `~/.openclaw/` 目录。

如果可以完整复制，优先保留下面这些内容：

- `~/.openclaw/openclaw.json`
- `~/.openclaw/.env`
- `~/.openclaw/agents/main/agent/auth-profiles.json`
- `~/.openclaw/skills/`
- `~/.openclaw/secrets/`
- `~/.openclaw/workspace/` 或 `~/.openclaw/workspace-main/`

### 2. 如果不能整目录复制，最少需要整理这些文件

- `~/.openclaw/openclaw.json`
- `~/.openclaw/.env`
- `~/.openclaw/agents/main/agent/auth-profiles.json`
- 当前主 workspace 下的 `SOUL.md`
- 当前主 workspace 下的 `AGENTS.md`
- 当前主 workspace 下的 `MEMORY.md`
- 当前主 workspace 下的 `USER.md`
- 当前主 workspace 下的 `skills/`
- 当前主 workspace 下的 `memory/`
- 当前主 workspace 下的 `.agents/skills/`

### 3. 如果 OpenClaw 用了多 agent/workspace

把这些目录一并检查并整理出来：

- `~/.openclaw/workspace/`
- `~/.openclaw/workspace-main/`
- `~/.openclaw/workspace-default/`
- `~/.openclaw/workspace-*`
- `~/.openclaw/agents/*/agent/`

重点看每个 workspace 里有没有下面这些文件：

- `SOUL.md`
- `AGENTS.md`
- `MEMORY.md`
- `USER.md`
- `skills/`
- `memory/`
- `.agents/skills/`

### 4. 如果有 MCP、搜索、渠道、模型配置

确认这些信息在导出的文件里能找到：

- `mcp.servers`
- `models.providers`
- `agents.defaults.model`
- `channels.telegram`
- `channels.discord`
- `channels.slack`
- `channels.feishu`
- `tools.web.search`
- `gateway.auth`
- `browser`

### 5. 如果用了密钥引用，不要只拷 JSON

OpenClaw 里常见的密钥来源有四种，整理时都要带上：

- `openclaw.json` 里的明文 `apiKey`
- `openclaw.json` 里的 `"${ENV_NAME}"`
- `openclaw.json` 里的 `{"source":"env","id":"ENV_NAME"}`
- `~/.openclaw/.env`

如果只给 JSON，不给 `.env`，很多 provider 和渠道 token 迁移不过来。

## B. 建议另一台机器整理成这样的目录

在另一台机器上新建一个临时导出目录，比如：

```bash
mkdir -p ~/Desktop/hermes-openclaw-export
```

把内容整理成下面这样：

```text
hermes-openclaw-export/
├── .openclaw/
│   ├── openclaw.json
│   ├── .env
│   ├── agents/
│   ├── skills/
│   ├── secrets/
│   ├── workspace/
│   ├── workspace-main/
│   └── workspace-*/
└── README.txt
```

`README.txt` 里建议额外写清楚这些信息：

- 当前 OpenClaw 版本
- 主 workspace 路径
- 默认 agent id
- 默认模型
- 需要保留的渠道账号
- 哪些密钥是必须迁移的

注意：当前这版 Hermes CLI 里，`--preset full` 不会自动带上 secrets。要迁 API key 和 bot token，命令里必须显式加 `--migrate-secrets`。

## C. 拷到这台 Hermes 机器以后怎么导入

假设拷过来的目录在：

```bash
/Users/zhongmoshu/Downloads/hermes-openclaw-export/.openclaw
```

先做预览，不改任何东西：

```bash
cd /Users/zhongmoshu/hermes-agent
source venv/bin/activate
hermes claw migrate --dry-run --source /Users/zhongmoshu/Downloads/hermes-openclaw-export/.openclaw
```

如果你希望把 workspace 指令文件落到当前项目目录，一般这样导入：

```bash
cd /Users/zhongmoshu/hermes-agent
source venv/bin/activate
hermes claw migrate \
  --preset full \
  --migrate-secrets \
  --yes \
  --source /Users/zhongmoshu/Downloads/hermes-openclaw-export/.openclaw \
  --workspace-target /Users/zhongmoshu/hermes-agent
```

如果你这次只想迁用户数据，不想迁密钥：

```bash
hermes claw migrate \
  --preset user-data \
  --yes \
  --source /Users/zhongmoshu/Downloads/hermes-openclaw-export/.openclaw \
  --workspace-target /Users/zhongmoshu/hermes-agent
```

如果技能重名，通常先用默认策略：

```bash
--skill-conflict skip
```

只有你确定要覆盖 Hermes 现有技能时，才用：

```bash
--skill-conflict overwrite
```

## D. 导入后要检查什么

导入完成后，按这个顺序检查：

```bash
cd /Users/zhongmoshu/hermes-agent
source venv/bin/activate
./venv/bin/hermes status
./venv/bin/hermes doctor
./venv/bin/hermes skills list
```

重点确认：

- 默认模型是不是预期的 provider / model
- `custom_providers` 有没有都导进来
- `~/.hermes/.env` 里关键密钥是不是都在
- `~/.hermes/skills/openclaw-imports/` 里技能有没有齐
- `~/.hermes/memories/` 里的 `MEMORY.md`、`USER.md` 有没有导入
- `AGENTS.md` 有没有放到 `--workspace-target` 指向的位置
- `mcp_servers` 有没有出现在 Hermes 配置里

## E. Hermes 不会自动完全复刻的东西

这些内容就算导入了，也要人工复查：

- OpenClaw 的插件体系
- 复杂的 channel bindings
- 自定义 hooks / webhooks
- cron 任务
- UI identity / 皮肤
- memory backend 的特殊实现

这类内容通常会被归档到：

```text
~/.hermes/migration/openclaw/<timestamp>/archive/
```

导入后一定看一下这个目录。

## F. 可以直接发给另一台 OpenClaw 的一句话指令

把这段原样发给另一台机器上的 OpenClaw 即可：

```text
请只做整理，不要修改现有配置。把当前 OpenClaw 的 `~/.openclaw/` 目录完整检查一遍，优先整理出完整的 `.openclaw` 迁移包；如果不能整目录复制，至少整理出 `openclaw.json`、`.env`、`agents/main/agent/auth-profiles.json`、主 workspace 下的 `SOUL.md`、`AGENTS.md`、`MEMORY.md`、`USER.md`、`skills/`、`memory/`、`.agents/skills/`。如果存在 `workspace-main/`、`workspace-default/` 或 `workspace-*`，也一起检查。最后把整理结果放到一个统一目录里，目录结构尽量保留原样，并附一个 README，写清楚默认 agent、默认模型、主 workspace 路径、需要迁移的渠道账号和必须保留的密钥类型。不要替我执行迁移，只负责整理迁移源目录。
```
