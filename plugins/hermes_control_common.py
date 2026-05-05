"""Shared read-only data helpers for Hermes Control dashboard plugins."""

from __future__ import annotations

import json
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from hermes_constants import get_hermes_home


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        if value is None:
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def _safe_int(value: Any, default: int = 0) -> int:
    try:
        if value is None:
            return default
        return int(value)
    except (TypeError, ValueError):
        return default


def _iso_from_ts(value: Any) -> str | None:
    ts = _safe_float(value, 0.0)
    if ts <= 0:
        return None
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(ts))


def _json_loads(value: str | None, fallback: Any) -> Any:
    if not value:
        return fallback
    try:
        return json.loads(value)
    except Exception:
        return fallback


def _truncate(value: Any, limit: int = 260) -> str:
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, default=str)
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    return text[: limit - 1] + "…"


def _session_db():
    from hermes_state import SessionDB

    return SessionDB()


def recent_sessions(limit: int = 20, include_messages: bool = False) -> list[dict[str, Any]]:
    db = _session_db()
    try:
        sessions = db.list_sessions_rich(limit=limit, order_by_last_active=True)
        items: list[dict[str, Any]] = []
        for session in sessions:
            raw = dict(session)
            item = {
                "id": raw.get("id"),
                "source": raw.get("source"),
                "model": raw.get("model"),
                "title": raw.get("title"),
                "preview": raw.get("preview"),
                "started_at": raw.get("started_at"),
                "last_active": raw.get("last_active"),
                "ended_at": raw.get("ended_at"),
                "started_at_iso": _iso_from_ts(raw.get("started_at")),
                "last_active_iso": _iso_from_ts(raw.get("last_active")),
                "ended_at_iso": _iso_from_ts(raw.get("ended_at")),
                "message_count": _safe_int(raw.get("message_count")),
                "tool_call_count": _safe_int(raw.get("tool_call_count")),
                "input_tokens": _safe_int(raw.get("input_tokens")),
                "output_tokens": _safe_int(raw.get("output_tokens")),
                "cache_read_tokens": _safe_int(raw.get("cache_read_tokens")),
                "reasoning_tokens": _safe_int(raw.get("reasoning_tokens")),
                "estimated_cost_usd": _safe_float(raw.get("estimated_cost_usd")),
                "actual_cost_usd": _safe_float(raw.get("actual_cost_usd")),
            }
            if include_messages:
                try:
                    item["messages"] = [
                        {
                            "role": msg.get("role"),
                            "content": _truncate(msg.get("content") or msg.get("tool_name") or "", 360),
                            "tool_name": msg.get("tool_name"),
                            "timestamp": msg.get("timestamp"),
                            "timestamp_iso": _iso_from_ts(msg.get("timestamp")),
                        }
                        for msg in db.get_messages(str(item["id"]))[-8:]
                    ]
                except Exception:
                    item["messages"] = []
            items.append(item)
        return items
    finally:
        db.close()


def session_totals(days: int = 30) -> dict[str, Any]:
    cutoff = time.time() - days * 86400
    db = _session_db()
    try:
        row = db._conn.execute(
            """
            SELECT COUNT(*) AS sessions,
                   COALESCE(SUM(message_count), 0) AS messages,
                   COALESCE(SUM(tool_call_count), 0) AS tool_calls,
                   COALESCE(SUM(input_tokens), 0) AS input_tokens,
                   COALESCE(SUM(output_tokens), 0) AS output_tokens,
                   COALESCE(SUM(cache_read_tokens), 0) AS cache_read_tokens,
                   COALESCE(SUM(reasoning_tokens), 0) AS reasoning_tokens,
                   COALESCE(SUM(actual_cost_usd), 0) AS actual_cost,
                   COALESCE(SUM(estimated_cost_usd), 0) AS estimated_cost
            FROM sessions
            WHERE started_at > ?
            """,
            (cutoff,),
        ).fetchone()
        data = dict(row) if row else {}

        sources = [
            dict(r)
            for r in db._conn.execute(
                """
                SELECT source, COUNT(*) AS sessions,
                       COALESCE(SUM(tool_call_count), 0) AS tool_calls,
                       COALESCE(MAX(started_at), 0) AS last_seen
                FROM sessions
                WHERE started_at > ?
                GROUP BY source
                ORDER BY sessions DESC
                """,
                (cutoff,),
            ).fetchall()
        ]
        for source in sources:
            source["last_seen_iso"] = _iso_from_ts(source.get("last_seen"))

        models = [
            dict(r)
            for r in db._conn.execute(
                """
                SELECT model, COUNT(*) AS sessions,
                       COALESCE(SUM(input_tokens), 0) AS input_tokens,
                       COALESCE(SUM(output_tokens), 0) AS output_tokens,
                       COALESCE(SUM(tool_call_count), 0) AS tool_calls,
                       COALESCE(MAX(started_at), 0) AS last_seen
                FROM sessions
                WHERE started_at > ? AND model IS NOT NULL AND model != ''
                GROUP BY model
                ORDER BY sessions DESC, tool_calls DESC
                LIMIT 12
                """,
                (cutoff,),
            ).fetchall()
        ]
        for model in models:
            model["last_seen_iso"] = _iso_from_ts(model.get("last_seen"))

        return {
            "period_days": days,
            "totals": data,
            "sources": sources,
            "models": models,
        }
    finally:
        db.close()


def recent_tool_calls(limit: int = 30, days: int = 30) -> list[dict[str, Any]]:
    cutoff = time.time() - days * 86400
    db = _session_db()
    try:
        rows = db._conn.execute(
            """
            SELECT m.session_id, m.timestamp, m.role, m.content, m.tool_name,
                   m.tool_calls, s.source, s.model, s.title
            FROM messages m
            JOIN sessions s ON s.id = m.session_id
            WHERE m.timestamp > ?
              AND (m.tool_name IS NOT NULL OR m.tool_calls IS NOT NULL)
            ORDER BY m.timestamp DESC
            LIMIT ?
            """,
            (cutoff, limit),
        ).fetchall()
        items: list[dict[str, Any]] = []
        for row in rows:
            data = dict(row)
            tool_names: list[str] = []
            if data.get("tool_name"):
                tool_names.append(str(data["tool_name"]))
            for call in _json_loads(data.get("tool_calls"), []):
                if isinstance(call, dict):
                    fn = call.get("function") if isinstance(call.get("function"), dict) else {}
                    name = fn.get("name") or call.get("name")
                    if name:
                        tool_names.append(str(name))
            items.append(
                {
                    "session_id": data.get("session_id"),
                    "timestamp": data.get("timestamp"),
                    "timestamp_iso": _iso_from_ts(data.get("timestamp")),
                    "source": data.get("source"),
                    "model": data.get("model"),
                    "title": data.get("title"),
                    "tools": sorted(set(tool_names)) or ["tool"],
                    "preview": _truncate(data.get("content") or data.get("tool_calls") or "", 220),
                }
            )
        return items
    finally:
        db.close()


def cron_jobs() -> list[dict[str, Any]]:
    try:
        from cron.jobs import list_jobs

        jobs = list_jobs(include_disabled=True)
        return jobs if isinstance(jobs, list) else []
    except Exception as exc:
        return [{"id": "cron-unavailable", "name": "Cron unavailable", "enabled": False, "error": str(exc)}]


def config_snapshot() -> dict[str, Any]:
    try:
        from hermes_cli.config import load_config

        config = load_config()
    except Exception as exc:
        return {"error": str(exc), "model": {}, "memory": {}, "terminal": {}}

    model = config.get("model", {}) if isinstance(config.get("model"), dict) else {}
    memory = config.get("memory", {}) if isinstance(config.get("memory"), dict) else {}
    terminal = config.get("terminal", {}) if isinstance(config.get("terminal"), dict) else {}
    display = config.get("display", {}) if isinstance(config.get("display"), dict) else {}
    dashboard = config.get("dashboard", {}) if isinstance(config.get("dashboard"), dict) else {}
    plugins = config.get("plugins", {}) if isinstance(config.get("plugins"), dict) else {}

    return {
        "model": {
            "default": model.get("default"),
            "provider": model.get("provider"),
            "base_url": model.get("base_url"),
            "api_mode": model.get("api_mode"),
        },
        "memory": {
            "enabled": memory.get("enabled"),
            "provider": memory.get("provider"),
            "providers": list(memory.get("providers", {}).keys())
            if isinstance(memory.get("providers"), dict)
            else [],
        },
        "terminal": {
            "backend": terminal.get("backend"),
            "cwd": terminal.get("cwd"),
            "timeout": terminal.get("timeout"),
        },
        "display": {
            "skin": display.get("skin"),
            "theme": display.get("theme"),
            "tool_progress_command": display.get("tool_progress_command"),
        },
        "dashboard": {
            "enabled": dashboard.get("enabled"),
            "host": dashboard.get("host"),
            "port": dashboard.get("port"),
            "theme": dashboard.get("theme"),
        },
        "plugins": {
            "enabled": plugins.get("enabled"),
            "user_plugins_enabled": plugins.get("user_plugins_enabled"),
        },
    }


def skills_snapshot() -> dict[str, Any]:
    repo_root = Path(__file__).resolve().parents[1]
    builtin_root = repo_root / "skills"
    optional_root = repo_root / "optional-skills"
    user_root = get_hermes_home() / "skills"

    def collect(root: Path, source: str, limit: int = 80) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        if not root.exists():
            return items
        for skill_file in sorted(root.rglob("SKILL.md"))[:limit]:
            rel = str(skill_file.relative_to(root))
            items.append({"name": skill_file.parent.name, "path": rel, "source": source})
        return items

    items = collect(user_root, "user") + collect(builtin_root, "bundled") + collect(optional_root, "optional", limit=40)
    counts = Counter(item["source"] for item in items)
    return {"items": items[:120], "counts": dict(counts), "total": len(items)}


def memory_snapshot() -> dict[str, Any]:
    home = get_hermes_home()
    candidates = [
        home / "memory",
        home / "memories",
        home / "sessions",
        home / "state.db",
    ]
    items: list[dict[str, Any]] = []
    for path in candidates:
        if path.is_file():
            stat = path.stat()
            items.append({"path": str(path), "type": "file", "size": stat.st_size, "modified_at": _iso_from_ts(stat.st_mtime)})
        elif path.is_dir():
            files = [p for p in path.rglob("*") if p.is_file()]
            newest = max((p.stat().st_mtime for p in files), default=0)
            items.append({"path": str(path), "type": "directory", "files": len(files), "modified_at": _iso_from_ts(newest)})

    cfg = config_snapshot().get("memory", {})
    return {"home": str(home), "configured": cfg, "stores": items}


def log_snapshot(lines: int = 80) -> dict[str, Any]:
    logs_dir = get_hermes_home() / "logs"
    files = {
        "agent": logs_dir / "agent.log",
        "errors": logs_dir / "errors.log",
        "gateway": logs_dir / "gateway.log",
    }
    result: dict[str, Any] = {}
    for name, path in files.items():
        if not path.exists():
            result[name] = {"exists": False, "lines": []}
            continue
        try:
            raw = path.read_text(encoding="utf-8", errors="replace").splitlines()
            tail = raw[-lines:]
            result[name] = {
                "exists": True,
                "path": str(path),
                "line_count": len(raw),
                "lines": tail,
                "error_lines": [line for line in tail if "ERROR" in line or "WARNING" in line][-12:],
            }
        except Exception as exc:
            result[name] = {"exists": True, "error": str(exc), "lines": []}
    return result


def control_summary() -> dict[str, Any]:
    return {
        "generated_at": _iso_from_ts(time.time()),
        "hermes_home": str(get_hermes_home()),
        "sessions": session_totals(days=30),
        "recent_sessions": recent_sessions(limit=8),
        "recent_tool_calls": recent_tool_calls(limit=12),
        "cron_jobs": cron_jobs()[:12],
        "config": config_snapshot(),
        "logs": log_snapshot(lines=50),
    }


def agent_matrix_snapshot() -> dict[str, Any]:
    sessions = recent_sessions(limit=60)
    tools = recent_tool_calls(limit=60)
    jobs = cron_jobs()
    skills = skills_snapshot()

    by_source: dict[str, dict[str, Any]] = defaultdict(lambda: {"sessions": 0, "tool_calls": 0, "models": Counter(), "latest": None})
    for session in sessions:
        source = session.get("source") or "unknown"
        bucket = by_source[source]
        bucket["sessions"] += 1
        bucket["tool_calls"] += _safe_int(session.get("tool_call_count"))
        if session.get("model"):
            bucket["models"][session["model"]] += 1
        latest = _safe_float(session.get("last_active") or session.get("started_at"))
        if latest and (bucket["latest"] is None or latest > bucket["latest"]):
            bucket["latest"] = latest

    agents = []
    for source, data in sorted(by_source.items(), key=lambda item: item[1]["sessions"], reverse=True):
        agents.append(
            {
                "id": source,
                "name": source,
                "sessions": data["sessions"],
                "tool_calls": data["tool_calls"],
                "models": data["models"].most_common(4),
                "latest_at": _iso_from_ts(data["latest"]),
                "jobs": [job for job in jobs if str(job.get("deliver") or job.get("delivery") or "").lower() == source][:6],
            }
        )

    return {"agents": agents, "recent_sessions": sessions[:16], "recent_tool_calls": tools[:20], "cron_jobs": jobs, "skills": skills}


def learning_snapshot() -> dict[str, Any]:
    sessions = recent_sessions(limit=50, include_messages=False)
    skill_data = skills_snapshot()
    memory_data = memory_snapshot()
    tools = recent_tool_calls(limit=40)

    learning_keywords = ("learn", "memory", "skill", "rule", "summary", "docs", "analysis")
    learning_sessions = [
        session
        for session in sessions
        if any(keyword in " ".join(str(session.get(k, "")).lower() for k in ("title", "preview", "source")) for keyword in learning_keywords)
    ]
    tool_counts = Counter(tool for item in tools for tool in item.get("tools", []))

    return {
        "summary": {
            "sessions_scanned": len(sessions),
            "learning_sessions": len(learning_sessions),
            "skills_total": skill_data["total"],
            "memory_stores": len(memory_data["stores"]),
            "distinct_tools": len(tool_counts),
        },
        "learning_sessions": learning_sessions[:16],
        "skills": skill_data,
        "memory": memory_data,
        "top_tools": tool_counts.most_common(12),
    }


def ingestion_snapshot() -> dict[str, Any]:
    tools = recent_tool_calls(limit=80)
    logs = log_snapshot(lines=100)
    sessions = recent_sessions(limit=30)
    ingestion_tool_names = ("web", "browser", "search", "file", "terminal", "python", "fetch", "read")
    ingestion_tools = [
        item
        for item in tools
        if any(any(key in tool.lower() for key in ingestion_tool_names) for tool in item.get("tools", []))
    ]
    tool_counts = Counter(tool for item in ingestion_tools for tool in item.get("tools", []))

    error_lines = []
    for log_data in logs.values():
        error_lines.extend(log_data.get("error_lines", []))

    return {
        "summary": {
            "recent_tool_calls": len(tools),
            "ingestion_like_calls": len(ingestion_tools),
            "distinct_sources": len({item.get("source") for item in tools if item.get("source")}),
            "log_alerts": len(error_lines),
        },
        "recent_ingestion": ingestion_tools[:24],
        "tool_counts": tool_counts.most_common(12),
        "recent_sessions": sessions[:10],
        "log_alerts": error_lines[-16:],
    }
