(function () {
  "use strict";

  const SDK = window.__HERMES_PLUGIN_SDK__;
  const { React } = SDK;
  const { Card, CardHeader, CardTitle, CardContent, Badge, Button } = SDK.components;
  const { useEffect, useState } = SDK.hooks;
  const e = React.createElement;

  function fmt(value) {
    const num = Number(value || 0);
    return Number.isFinite(num) ? num.toLocaleString() : "0";
  }

  function timeLabel(value) {
    if (!value) return "n/a";
    try { return new Date(value).toLocaleString(); } catch { return String(value); }
  }

  function useSnapshot() {
    const [state, setState] = useState({ loading: true, data: null, error: null });
    function load() {
      setState(function (prev) { return { loading: true, data: prev.data, error: null }; });
      SDK.fetchJSON("/api/plugins/hermes-ingestion/snapshot")
        .then(function (data) { setState({ loading: false, data, error: null }); })
        .catch(function (error) { setState({ loading: false, data: null, error: String(error.message || error) }); });
    }
    useEffect(load, []);
    return [state, load];
  }

  function Metric({ label, value, sub }) {
    return e("div", { className: "rounded-md border border-border bg-background/35 p-3" },
      e("div", { className: "text-xs uppercase tracking-wide text-muted-foreground" }, label),
      e("div", { className: "mt-1 text-2xl font-semibold" }, value),
      sub && e("div", { className: "mt-1 text-xs text-muted-foreground" }, sub),
    );
  }

  function IngestionPage() {
    const [state, reload] = useSnapshot();
    const data = state.data || {};
    const summary = data.summary || {};
    const calls = data.recent_ingestion || [];
    const counts = data.tool_counts || [];
    const sessions = data.recent_sessions || [];
    const alerts = data.log_alerts || [];

    return e("div", { className: "flex flex-col gap-6" },
      e("div", { className: "flex flex-wrap items-center justify-between gap-3" },
        e("div", null,
          e("h1", { className: "text-xl font-semibold" }, "Ingestion"),
          e("p", { className: "mt-1 text-sm text-muted-foreground" },
            "A Hermes-native data intelligence board based on file, terminal, search, browser, and log signals.",
          ),
        ),
        e(Button, { onClick: reload, disabled: state.loading }, state.loading ? "Refreshing..." : "Refresh"),
      ),
      state.error && e(Card, { className: "border-destructive" },
        e(CardContent, { className: "py-4 text-sm text-destructive" }, state.error),
      ),
      e("div", { className: "grid gap-3 md:grid-cols-4" },
        e(Metric, { label: "Tool calls", value: fmt(summary.recent_tool_calls), sub: "recent sample" }),
        e(Metric, { label: "Ingestion calls", value: fmt(summary.ingestion_like_calls), sub: "file/search/browser/terminal" }),
        e(Metric, { label: "Sources", value: fmt(summary.distinct_sources), sub: "session source types" }),
        e(Metric, { label: "Log alerts", value: fmt(summary.log_alerts), sub: "warning/error tail" }),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]" },
        e(Card, null,
          e(CardHeader, null,
            e("div", { className: "flex items-center justify-between gap-3" },
              e(CardTitle, { className: "text-base" }, "Recent Data Flow"),
              e(Badge, { variant: "outline" }, fmt(calls.length) + " events"),
            ),
          ),
          e(CardContent, { className: "space-y-2" },
            calls.length ? calls.map(function (item, idx) {
              return e("div", { key: item.session_id + idx, className: "rounded-md border border-border bg-background/30 p-3" },
                e("div", { className: "flex items-center justify-between gap-3 text-sm" },
                  e("strong", null, (item.tools || []).join(", ")),
                  e("span", { className: "text-xs text-muted-foreground" }, timeLabel(item.timestamp_iso)),
                ),
                e("div", { className: "mt-1 text-xs text-muted-foreground" },
                  item.source || "source", " / ", item.model || "model",
                ),
                item.preview && e("div", { className: "mt-2 text-xs text-muted-foreground" }, item.preview),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No ingestion-like tool calls found."),
          ),
        ),
        e("div", { className: "flex flex-col gap-4" },
          e(Card, null,
            e(CardHeader, null, e(CardTitle, { className: "text-base" }, "Tool Mix")),
            e(CardContent, { className: "space-y-2" },
              counts.length ? counts.map(function (entry) {
                return e("div", { key: entry[0], className: "flex items-center justify-between rounded-md border border-border bg-background/30 px-3 py-2 text-sm" },
                  e("strong", null, entry[0]),
                  e("span", { className: "text-muted-foreground" }, fmt(entry[1])),
                );
              }) : e("div", { className: "text-sm text-muted-foreground" }, "No tool mix yet."),
            ),
          ),
          e(Card, null,
            e(CardHeader, null,
              e("div", { className: "flex items-center justify-between gap-3" },
                e(CardTitle, { className: "text-base" }, "Alerts"),
                e(Badge, { variant: alerts.length ? "destructive" : "outline" }, fmt(alerts.length)),
              ),
            ),
            e(CardContent, { className: "space-y-2" },
              alerts.length ? alerts.slice(-8).map(function (line, idx) {
                return e("pre", { key: idx, className: "max-h-20 overflow-hidden rounded-md border border-border bg-background/40 p-2 text-xs text-muted-foreground" }, line);
              }) : e("div", { className: "text-sm text-muted-foreground" }, "No warnings or errors in the current tail."),
            ),
          ),
        ),
      ),
      e(Card, null,
        e(CardHeader, null,
          e("div", { className: "flex items-center justify-between gap-3" },
            e(CardTitle, { className: "text-base" }, "Session Queue"),
            e(Badge, { variant: "outline" }, fmt(sessions.length)),
          ),
        ),
        e(CardContent, { className: "grid gap-2 md:grid-cols-2" },
          sessions.length ? sessions.map(function (session) {
            return e("div", { key: session.id, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
              e("div", { className: "text-sm font-medium" }, session.title || session.preview || session.id),
              e("div", { className: "mt-1 text-xs text-muted-foreground" },
                timeLabel(session.last_active_iso), " / ", session.source || "source", " / ", fmt(session.tool_call_count), " tools",
              ),
            );
          }) : e("div", { className: "text-sm text-muted-foreground" }, "No recent sessions found."),
        ),
      ),
    );
  }

  window.__HERMES_PLUGINS__.register("hermes-ingestion", IngestionPage);
})();
