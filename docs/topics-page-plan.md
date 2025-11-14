# Topics Page Refactor Plan

## Data flow overview

1. `useTopics(user)` retrieves the raw topic records (name, knowledge sliders, field, notes, resources, etc.). The hook already supports sorting and provides `fetchTopics` for refreshes.
2. `useTopicMetrics(user?.id, topicIds)` calls the `get_topic_metrics` RPC once with the current topic ids. The hook returns:
   - `metrics`: `Record<topicId, { totalSeconds, weekSeconds, monthSeconds, sessionCount, weekSessionCount, monthSessionCount, streakDays, lastSessionAt, goalProgress }>`
   - `loading` / `error` state for gating skeletons.
3. The Topics page will memoize `topicIds` from step 1 and merge both sources:
   ```ts
   const topicIds = useMemo(() => topics.map((topic) => topic.id), [topics]);
   const { metrics, loading: metricsLoading } = useTopicMetrics(user?.id ?? null, topicIds);
   const augmentedTopics = useMemo(() => (
     topics.map((topic) => ({
       topic,
       metrics: metrics[topic.id],
     }))
   ), [topics, metrics]);
   ```
4. Derived selectors (search/filter/sort) run on `augmentedTopics` only, so we do not need additional Supabase queries when users interact with the toolbar.
5. Action handlers (start session, edit, delete) stay in `app/topics/page.js` and are passed down to tiles/detail panel. `TopicSidebar` continues to handle create/edit forms, while the new detail drawer is read-only until we hook edit-in-place.

## Component responsibilities

- `TopicStatsHeader`: consumes `topics` + `metrics` to render KPI cards (total count, total hours, active this week, session count). Shows skeletons while `metricsLoading` is true.
- `TopicToolbar`: controlled search + sort + filter inputs built with custom UI primitives (text field + dropdowns + CTA button).
- `TopicMicroCard`: compact tile for each topic with micro-analytics and hover quick-actions (start session / edit / delete). It reads knowledge sliders from the topic record and metrics (time, sessions, streak, goal progress).
- `TopicDetailPanel`: right-side slide-over fed by the currently selected topic + metrics for deeper context (stats grid, metadata, knowledge breakdown, notes, resources, mentor prompt).

These components set the stage for replacing the old `FieldSection`/`TopicCard` list without disrupting the existing CRUD hooks.
