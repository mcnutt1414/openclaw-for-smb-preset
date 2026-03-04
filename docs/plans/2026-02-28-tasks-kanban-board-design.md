# Agent Tasks Kanban Board

## Goal

Separate one-time tasks from the Schedule page into a dedicated "Tasks" kanban board. The Schedule page keeps recurring tasks only. Both share the same cron engine and API — different UI presentation, same data model.

## Mental Model

CEO assigns one-off tasks to their agent. Tasks flow through columns: Queued, Running, Done, Failed. Quick to create, easy to track progress.

## Layout

### Page structure

1. **Header**: "Tasks" title + [+ New Task] button
2. **Kanban board**: 4-column horizontal layout with task cards

### Kanban columns

| Column  | Filter logic                                  | Card color  |
| ------- | --------------------------------------------- | ----------- |
| Queued  | `enabled`, no `lastRunAtMs`, no `runningAtMs` | default     |
| Running | `runningAtMs` is set                          | blue accent |
| Done    | `lastStatus === "ok"`                         | green dot   |
| Failed  | `lastStatus === "error"`                      | red dot     |

Paused tasks (`enabled: false`, not yet run) show in Queued column with a muted style.

### Task cards

Each card shows:

- Task name (bold)
- 1-line task preview (truncated to 80 chars)
- Time created (relative: "2h ago")
- Status dot matching column
- Actions: Run now (queued only), Retry (failed only), Edit, Delete

### Quick-add form

Inline form at top of Queued column (or modal, same pattern as Schedule):

- Task name (required)
- What should the agent do? (textarea, required)
- Run style: Quick check / Deep work (radio)
- Advanced (collapsible): model, thinking level, notification, agent ID

### Defaults for tasks created from kanban

- `schedule.kind: "at"`, `at: new Date().toISOString()` (run immediately)
- `deleteAfterRun: false` (persist in Done column)
- `sessionTarget: "isolated"` (Deep work default)
- `payloadKind: "agentTurn"`

## What Changes

- `navigation.ts`: add "tasks" to Tab type, USER_TAB_GROUPS, TAB_PATHS, iconForTab
- `views/tasks.ts`: new file — kanban board view
- `views/cron.ts`: filter out `schedule.kind === "at"` jobs from card grid
- `styles/components.css`: add kanban board + task card styles
- `i18n/locales/*.ts`: add "tasks" tab name, subtitle, column labels
- `app-render.ts`: add tasks tab rendering with props wiring
- `app-view-state.ts`: no new state needed — reuses cronJobs, cronForm, handlers
- `navigation.test.ts`: update USER_TAB_GROUPS test to include "tasks"

## What Stays the Same

- `controllers/cron.ts`: all mutations unchanged (addCronJob, toggleCronJob, etc.)
- `types.ts`: CronJob, CronSchedule types unchanged
- `ui-types.ts`: CronFormState unchanged
- Backend/RPC: no changes
- Schedule page functionality for recurring tasks
