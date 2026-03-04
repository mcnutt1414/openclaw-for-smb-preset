# Schedule Page Redesign (Cron Reframe)

## Goal

Reframe the Cron Jobs page as an approachable "Schedule" page for SMB operators. Same data model and cron engine, friendlier presentation. Think CEO scheduling employee tasks, not sysadmin managing cron.

## Naming Changes

| Current                         | New                                                 |
| ------------------------------- | --------------------------------------------------- |
| Tab: "Cron Jobs"                | "Schedule"                                          |
| Subtitle                        | "Manage your agent's recurring tasks and routines." |
| "Payload"                       | "Task"                                              |
| "systemEvent" / "agentTurn"     | "Quick note" / "Full task"                          |
| "Session target: main/isolated" | "Run style: Quick check / Deep work"                |
| "Wake mode"                     | Hidden in Advanced                                  |
| "Schedule kind: at/every/cron"  | "When: Once / Repeating / Custom schedule"          |
| "Delivery"                      | "Notify me"                                         |
| "announce/webhook/none"         | "Send summary / Webhook / Don't notify"             |

## Layout

### Page structure

1. **Header**: "Schedule" title + [+ New Task] button
2. **Summary strip**: Enabled status, task count, next run time
3. **Card grid**: 3-column responsive grid of task cards
4. **Run history**: Collapsible section below cards

### Task cards

Each card shows:

- Task name (bold)
- 1-line task preview (truncated)
- Human-readable schedule ("Every day at 9am")
- Status dot: green=active, gray=paused, red=last error
- Enable/disable toggle
- Overflow menu: Edit, Clone, Run now, History, Delete

Click card to open edit modal.

### Create/Edit modal

Centered modal overlay with friendly form:

- Task name (required)
- What should the agent do? (textarea, required)
- When? (preset selector: Every day/week/hour, Once at, Custom cron)
- Run style (Quick check / Deep work radio)
- Notify me (Send summary / Webhook / Don't notify)
- Advanced section (collapsible): cron expression, model, thinking level, wake mode, stagger, agent ID, delete-after-run, timeout

All existing form fields preserved, just reorganized.

## What Changes

- `navigation.ts`: rename "cron" tab to "schedule" (Tab type, paths, icons)
- `views/cron.ts`: rewrite layout to card grid + modal form
- `styles/components.css`: replace cron layout styles with card grid + modal
- `i18n/locales/*.ts`: update tab name, add friendly labels
- `app-render.ts`: update references from "cron" to "schedule"
- `app.ts`, `app-view-state.ts`: rename cron-related state if needed

## What Stays the Same

- `controllers/cron.ts`: all data loading, mutations, form building unchanged
- `types.ts`: CronJob, CronSchedule, CronPayload types unchanged
- `ui-types.ts`: CronFormState unchanged
- Backend/RPC: no changes
- All existing functionality accessible (power-user fields in Advanced)
