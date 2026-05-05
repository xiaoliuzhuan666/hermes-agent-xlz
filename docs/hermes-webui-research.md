# Hermes WebUI 选型调研

更新时间：2026-05-03

这份文档只看一件事：给 Hermes Agent 配一个现成的、社区热度高、维护还活跃的开源 WebUI。

## 结论

当前最合适的选择是 Open WebUI。

原因很直接：

- Hermes 官方文档已经给了单独的 Open WebUI 接入说明
- Hermes 的 API server 本身就是 OpenAI-compatible，Open WebUI 直接能接
- Open WebUI 在这类自托管聊天前端里热度最高，生态也最成熟
- 用 Docker Desktop 起服务最省事，和你这台 macOS 机器也匹配

## Hermes 官方支持范围

Hermes 官方 API server 文档里明确写了，任何兼容 OpenAI 接口的前端都可以接进来，文档里点名列了这些：

- Open WebUI
- LobeChat
- LibreChat
- NextChat
- ChatBox
- AnythingLLM
- Jan

相关文档：

- [API Server 文档](/Users/zhongmoshu/hermes-agent/website/docs/user-guide/features/api-server.md:1)
- [Open WebUI 接入文档](/Users/zhongmoshu/hermes-agent/website/docs/user-guide/messaging/open-webui.md:1)

## GitHub 热门项目

下面是我这次优先看的几类项目，按适配 Hermes 的现实价值来排：

### 1. Open WebUI

仓库：

- [open-webui/open-webui](https://github.com/open-webui/open-webui)

为什么排第一：

- Hermes 仓库里已经有专门的接入文档
- 适合拿来直接当通用聊天前端
- 有模型下拉、会话管理、管理员设置和连接管理
- 对 Hermes 这种有工具调用、流式输出、长对话的后端更友好

适合你的点：

- 你这次要的是“现成项目直接接 Hermes”
- 它不需要改 Hermes 代码，只要把 Hermes API server 暴露出来

### 2. NextChat

仓库：

- [ChatGPTNextWeb/NextChat](https://github.com/ChatGPTNextWeb/NextChat)

特点：

- 很轻
- 起得快
- 适合只要一个聊天页面，不太在意后台管理能力的场景

不优先的原因：

- Hermes 官方对它没有单独接入文档
- 功能面更偏轻量聊天壳，不如 Open WebUI 全

### 3. LobeChat

仓库：

- [lobehub/lobe-chat](https://github.com/lobehub/lobe-chat)

特点：

- 界面完成度高
- 多模型体验好
- 社区热度很高

不优先的原因：

- 对接自定义 backend 没问题，但对 Hermes 来说没有 Open WebUI 那么直接
- 这次你的目标是先把 Hermes 自己稳定接成一个可用前端，不是做前端体验横向评测

### 4. AnythingLLM

仓库：

- [Mintplex-Labs/anything-llm](https://github.com/Mintplex-Labs/anything-llm)

特点：

- 更偏 knowledge base / workspace
- 适合文档检索、知识库场景

不优先的原因：

- 这次你主要是要一个 Hermes 对话前端
- 它的重点不在“通用聊天 UI 适配 agent”

### 5. LibreChat

仓库：

- [danny-avila/LibreChat](https://github.com/danny-avila/LibreChat)

特点：

- 老牌项目
- 功能不少

不优先的原因：

- 对 Hermes 能接，但现阶段没有 Open WebUI 那么顺手
- 本地第一次拉起时，一般比 Open WebUI 更容易出现额外配置项

### 6. Jan

仓库：

- [janhq/jan](https://github.com/janhq/jan)

特点：

- 桌面端体验比较完整

不优先的原因：

- 这次你的目标是本机起一个 WebUI
- Jan 更像桌面产品，不是我给 Hermes 首选的浏览器前端

## 为什么最后选 Open WebUI

不是因为它“名气最大”这么简单，关键还是和 Hermes 的配合最顺。

对这次场景，Open WebUI 有三个现实优势：

- Hermes 官方已经写好了接法，少踩坑
- Docker 启动路径清楚，后续维护成本低
- 适合作为你本地长期保留的默认 WebUI

## 本机环境判断

这台机器这次的实际情况是：

- Docker Desktop 已安装
- `docker` 命令不在当前 shell 的 PATH 里
- Docker daemon 可以正常启动
- Hermes 的 API server 配置已经在 `~/.hermes/.env` 里

所以本机不需要再装 Docker，只需要直接用 Docker Desktop 的 CLI 路径启动 Open WebUI。

## 本地推荐接法

Hermes 和 Open WebUI 的连接关系：

```text
Browser -> Open WebUI (3000) -> Hermes API server (8642) -> Hermes agent tools/models
```

核心参数：

- Hermes API 地址：`http://host.docker.internal:8642/v1`
- Open WebUI 端口：`http://127.0.0.1:3000`
- Hermes API key：和 `API_SERVER_KEY` 一致

## 这次落地采用的方案

这次本机直接采用 Open WebUI。

Hermes 这边：

- API server 开在 `127.0.0.1:8642`
- 通过 Hermes gateway service 常驻运行

Open WebUI 这边：

- 用 Docker 容器启动
- 数据卷放在 Docker volume 里
- Compose 文件：`/Users/zhongmoshu/hermes-agent/docker-compose.open-webui.yml`

第一次启动时，Open WebUI 会尝试从 Hugging Face 下载 embedding/rerank/whisper 相关资源。为了让聊天 WebUI 先稳定打开，本机 compose 已经加了离线启动参数：

- `OFFLINE_MODE=true`
- `HF_HUB_OFFLINE=1`
- `BYPASS_EMBEDDING_AND_RETRIEVAL=true`
- `RAG_EMBEDDING_MODEL_AUTO_UPDATE=false`
- `RAG_RERANKING_MODEL_AUTO_UPDATE=false`
- `WHISPER_MODEL_AUTO_UPDATE=false`

## 后续建议

如果你后面要长期用这个前端，建议保留一份 compose 文件，然后固定这两个动作：

```bash
./venv/bin/hermes gateway run --replace
/Applications/Docker.app/Contents/Resources/bin/docker compose -f docker-compose.open-webui.yml up -d
```

这样后面重启基本就够了。

当前本机验证结果：

- Hermes API server：`http://127.0.0.1:8642/health` 返回 `{"status":"ok","platform":"hermes-agent"}`
- Open WebUI：`http://127.0.0.1:3000` 返回 `200 OK`
- Open WebUI 容器状态：`healthy`
- Open WebUI 容器内访问 Hermes `/v1/models` 成功，能看到 `hermes-agent`
