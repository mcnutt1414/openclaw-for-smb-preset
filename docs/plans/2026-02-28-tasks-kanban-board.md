# Tasks Kanban Board Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a "Tasks" tab with a kanban board for one-time agent tasks, separated from the recurring-only Schedule page.

**Architecture:** New "tasks" tab in navigation that filters `cronJobs` for `schedule.kind === "at"`. Same cron engine, same AppViewState, same controller — different view. The kanban view renders jobs into columns (Queued / Running / Done / Failed) based on `CronJobState`. The Schedule page filters out `schedule.kind === "at"` jobs so the two views don't overlap. A simplified "quick add" form on the Tasks page defaults to `deleteAfterRun: false` and `schedule.kind: "at"` with immediate execution.

**Tech Stack:** Lit, TypeScript, Vitest, CSS

---

### Task 1: Add "tasks" tab to navigation

**Files:**

- Modify: `ui/src/ui/navigation.ts:4-50` (Tab type, USER_TAB_GROUPS, TAB_PATHS, iconForTab)
- Modify: `ui/src/ui/navigation.test.ts`

**Step 1: Update the navigation test to include "tasks"**

In `ui/src/ui/navigation.test.ts`, update the `USER_TAB_GROUPS` test (line 193-195) to expect "tasks":

```typescript
it("USER_TAB_GROUPS contains end-user tabs", () => {
  const userTabs = USER_TAB_GROUPS.flatMap((g) => g.tabs);
  expect(userTabs).toEqual(["chat", "channels", "sessions", "usage", "skills", "tasks", "cron"]);
});
```

Add a new test for `iconForTab("tasks")`:

```typescript
expect(iconForTab("tasks")).toBe("check");
```

And update the `titleForTab` test (line 63) to also check tasks:

```typescript
expect(titleForTab("tasks")).toBe("Tasks");
```

**Step 2: Run test to verify it fails**

Run: `pnpm test ui/src/ui/navigation.test.ts`
Expected: FAIL — `"tasks"` not in Tab type

**Step 3: Add "tasks" to navigation.ts**

In `ui/src/ui/navigation.ts`:

Add `"tasks"` to the `Tab` type union:

```typescript
export type Tab =
  | "agents"
  | "overview"
  | "channels"
  | "instances"
  | "sessions"
  | "usage"
  | "cron"
  | "tasks"
  | "skills"
  | "nodes"
  | "chat"
  | "config"
  | "debug"
  | "logs";
```

Add `"tasks"` to `USER_TAB_GROUPS` control group (before "cron"):

```typescript
export const USER_TAB_GROUPS = [
  { label: "chat", tabs: ["chat"] },
  {
    label: "control",
    tabs: ["channels", "sessions", "usage", "skills", "tasks", "cron"],
  },
] as const;
```

Add to `TAB_PATHS`:

```typescript
tasks: "/tasks",
```

Add to `iconForTab` switch:

```typescript
case "tasks":
  return "check";
```

**Step 4: Run test to verify it passes**

Run: `pnpm test ui/src/ui/navigation.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
scripts/committer "Control UI: add tasks tab to navigation" ui/src/ui/navigation.ts ui/src/ui/navigation.test.ts
```

---

### Task 2: Add i18n labels for Tasks tab

**Files:**

- Modify: `ui/src/i18n/locales/en.ts`
- Modify: `ui/src/i18n/locales/de.ts`
- Modify: `ui/src/i18n/locales/pt-BR.ts`
- Modify: `ui/src/i18n/locales/zh-CN.ts`
- Modify: `ui/src/i18n/locales/zh-TW.ts`

**Step 1: Add English labels**

In `ui/src/i18n/locales/en.ts`:

In the `tabs` section, add:

```typescript
tasks: "Tasks",
```

In the `subtitles` section, add:

```typescript
tasks: "One-time tasks for your agent to complete.",
```

**Step 2: Add labels to all other locale files**

In each locale's `tabs` section, add:

- `de.ts`: `tasks: "Aufgaben",`
- `pt-BR.ts`: `tasks: "Tarefas",`
- `zh-CN.ts`: `tasks: "任务",`
- `zh-TW.ts`: `tasks: "任務",`

In each locale's `subtitles` section, add:

- `de.ts`: `tasks: "Einmalige Aufgaben für Ihren Agenten.",`
- `pt-BR.ts`: `tasks: "Tarefas únicas para seu agente completar.",`
- `zh-CN.ts`: `tasks: "代理待完成的一次性任务。",`
- `zh-TW.ts`: `tasks: "代理待完成的一次性任務。",`

**Step 3: Run type-check**

Run: `pnpm build`
Expected: PASS (or fail on missing views/app-render wiring — that's OK, we'll add it next)

**Step 4: Commit**

```bash
scripts/committer "Control UI: add tasks tab i18n labels" ui/src/i18n/locales/en.ts ui/src/i18n/locales/de.ts ui/src/i18n/locales/pt-BR.ts ui/src/i18n/locales/zh-CN.ts ui/src/i18n/locales/zh-TW.ts
```

---

### Task 3: Create the Tasks kanban view

**Files:**

- Create: `ui/src/ui/views/tasks.ts`

**Step 1: Create the tasks view file**

Create `ui/src/ui/views/tasks.ts` with the kanban board. The view reuses the same `CronProps` interface from `views/cron.ts` — it receives the full cron state and filters client-side for `schedule.kind === "at"` jobs.

```typescript
import { html, nothing } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { CronJob } from "../types.ts";
import type { CronFormState } from "../ui-types.ts";
import type { CronProps } from "./cron.ts";

/* ---- Column classification ---- */

type TaskColumn = "queued" | "running" | "done" | "failed";

function classifyTask(job: CronJob): TaskColumn {
  if (job.state?.runningAtMs) {
    return "running";
  }
  if (job.state?.lastStatus === "error") {
    return "failed";
  }
  if (job.state?.lastStatus === "ok") {
    return "done";
  }
  return "queued";
}

function isOneTimeTask(job: CronJob): boolean {
  return job.schedule.kind === "at";
}

/* ---- Truncation helper ---- */

function truncate(text: string, max: number): string {
  if (!text || text.length <= max) {
    return text || "";
  }
  return text.slice(0, max) + "\u2026";
}

/* ---- Modal helpers ---- */

function openTaskModal() {
  (document.getElementById("task-form-modal") as HTMLDialogElement | null)?.showModal();
}

function closeTaskModal() {
  (document.getElementById("task-form-modal") as HTMLDialogElement | null)?.close();
}

/* ---- Column config ---- */

const COLUMNS: Array<{ key: TaskColumn; label: string; emptyText: string }> = [
  { key: "queued", label: "Queued", emptyText: "No tasks queued." },
  { key: "running", label: "Running", emptyText: "Nothing running." },
  { key: "done", label: "Done", emptyText: "No completed tasks." },
  { key: "failed", label: "Failed", emptyText: "No failures." },
];

/* ---- Task card ---- */

function renderTaskCard(job: CronJob, column: TaskColumn, props: CronProps) {
  const preview =
    job.payload.kind === "systemEvent"
      ? truncate(job.payload.text, 80)
      : truncate(job.payload.message, 80);
  const createdAgo = formatRelativeTimestamp(job.createdAtMs);

  return html`
    <div
      class="task-card ${!job.enabled ? "task-card--paused" : ""}"
      @click=${(e: Event) => {
        if ((e.target as HTMLElement).closest(".task-card-actions")) {
          return;
        }
        props.onEdit(job);
        openTaskModal();
      }}
    >
      <div class="task-card-name">${job.name || "Untitled task"}</div>
      ${preview ? html`<div class="task-card-preview">${preview}</div>` : nothing}
      <div class="task-card-meta">
        <span class="task-card-time">${createdAgo}</span>
        ${!job.enabled
          ? html`<span class="task-card-badge task-card-badge--paused">Paused</span>`
          : nothing}
        ${job.state?.lastError
          ? html`<span class="task-card-badge task-card-badge--error" title=${job.state.lastError}
              >Error</span
            >`
          : nothing}
      </div>
      <div class="task-card-actions">
        ${column === "queued"
          ? html`<button
              class="btn task-card-action"
              @click=${() => props.onRun(job)}
              title="Run now"
            >
              Run
            </button>`
          : nothing}
        ${column === "failed"
          ? html`<button
              class="btn task-card-action"
              @click=${() => props.onRun(job)}
              title="Retry"
            >
              Retry
            </button>`
          : nothing}
        ${column === "done"
          ? html`<button
              class="btn task-card-action danger"
              @click=${() => props.onRemove(job)}
              title="Remove"
            >
              Remove
            </button>`
          : nothing}
      </div>
    </div>
  `;
}

/* ---- Column renderer ---- */

function renderColumn(
  column: { key: TaskColumn; label: string; emptyText: string },
  jobs: CronJob[],
  props: CronProps,
) {
  return html`
    <div class="task-column">
      <div class="task-column-header">
        <span class="task-column-title">${column.label}</span>
        <span class="task-column-count">${jobs.length}</span>
      </div>
      <div class="task-column-body">
        ${jobs.length === 0
          ? html`<div class="task-column-empty">${column.emptyText}</div>`
          : jobs.map((job) => renderTaskCard(job, column.key, props))}
      </div>
    </div>
  `;
}

/* ---- Quick-add form for new tasks ---- */

function renderTaskForm(props: CronProps) {
  const busy = props.busy;

  return html`
    <div class="schedule-modal-body">
      <!-- Task name -->
      <label class="field">
        <span>Task name</span>
        <input
          id="task-name"
          .value=${props.form.name}
          placeholder="Research competitors"
          @input=${(e: Event) => props.onFormChange({ name: (e.target as HTMLInputElement).value })}
        />
      </label>

      <!-- What should the agent do? -->
      <label class="field" style="margin-top: 8px;">
        <span>What should the agent do?</span>
        <textarea
          id="task-payload-text"
          .value=${props.form.payloadText}
          placeholder="Describe the task for your agent..."
          @input=${(e: Event) =>
            props.onFormChange({
              payloadText: (e.target as HTMLTextAreaElement).value,
            })}
          rows="4"
        ></textarea>
      </label>

      <!-- Run style -->
      <div style="margin-top: 12px;">
        <div class="schedule-modal-section-title">Run style</div>
        <div class="schedule-modal-radio-group">
          <div
            class="schedule-modal-radio ${props.form.sessionTarget === "main"
              ? "schedule-modal-radio--active"
              : ""}"
            @click=${() => props.onFormChange({ sessionTarget: "main" })}
          >
            <label>
              <input
                type="radio"
                name="task-session-target"
                value="main"
                .checked=${props.form.sessionTarget === "main"}
                @change=${() => props.onFormChange({ sessionTarget: "main" })}
                style="display: none;"
              />
              Quick check
            </label>
            <span class="help">Posts to the main timeline</span>
          </div>
          <div
            class="schedule-modal-radio ${props.form.sessionTarget === "isolated"
              ? "schedule-modal-radio--active"
              : ""}"
            @click=${() => props.onFormChange({ sessionTarget: "isolated" })}
          >
            <label>
              <input
                type="radio"
                name="task-session-target"
                value="isolated"
                .checked=${props.form.sessionTarget === "isolated"}
                @change=${() => props.onFormChange({ sessionTarget: "isolated" })}
                style="display: none;"
              />
              Deep work
            </label>
            <span class="help">Runs a dedicated agent session</span>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="schedule-modal-actions">
        <button
          class="btn"
          @click=${() => {
            props.onCancelEdit();
            closeTaskModal();
          }}
        >
          Cancel
        </button>
        <button
          class="btn primary"
          ?disabled=${busy || !props.form.name.trim() || !props.form.payloadText.trim()}
          @click=${() => {
            props.onFormChange({
              scheduleKind: "at",
              scheduleAt: new Date().toISOString().slice(0, 16),
              deleteAfterRun: false,
              payloadKind: "agentTurn",
            });
            // Small delay to let form state propagate before submitting
            requestAnimationFrame(() => {
              props.onAdd();
              closeTaskModal();
            });
          }}
        >
          ${props.editingJobId ? "Save" : "Create Task"}
        </button>
      </div>
    </div>
  `;
}

/* ===========================================================================
   Main renderTasks
   =========================================================================== */

export function renderTasks(props: CronProps) {
  const oneTimeTasks = props.jobs.filter(isOneTimeTask);

  // Classify into columns
  const columns: Record<TaskColumn, CronJob[]> = {
    queued: [],
    running: [],
    done: [],
    failed: [],
  };
  for (const job of oneTimeTasks) {
    const col = classifyTask(job);
    columns[col].push(job);
  }

  const isEditing = Boolean(props.editingJobId);

  return html`
    <!-- Header -->
    <section class="card">
      <div class="row" style="justify-content: space-between; align-items: center;">
        <div>
          <div class="card-title">Tasks</div>
          <div class="card-sub">One-time tasks for your agent to complete.</div>
        </div>
        <div class="row" style="gap: 8px;">
          <button
            class="btn primary"
            @click=${() => {
              props.onCancelEdit();
              props.onFormChange({
                scheduleKind: "at",
                scheduleAt: new Date().toISOString().slice(0, 16),
                deleteAfterRun: false,
                payloadKind: "agentTurn",
                sessionTarget: "isolated",
              });
              openTaskModal();
            }}
          >
            + New Task
          </button>
          <button class="btn" ?disabled=${props.loading} @click=${props.onRefresh}>
            ${props.loading ? "Refreshing\u2026" : "Refresh"}
          </button>
        </div>
      </div>
      ${props.error
        ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>`
        : nothing}
    </section>

    <!-- Kanban board -->
    <div class="task-board">
      ${COLUMNS.map((col) => renderColumn(col, columns[col.key], props))}
    </div>

    <!-- Modal dialog for create/edit form -->
    <dialog
      id="task-form-modal"
      class="schedule-modal"
      @click=${(e: Event) => {
        if ((e.target as HTMLElement).tagName === "DIALOG") {
          closeTaskModal();
        }
      }}
    >
      <div class="schedule-modal-header">
        <div class="schedule-modal-title">${isEditing ? "Edit Task" : "New Task"}</div>
        <button
          class="schedule-modal-close"
          @click=${() => {
            props.onCancelEdit();
            closeTaskModal();
          }}
        >
          &times;
        </button>
      </div>
      ${renderTaskForm(props)}
    </dialog>
  `;
}
```

**Step 2: Verify file compiles**

Run: `pnpm build`
Expected: may fail if app-render.ts doesn't import yet — that's fine, we wire it in Task 5.

**Step 3: Commit**

```bash
scripts/committer "Control UI: create tasks kanban board view" ui/src/ui/views/tasks.ts
```

---

### Task 4: Add kanban board CSS

**Files:**

- Modify: `ui/src/styles/components.css`

**Step 1: Add task board and card styles**

Append to the end of `ui/src/styles/components.css`:

```css
/* ===== Tasks kanban board ===== */

.task-board {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-top: 12px;
  min-height: 300px;
}

@media (max-width: 900px) {
  .task-board {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 500px) {
  .task-board {
    grid-template-columns: 1fr;
  }
}

.task-column {
  background: var(--card-bg, var(--bg-secondary));
  border: 1px solid var(--border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  min-height: 200px;
}

.task-column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
}

.task-column-title {
  font-weight: 600;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.task-column-count {
  font-size: 0.75rem;
  color: var(--text-muted);
  background: var(--bg-tertiary, var(--border));
  border-radius: 10px;
  padding: 1px 8px;
  min-width: 20px;
  text-align: center;
}

.task-column-body {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.task-column-empty {
  color: var(--text-muted);
  font-size: 0.8rem;
  text-align: center;
  padding: 24px 8px;
}

.task-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 10px 12px;
  cursor: pointer;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}

.task-card:hover {
  border-color: var(--accent);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.task-card--paused {
  opacity: 0.55;
}

.task-card-name {
  font-weight: 600;
  font-size: 0.85rem;
  margin-bottom: 4px;
  word-break: break-word;
}

.task-card-preview {
  font-size: 0.78rem;
  color: var(--text-muted);
  line-height: 1.35;
  margin-bottom: 6px;
  word-break: break-word;
}

.task-card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.task-card-time {
  color: var(--text-muted);
}

.task-card-badge {
  font-size: 0.68rem;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.task-card-badge--paused {
  background: var(--border);
  color: var(--text-muted);
}

.task-card-badge--error {
  background: var(--danger-bg, #fee);
  color: var(--danger, #c00);
}

.task-card-actions {
  display: flex;
  gap: 6px;
}

.task-card-action {
  font-size: 0.72rem;
  padding: 2px 8px;
}
```

**Step 2: Commit**

```bash
scripts/committer "Control UI: add tasks kanban board CSS" ui/src/styles/components.css
```

---

### Task 5: Wire tasks tab into app-render and app-settings

**Files:**

- Modify: `ui/src/ui/app-render.ts:78` (import)
- Modify: `ui/src/ui/app-render.ts:577` (after cron tab rendering, add tasks rendering)
- Modify: `ui/src/ui/app-settings.ts:199` (load cron data when tasks tab is active)

**Step 1: Add import in app-render.ts**

After the import of `renderCron` at line 78:

```typescript
import { renderTasks } from "./views/tasks.ts";
```

**Step 2: Add tasks tab rendering in app-render.ts**

After the cron tab rendering block (after line 577 `}: nothing`), add a new block for the tasks tab. It wires the exact same props as the cron tab since it shares the same state:

```typescript
${
  state.tab === "tasks"
    ? renderTasks({
        basePath: state.basePath,
        loading: state.cronLoading,
        jobsLoadingMore: state.cronJobsLoadingMore,
        status: state.cronStatus,
        jobs: state.cronJobs,
        jobsTotal: state.cronJobsTotal,
        jobsHasMore: state.cronJobsHasMore,
        jobsQuery: state.cronJobsQuery,
        jobsEnabledFilter: state.cronJobsEnabledFilter,
        jobsSortBy: state.cronJobsSortBy,
        jobsSortDir: state.cronJobsSortDir,
        error: state.cronError,
        busy: state.cronBusy,
        form: state.cronForm,
        fieldErrors: state.cronFieldErrors,
        canSubmit: !hasCronFormErrors(state.cronFieldErrors),
        editingJobId: state.cronEditingJobId,
        channels: state.channelsSnapshot?.channelMeta?.length
          ? state.channelsSnapshot.channelMeta.map((entry) => entry.id)
          : (state.channelsSnapshot?.channelOrder ?? []),
        channelLabels: state.channelsSnapshot?.channelLabels ?? {},
        channelMeta: state.channelsSnapshot?.channelMeta ?? [],
        runsJobId: state.cronRunsJobId,
        runs: state.cronRuns,
        runsTotal: state.cronRunsTotal,
        runsHasMore: state.cronRunsHasMore,
        runsLoadingMore: state.cronRunsLoadingMore,
        runsScope: state.cronRunsScope,
        runsStatuses: state.cronRunsStatuses,
        runsDeliveryStatuses: state.cronRunsDeliveryStatuses,
        runsStatusFilter: state.cronRunsStatusFilter,
        runsQuery: state.cronRunsQuery,
        runsSortDir: state.cronRunsSortDir,
        agentSuggestions: cronAgentSuggestions,
        modelSuggestions: cronModelSuggestions,
        thinkingSuggestions: CRON_THINKING_SUGGESTIONS,
        timezoneSuggestions: CRON_TIMEZONE_SUGGESTIONS,
        deliveryToSuggestions,
        onFormChange: (patch) => {
          state.cronForm = normalizeCronFormState({ ...state.cronForm, ...patch });
          state.cronFieldErrors = validateCronForm(state.cronForm);
        },
        onRefresh: () => state.loadCron(),
        onAdd: () => addCronJob(state),
        onEdit: (job) => startCronEdit(state, job),
        onClone: (job) => startCronClone(state, job),
        onCancelEdit: () => cancelCronEdit(state),
        onToggle: (job, enabled) => toggleCronJob(state, job, enabled),
        onRun: (job) => runCronJob(state, job),
        onRemove: (job) => removeCronJob(state, job),
        onLoadRuns: async (jobId) => {
          updateCronRunsFilter(state, { cronRunsScope: "job" });
          await loadCronRuns(state, jobId);
        },
        onLoadMoreJobs: () => loadMoreCronJobs(state),
        onJobsFiltersChange: async (patch) => {
          updateCronJobsFilter(state, patch);
          await reloadCronJobs(state);
        },
        onLoadMoreRuns: () => loadMoreCronRuns(state),
        onRunsFiltersChange: async (patch) => {
          updateCronRunsFilter(state, patch);
          if (state.cronRunsScope === "all") {
            await loadCronRuns(state, null);
            return;
          }
          await loadCronRuns(state, state.cronRunsJobId);
        },
      })
    : nothing
}
```

**Step 3: Add tasks tab data loading in app-settings.ts**

In `ui/src/ui/app-settings.ts`, find `refreshActiveTab` at line 186. After the `if (host.tab === "cron")` block (line 199-201), add:

```typescript
if (host.tab === "tasks") {
  await loadCron(host);
}
```

**Step 4: Run type-check**

Run: `pnpm build`
Expected: PASS

**Step 5: Commit**

```bash
scripts/committer "Control UI: wire tasks tab into app-render and data loading" ui/src/ui/app-render.ts ui/src/ui/app-settings.ts
```

---

### Task 6: Filter one-time tasks out of the Schedule page

**Files:**

- Modify: `ui/src/ui/views/cron.ts:501-511` (card grid rendering)

**Step 1: Filter out schedule.kind === "at" jobs in renderCron**

In `ui/src/ui/views/cron.ts`, at the top of `renderCron()` (line 368, inside the function), add a filtered jobs list:

```typescript
const recurringJobs = props.jobs.filter((job) => job.schedule.kind !== "at");
```

Then update the card grid section (around line 503) to use `recurringJobs` instead of `props.jobs`:

Replace:

```typescript
props.jobs.length === 0;
```

with:

```typescript
recurringJobs.length === 0;
```

And replace:

```typescript
${props.jobs.map((job) => renderScheduleCard(job, props))}
```

with:

```typescript
${recurringJobs.map((job) => renderScheduleCard(job, props))}
```

Also update the "shown" count in the summary strip (line 441):

Replace:

```typescript
<div class="muted">${props.jobs.length} of ${props.jobsTotal} shown</div>
```

with:

```typescript
<div class="muted">${recurringJobs.length} recurring tasks shown</div>
```

**Step 2: Run type-check**

Run: `pnpm build`
Expected: PASS

**Step 3: Commit**

```bash
scripts/committer "Control UI: filter one-time tasks out of schedule page" ui/src/ui/views/cron.ts
```

---

### Task 7: Update app-settings test mock

**Files:**

- Modify: `ui/src/ui/app-settings.test.ts`

**Step 1: Verify the test still passes**

The `app-settings.test.ts` mock creates a host with a `tab` property. Since we added a new Tab value ("tasks"), the existing Tab type union should work without changes. Run the test to confirm:

Run: `pnpm test ui/src/ui/app-settings.test.ts`
Expected: PASS

If it fails due to type errors, the test's `createHost` function at line 10 accepts `Tab` so the type union expansion should be transparent.

**Step 2: Commit only if changes were needed**

```bash
scripts/committer "Control UI: update app-settings test for tasks tab" ui/src/ui/app-settings.test.ts
```

---

### Task 8: Run full test suite and fix issues

**Step 1: Run type-check**

Run: `pnpm build`
Expected: PASS

**Step 2: Run lint/format**

Run: `pnpm check`
Fix any issues with `pnpm format:fix`.

**Step 3: Run tests**

Run: `pnpm test`
Expected: PASS (ignoring pre-existing failures in `src/memory/`)

**Step 4: Fix any failures**

Address failures related to the tasks tab addition (navigation tests, snapshot tests, etc.).

**Step 5: Commit any fixes**

```bash
scripts/committer "Control UI: fix lint and test issues from tasks kanban board" <files>
```

---

### Notes

- **No new state needed:** Tasks view reuses all `cronJobs`, `cronForm`, and handler state from `AppViewState`. The `renderTasks` function filters `cronJobs` client-side for `schedule.kind === "at"`.
- **Same cron engine:** Tasks are created using `addCronJob` with `schedule.kind: "at"` and `deleteAfterRun: false`. No backend changes needed.
- **Quick-add form defaults:** When creating from the Tasks view, form auto-sets `scheduleKind: "at"`, `scheduleAt: now`, `deleteAfterRun: false`, `payloadKind: "agentTurn"`, `sessionTarget: "isolated"`.
- **Column classification:** Uses `CronJobState.runningAtMs` for "Running", `lastStatus` for "Done"/"Failed", everything else is "Queued".
- **Schedule page filtering:** `renderCron` filters out `schedule.kind === "at"` jobs so recurring tasks only appear on the Schedule page, one-time tasks only on the Tasks board.
- **Pre-existing test failures:** `src/memory/` tests have 25 known failures unrelated to this work.
