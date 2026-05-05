(function () {
  "use strict";

  const SDK = window.__HERMES_PLUGIN_SDK__;
  const { React } = SDK;
  const { Card, CardHeader, CardTitle, CardContent, Badge, Button } = SDK.components;
  const { useEffect, useState } = SDK.hooks;

  const e = React.createElement;

  function fmtNumber(value) {
    const num = Number(value || 0);
    return Number.isFinite(num) ? num.toLocaleString() : "0";
  }

  function fmtTime(value) {
    if (!value) return "n/a";
    try { return new Date(value).toLocaleString(); } catch { return String(value); }
  }

  function Metric({ label, value, sub }) {
    return e("div", { className: "rounded-md border border-border bg-background/35 p-3" },
      e("div", { className: "text-xs uppercase tracking-wide text-muted-foreground" }, label),
      e("div", { className: "mt-1 text-2xl font-semibold" }, value),
      sub && e("div", { className: "mt-1 text-xs text-muted-foreground" }, sub),
    );
  }

  function Section({ title, right, children }) {
    return e(Card, null,
      e(CardHeader, null,
        e("div", { className: "flex items-center justify-between gap-3" },
          e(CardTitle, { className: "text-base" }, title),
          right,
        ),
      ),
      e(CardContent, null, children),
    );
  }

  function useSummary() {
    const [state, setState] = useState({ loading: true, data: null, error: null });
    function load() {
      setState(function (prev) { return { loading: true, data: prev.data, error: null }; });
      SDK.fetchJSON("/api/plugins/hermes-control/summary")
        .then(function (data) { setState({ loading: false, data, error: null }); })
        .catch(function (error) { setState({ loading: false, data: null, error: String(error.message || error) }); });
    }
    useEffect(load, []);
    return [state, load];
  }

  function ControlPage() {
    const [state, reload] = useSummary();
    const data = state.data || {};
    const sessionStats = data.sessions || {};
    const totals = sessionStats.totals || {};
    const sources = sessionStats.sources || [];
    const sessions = data.recent_sessions || [];
    const tools = data.recent_tool_calls || [];
    const cron = data.cron_jobs || [];
    const logs = data.logs || {};
    const alertLines = Object.keys(logs).flatMap(function (key) {
      return (logs[key].error_lines || []).map(function (line) { return key + ": " + line; });
    }).slice(-6);

    return e("div", { className: "flex flex-col gap-6" },
      e("div", { className: "flex flex-wrap items-center justify-between gap-3" },
        e("div", null,
          e("div", { className: "flex items-center gap-2" },
            e("h1", { className: "text-xl font-semibold" }, "Hermes Control"),
            e(Badge, { variant: "outline" }, "read-only"),
          ),
          e("p", { className: "mt-1 text-sm text-muted-foreground" },
            "Runtime, sessions, tool activity, cron, and log signals in one cockpit-style view.",
          ),
        ),
        e(Button, { onClick: reload, disabled: state.loading }, state.loading ? "Refreshing..." : "Refresh"),
      ),
      state.error && e(Card, { className: "border-destructive" },
        e(CardContent, { className: "py-4 text-sm text-destructive" }, state.error),
      ),
      e("div", { className: "grid gap-3 md:grid-cols-4" },
        e(Metric, { label: "Sessions", value: fmtNumber(totals.sessions), sub: "last 30 days" }),
        e(Metric, { label: "Tool calls", value: fmtNumber(totals.tool_calls), sub: fmtNumber(totals.messages) + " messages" }),
        e(Metric, { label: "Tokens", value: fmtNumber((totals.input_tokens || 0) + (totals.output_tokens || 0)), sub: "input + output" }),
        e(Metric, { label: "Cron jobs", value: fmtNumber(cron.length), sub: cron.filter(function (job) { return job.enabled !== false; }).length + " active" }),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-2" },
        e(Section, { title: "Execution Sources", right: e(Badge, { variant: "outline" }, sources.length + " sources") },
          e("div", { className: "space-y-2" },
            sources.length ? sources.map(function (source) {
              return e("div", { key: source.source, className: "flex items-center justify-between rounded-md border border-border bg-background/30 px-3 py-2 text-sm" },
                e("div", null,
                  e("div", { className: "font-medium" }, source.source || "unknown"),
                  e("div", { className: "text-xs text-muted-foreground" }, "last seen " + fmtTime(source.last_seen_iso)),
                ),
                e("div", { className: "text-right text-xs text-muted-foreground" },
                  e("div", fmtNumber(source.sessions) + " sessions"),
                  e("div", fmtNumber(source.tool_calls) + " tool calls"),
                ),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No session source data yet."),
          ),
        ),
        e(Section, { title: "Recent Tool Activity", right: e(Badge, { variant: "outline" }, tools.length + " events") },
          e("div", { className: "space-y-2" },
            tools.length ? tools.slice(0, 8).map(function (item, idx) {
              return e("div", { key: item.session_id + idx, className: "rounded-md border border-border bg-background/30 p-3" },
                e("div", { className: "flex items-center justify-between gap-3 text-sm" },
                  e("strong", null, (item.tools || []).join(", ")),
                  e("span", { className: "text-xs text-muted-foreground" }, fmtTime(item.timestamp_iso)),
                ),
                e("div", { className: "mt-1 text-xs text-muted-foreground" }, item.source || "unknown", " / ", item.model || "model"),
                item.preview && e("div", { className: "mt-2 text-xs text-muted-foreground" }, item.preview),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No recent tool calls found."),
          ),
        ),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-2" },
        e(Section, { title: "Recent Sessions", right: e(Badge, { variant: "outline" }, sessions.length + " latest") },
          e("div", { className: "space-y-2" },
            sessions.length ? sessions.map(function (session) {
              return e("div", { key: session.id, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                e("div", { className: "flex items-center justify-between gap-3 text-sm" },
                  e("strong", null, session.title || session.preview || session.id),
                  e("span", { className: "text-xs text-muted-foreground" }, fmtTime(session.last_active_iso)),
                ),
                e("div", { className: "mt-1 text-xs text-muted-foreground" },
                  session.source || "unknown", " / ", session.model || "model", " / ", fmtNumber(session.tool_call_count), " tools",
                ),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No sessions found."),
          ),
        ),
        e(Section, { title: "Log Alerts", right: e(Badge, { variant: alertLines.length ? "destructive" : "outline" }, alertLines.length + " lines") },
          e("div", { className: "space-y-2" },
            alertLines.length ? alertLines.map(function (line, idx) {
              return e("pre", { key: idx, className: "overflow-hidden rounded-md border border-border bg-background/40 p-2 text-xs text-muted-foreground" }, line);
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No warning or error lines in the current log tail."),
          ),
        ),
      ),
    );
  }

  window.__HERMES_PLUGINS__.register("hermes-control", ControlPage);
})();
