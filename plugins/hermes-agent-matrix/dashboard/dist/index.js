(function () {
  "use strict";

  const SDK = window.__HERMES_PLUGIN_SDK__;
  const { React } = SDK;
  const { Card, CardHeader, CardTitle, CardContent, Badge, Button } = SDK.components;
  const { useEffect, useMemo, useState } = SDK.hooks;
  const e = React.createElement;

  function fmt(value) {
    const num = Number(value || 0);
    return Number.isFinite(num) ? num.toLocaleString() : "0";
  }

  function timeLabel(value) {
    if (!value) return "n/a";
    try { return new Date(value).toLocaleString(); } catch { return String(value); }
  }

  function jobSchedule(job) {
    const value = job.schedule || job.cron || job.description || job.payload || "schedule unavailable";
    if (typeof value === "string") return value;
    try { return JSON.stringify(value); } catch { return String(value); }
  }

  function useMatrix() {
    const [state, setState] = useState({ loading: true, data: null, error: null });
    function load() {
      setState(function (prev) { return { loading: true, data: prev.data, error: null }; });
      SDK.fetchJSON("/api/plugins/hermes-agent-matrix/matrix")
        .then(function (data) { setState({ loading: false, data, error: null }); })
        .catch(function (error) { setState({ loading: false, data: null, error: String(error.message || error) }); });
    }
    useEffect(load, []);
    return [state, load];
  }

  function SourceCard({ agent, selected, onSelect }) {
    const topModel = (agent.models && agent.models[0] && agent.models[0][0]) || "model";
    return e("button", {
      type: "button",
      onClick: function () { onSelect(agent.id); },
      className: [
        "w-full rounded-md border p-3 text-left transition-colors",
        selected ? "border-primary bg-primary/10" : "border-border bg-background/30 hover:bg-foreground/5",
      ].join(" "),
    },
      e("div", { className: "flex items-center justify-between gap-3" },
        e("strong", { className: "text-sm" }, agent.name || agent.id),
        e(Badge, { variant: selected ? "default" : "outline" }, fmt(agent.sessions)),
      ),
      e("div", { className: "mt-2 text-xs text-muted-foreground" },
        fmt(agent.tool_calls), " tool calls / ", topModel,
      ),
      e("div", { className: "mt-1 text-xs text-muted-foreground" }, timeLabel(agent.latest_at)),
    );
  }

  function DetailPanel({ agent, sessions, tools, jobs, skills }) {
    if (!agent) {
      return e(Card, null, e(CardContent, { className: "py-8 text-sm text-muted-foreground" }, "No source selected."));
    }
    const matchingSessions = sessions.filter(function (session) { return session.source === agent.id; }).slice(0, 8);
    const matchingTools = tools.filter(function (tool) { return tool.source === agent.id; }).slice(0, 8);
    const models = agent.models || [];

    return e("div", { className: "flex flex-col gap-4" },
      e(Card, null,
        e(CardHeader, null,
          e("div", { className: "flex items-center justify-between gap-3" },
            e("div", null,
              e(CardTitle, { className: "text-base" }, agent.name || agent.id),
              e("p", { className: "mt-1 text-xs text-muted-foreground" }, "Hermes source profile generated from recent sessions."),
            ),
            e(Badge, { variant: "outline" }, fmt(agent.sessions) + " sessions"),
          ),
        ),
        e(CardContent, null,
          e("div", { className: "grid gap-3 md:grid-cols-3" },
            e("div", { className: "rounded-md border border-border bg-background/30 p-3" },
              e("div", { className: "text-xs text-muted-foreground" }, "Tool calls"),
              e("div", { className: "mt-1 text-xl font-semibold" }, fmt(agent.tool_calls)),
            ),
            e("div", { className: "rounded-md border border-border bg-background/30 p-3" },
              e("div", { className: "text-xs text-muted-foreground" }, "Last activity"),
              e("div", { className: "mt-1 text-sm font-medium" }, timeLabel(agent.latest_at)),
            ),
            e("div", { className: "rounded-md border border-border bg-background/30 p-3" },
              e("div", { className: "text-xs text-muted-foreground" }, "Known skills"),
              e("div", { className: "mt-1 text-xl font-semibold" }, fmt(skills.total)),
            ),
          ),
          e("div", { className: "mt-4" },
            e("div", { className: "mb-2 text-xs uppercase tracking-wide text-muted-foreground" }, "Model mix"),
            models.length ? e("div", { className: "flex flex-wrap gap-2" },
              models.map(function (entry) {
                return e(Badge, { key: entry[0], variant: "outline" }, entry[0] + " x " + entry[1]);
              }),
            ) : e("div", { className: "text-sm text-muted-foreground" }, "No model data yet."),
          ),
        ),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-2" },
        e(Card, null,
          e(CardHeader, null, e(CardTitle, { className: "text-base" }, "Recent sessions")),
          e(CardContent, { className: "space-y-2" },
            matchingSessions.length ? matchingSessions.map(function (session) {
              return e("div", { key: session.id, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                e("div", { className: "text-sm font-medium" }, session.title || session.preview || session.id),
                e("div", { className: "mt-1 text-xs text-muted-foreground" },
                  timeLabel(session.last_active_iso), " / ", session.model || "model", " / ", fmt(session.tool_call_count), " tools",
                ),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No recent sessions for this source."),
          ),
        ),
        e(Card, null,
          e(CardHeader, null, e(CardTitle, { className: "text-base" }, "Tool lane")),
          e(CardContent, { className: "space-y-2" },
            matchingTools.length ? matchingTools.map(function (tool, idx) {
              return e("div", { key: tool.session_id + idx, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                e("div", { className: "flex items-center justify-between gap-3 text-sm" },
                  e("strong", null, (tool.tools || []).join(", ")),
                  e("span", { className: "text-xs text-muted-foreground" }, timeLabel(tool.timestamp_iso)),
                ),
                tool.preview && e("div", { className: "mt-1 text-xs text-muted-foreground" }, tool.preview),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No recent tool calls for this source."),
          ),
        ),
      ),
      e(Card, null,
        e(CardHeader, null,
          e("div", { className: "flex items-center justify-between gap-3" },
            e(CardTitle, { className: "text-base" }, "Cron assignment"),
            e(Badge, { variant: "outline" }, fmt(jobs.length) + " jobs"),
          ),
        ),
        e(CardContent, { className: "space-y-2" },
          jobs.length ? jobs.slice(0, 8).map(function (job, idx) {
            return e("div", { key: job.id || idx, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
              e("div", { className: "flex items-center justify-between gap-3 text-sm" },
                e("strong", null, job.name || job.id || "Unnamed job"),
                e(Badge, { variant: job.enabled === false ? "outline" : "default" }, job.enabled === false ? "paused" : "active"),
              ),
              e("div", { className: "mt-1 text-xs text-muted-foreground" },
                jobSchedule(job),
              ),
            );
          }) : e("div", { className: "text-sm text-muted-foreground" }, "No cron jobs found."),
        ),
      ),
    );
  }

  function AgentMatrixPage() {
    const [state, reload] = useMatrix();
    const data = state.data || {};
    const agents = data.agents || [];
    const [selectedId, setSelectedId] = useState("");
    const selected = useMemo(function () {
      return agents.find(function (agent) { return agent.id === (selectedId || (agents[0] && agents[0].id)); });
    }, [agents, selectedId]);

    useEffect(function () {
      if (!selectedId && agents[0]) setSelectedId(agents[0].id);
    }, [agents, selectedId]);

    return e("div", { className: "flex flex-col gap-6" },
      e("div", { className: "flex flex-wrap items-center justify-between gap-3" },
        e("div", null,
          e("h1", { className: "text-xl font-semibold" }, "Agent Matrix"),
          e("p", { className: "mt-1 text-sm text-muted-foreground" },
            "A Hermes-native version of the XLZ_OS agent workbench, grouped by session source.",
          ),
        ),
        e(Button, { onClick: reload, disabled: state.loading }, state.loading ? "Refreshing..." : "Refresh"),
      ),
      state.error && e(Card, { className: "border-destructive" },
        e(CardContent, { className: "py-4 text-sm text-destructive" }, state.error),
      ),
      e("div", { className: "grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]" },
        e(Card, null,
          e(CardHeader, null,
            e("div", { className: "flex items-center justify-between gap-3" },
              e(CardTitle, { className: "text-base" }, "Sources"),
              e(Badge, { variant: "outline" }, fmt(agents.length)),
            ),
          ),
          e(CardContent, { className: "space-y-2" },
            agents.length ? agents.map(function (agent) {
              return e(SourceCard, {
                key: agent.id,
                agent: agent,
                selected: selected && selected.id === agent.id,
                onSelect: setSelectedId,
              });
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No session sources found yet."),
          ),
        ),
        e(DetailPanel, {
          agent: selected,
          sessions: data.recent_sessions || [],
          tools: data.recent_tool_calls || [],
          jobs: data.cron_jobs || [],
          skills: data.skills || { total: 0 },
        }),
      ),
    );
  }

  window.__HERMES_PLUGINS__.register("hermes-agent-matrix", AgentMatrixPage);
})();
