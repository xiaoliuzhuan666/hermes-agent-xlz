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
      SDK.fetchJSON("/api/plugins/hermes-learning/snapshot")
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

  function LearningPage() {
    const [state, reload] = useSnapshot();
    const data = state.data || {};
    const summary = data.summary || {};
    const skills = data.skills || { items: [], counts: {} };
    const memory = data.memory || { stores: [] };
    const sessions = data.learning_sessions || [];
    const topTools = data.top_tools || [];

    return e("div", { className: "flex flex-col gap-6" },
      e("div", { className: "flex flex-wrap items-center justify-between gap-3" },
        e("div", null,
          e("h1", { className: "text-xl font-semibold" }, "Learning"),
          e("p", { className: "mt-1 text-sm text-muted-foreground" },
            "A Hermes-native learning board for skills, memory stores, tool habits, and learning-like sessions.",
          ),
        ),
        e(Button, { onClick: reload, disabled: state.loading }, state.loading ? "Refreshing..." : "Refresh"),
      ),
      state.error && e(Card, { className: "border-destructive" },
        e(CardContent, { className: "py-4 text-sm text-destructive" }, state.error),
      ),
      e("div", { className: "grid gap-3 md:grid-cols-5" },
        e(Metric, { label: "Scanned", value: fmt(summary.sessions_scanned), sub: "recent sessions" }),
        e(Metric, { label: "Learning hits", value: fmt(summary.learning_sessions), sub: "keyword matched" }),
        e(Metric, { label: "Skills", value: fmt(summary.skills_total), sub: "user + bundled" }),
        e(Metric, { label: "Memory stores", value: fmt(summary.memory_stores), sub: "detected paths" }),
        e(Metric, { label: "Tool variety", value: fmt(summary.distinct_tools), sub: "recent tool names" }),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-2" },
        e(Card, null,
          e(CardHeader, null,
            e("div", { className: "flex items-center justify-between gap-3" },
              e(CardTitle, { className: "text-base" }, "Memory Stores"),
              e(Badge, { variant: "outline" }, fmt((memory.stores || []).length)),
            ),
          ),
          e(CardContent, { className: "space-y-2" },
            (memory.stores || []).length ? memory.stores.map(function (store) {
              return e("div", { key: store.path, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                e("div", { className: "text-sm font-medium" }, store.path),
                e("div", { className: "mt-1 text-xs text-muted-foreground" },
                  store.type, store.files != null ? " / " + fmt(store.files) + " files" : "",
                  store.size != null ? " / " + fmt(store.size) + " bytes" : "",
                  " / ", timeLabel(store.modified_at),
                ),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No memory store paths were detected."),
          ),
        ),
        e(Card, null,
          e(CardHeader, null,
            e("div", { className: "flex items-center justify-between gap-3" },
              e(CardTitle, { className: "text-base" }, "Skill Inventory"),
              e(Badge, { variant: "outline" }, fmt(skills.total)),
            ),
          ),
          e(CardContent, null,
            e("div", { className: "mb-3 flex flex-wrap gap-2" },
              Object.keys(skills.counts || {}).map(function (key) {
                return e(Badge, { key: key, variant: "outline" }, key + " x " + skills.counts[key]);
              }),
            ),
            e("div", { className: "grid gap-2 md:grid-cols-2" },
              (skills.items || []).slice(0, 12).map(function (skill) {
                return e("div", { key: skill.source + skill.path, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                  e("div", { className: "text-sm font-medium" }, skill.name),
                  e("div", { className: "mt-1 text-xs text-muted-foreground" }, skill.source, " / ", skill.path),
                );
              }),
            ),
          ),
        ),
      ),
      e("div", { className: "grid gap-4 xl:grid-cols-2" },
        e(Card, null,
          e(CardHeader, null,
            e("div", { className: "flex items-center justify-between gap-3" },
              e(CardTitle, { className: "text-base" }, "Learning-like Sessions"),
              e(Badge, { variant: "outline" }, fmt(sessions.length)),
            ),
          ),
          e(CardContent, { className: "space-y-2" },
            sessions.length ? sessions.map(function (session) {
              return e("div", { key: session.id, className: "rounded-md border border-border bg-background/30 px-3 py-2" },
                e("div", { className: "text-sm font-medium" }, session.title || session.preview || session.id),
                e("div", { className: "mt-1 text-xs text-muted-foreground" },
                  timeLabel(session.last_active_iso), " / ", session.source || "source", " / ", session.model || "model",
                ),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No learning-like sessions found in the recent sample."),
          ),
        ),
        e(Card, null,
          e(CardHeader, null, e(CardTitle, { className: "text-base" }, "Tool Habits")),
          e(CardContent, { className: "space-y-2" },
            topTools.length ? topTools.map(function (entry) {
              return e("div", { key: entry[0], className: "flex items-center justify-between rounded-md border border-border bg-background/30 px-3 py-2 text-sm" },
                e("strong", null, entry[0]),
                e("span", { className: "text-muted-foreground" }, fmt(entry[1])),
              );
            }) : e("div", { className: "text-sm text-muted-foreground" }, "No tool usage found."),
          ),
        ),
      ),
    );
  }

  window.__HERMES_PLUGINS__.register("hermes-learning", LearningPage);
})();
