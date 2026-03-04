# Schedule Page Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reframe the Cron Jobs page as a friendly "Schedule" page with task cards and a modal form, keeping all existing cron engine functionality.

**Architecture:** Rename the "cron" tab to "schedule" across navigation, i18n, and routing. Rewrite `views/cron.ts` to render a card grid (reusing the `.skill-grid`/`.skill-card` pattern) with a native `<dialog>` modal for create/edit (reusing the `.channel-modal` pattern). The controller (`controllers/cron.ts`), types, and form state are unchanged. Run history moves to a collapsible section below cards.

**Tech Stack:** Lit, TypeScript, CSS, native `<dialog>` element

---

### Task 1: Rename tab from "cron" to "schedule" in navigation and i18n

**Files:**

- Modify: `ui/src/ui/navigation.ts`
- Modify: `ui/src/ui/navigation.test.ts`
- Modify: `ui/src/i18n/locales/en.ts`
- Modify: `ui/src/i18n/locales/de.ts`
- Modify: `ui/src/i18n/locales/pt-BR.ts`
- Modify: `ui/src/i18n/locales/zh-CN.ts`
- Modify: `ui/src/i18n/locales/zh-TW.ts`

**Step 1: Update navigation.ts**

In `navigation.ts`, the Tab type union, TAB_PATHS, iconForTab, and USER_TAB_GROUPS all reference `"cron"`. We need to keep `"cron"` as the internal tab ID (since the controller, state, and URL path all use it) but change the **display name** via i18n. This avoids a massive rename across app state.

Actually — the simplest approach is to just change the i18n labels. The tab ID stays `"cron"`, the URL stays `/cron`, but the rendered label says "Schedule". This is exactly how i18n is designed to work.

So in `navigation.ts`: change the icon from `"loader"` to `"calendar"` (check if `calendar` exists in icons, otherwise use `"clock"`).

In `ui/src/i18n/locales/en.ts`, change:

```typescript
// tabs section
cron: "Schedule",

// subtitles section
cron: "Manage your agent's recurring tasks and routines.",
```

In other locales, update similarly:

- de: `cron: "Zeitplan"`, subtitle: `"Verwalten Sie die wiederkehrenden Aufgaben und Routinen Ihres Agenten."`
- pt-BR: `cron: "Agenda"`, subtitle: `"Gerencie as tarefas e rotinas recorrentes do seu agente."`
- zh-CN: `cron: "日程"`, subtitle: `"管理代理的定期任务和日常工作。"`
- zh-TW: `cron: "排程"`, subtitle: `"管理代理程式的定期任務和日常工作。"`

**Step 2: Check available icons**

Read `ui/src/ui/icons.ts` to find a calendar-like icon. If `"calendar"` exists, use it; otherwise use `"clock"`.

**Step 3: Update the icon in navigation.ts**

Change the `case "cron"` return from `"loader"` to the chosen icon.

**Step 4: Update navigation test**

The test for `iconForTab("cron")` expects `"loader"` — update to the new icon.

**Step 5: Run tests**

Run: `pnpm test ui/src/ui/navigation.test.ts` (via the browser vitest config if needed)

**Step 6: Commit**

```bash
scripts/committer "Control UI: rename Cron Jobs tab to Schedule" ui/src/ui/navigation.ts ui/src/ui/navigation.test.ts ui/src/i18n/locales/en.ts ui/src/i18n/locales/de.ts ui/src/i18n/locales/pt-BR.ts ui/src/i18n/locales/zh-CN.ts ui/src/i18n/locales/zh-TW.ts
```

---

### Task 2: Rewrite cron view as card grid with summary strip

**Files:**

- Modify: `ui/src/ui/views/cron.ts` (major rewrite of render function)

This is the biggest task. We're replacing the 2-column workspace layout with:

1. Summary strip (kept, reworded)
2. Card grid of scheduled tasks
3. Collapsible run history

**Step 1: Rewrite the main `renderCron` export**

The current `renderCron` function renders a summary strip, a 2-column workspace (jobs list + form), and run history. Replace with:

```typescript
export function renderCron(props: CronProps) {
  // Keep the CronProps interface identical — no changes to the controller contract
  return html`
    <div class="tab-view">
      <div class="tab-header">
        <div>
          <h2 class="tab-title">${/* Schedule title */}</h2>
          <p class="tab-subtitle">${/* subtitle */}</p>
        </div>
        <div class="tab-header-actions">
          <button class="btn btn--primary" @click=${/* open create modal */}>
            + New Task
          </button>
          <button class="btn btn--sm btn--icon" @click=${props.onRefresh}>
            ${/* refresh icon */}
          </button>
        </div>
      </div>

      ${renderScheduleSummary(props)}
      ${renderScheduleCards(props)}
      ${renderScheduleModal(props)}
      ${renderRunHistory(props)}
    </div>
  `;
}
```

**Step 2: Implement `renderScheduleSummary`**

Reword the existing summary strip. Change labels:

- "Enabled" stays
- "Jobs" → "Tasks"
- "Next wake" → "Next run"

Keep the same data and chip styles.

**Step 3: Implement `renderScheduleCards`**

Render a card grid (reuse `.skill-grid` pattern — 3-col responsive):

```typescript
function renderScheduleCards(props: CronProps) {
  if (props.jobs.length === 0 && !props.loading) {
    return html`<div class="empty-state">No scheduled tasks yet. Create one to get started.</div>`;
  }
  return html`
    <div class="schedule-grid">${props.jobs.map((job) => renderScheduleCard(props, job))}</div>
    ${props.jobsHasMore
      ? html`<button class="btn" @click=${props.onLoadMoreJobs}>Load more</button>`
      : nothing}
  `;
}
```

Each card:

```typescript
function renderScheduleCard(props: CronProps, job: CronJob) {
  const schedule = formatCronSchedule(job);
  const preview = job.payload.kind === "systemEvent" ? job.payload.text : job.payload.message;
  const lastStatus = job.state?.lastStatus ?? null;
  const statusClass = lastStatus === "error" ? "error" : lastStatus === "ok" ? "ok" : "neutral";
  const dialogId = `schedule-modal-${job.id}`;

  return html`
    <div
      class="schedule-card ${!job.enabled ? "schedule-card--paused" : ""}"
      @click=${() => {
        props.onEdit(job);
        openModal(dialogId);
      }}
    >
      <div class="schedule-card-header">
        <span class="schedule-card-name">${job.name || "Untitled"}</span>
        <label class="schedule-card-toggle" @click=${(e: Event) => e.stopPropagation()}>
          <input
            type="checkbox"
            .checked=${job.enabled}
            @change=${(e: Event) => props.onToggle(job, (e.target as HTMLInputElement).checked)}
          />
          <span class="nav-dev-toggle__switch"></span>
        </label>
      </div>
      <div class="schedule-card-preview">${truncate(preview, 80)}</div>
      <div class="schedule-card-schedule">${schedule}</div>
      <div class="schedule-card-footer">
        <span class="schedule-card-status schedule-card-status--${statusClass}">
          ${lastStatus ?? "never run"}
        </span>
        <div class="schedule-card-actions">${renderOverflowMenu(props, job)}</div>
      </div>
    </div>
  `;
}
```

The overflow menu (three-dot button) provides: Run now, Clone, History, Delete.

**Step 4: Implement `renderScheduleModal`**

Use native `<dialog>` (same pattern as `channels.shared.ts`). This modal contains the FULL existing cron form, reworded:

- Section 1 "Task": Name + "What should the agent do?" (payload text) + Run style (session target) radio
- Section 2 "When": Schedule preset selector + time/date inputs
- Section 3 "Notify me": Delivery mode radio + channel/webhook fields
- Section 4 "Advanced" (collapsible): Agent ID, cron expression, model, thinking, wake mode, stagger, delete-after-run, timeout

The form fields map 1:1 to the existing `CronFormState`. All validation, error display, and submission logic reuse the existing `props.onFormChange`, `props.onAdd`, `props.fieldErrors`, etc.

Key label mappings for the form:

- "Schedule kind" presets:
  - `every` → "Repeating" with amount + unit
  - `at` → "Once at" with datetime picker
  - `cron` → "Custom schedule" with expression field (in Advanced)
- "Session target":
  - `main` → "Quick check" with help: "Posts to the main timeline"
  - `isolated` → "Deep work" with help: "Runs a dedicated agent session"
- "Payload kind":
  - `systemEvent` → "Quick note"
  - `agentTurn` → "Full task"
- "Delivery mode":
  - `none` → "Don't notify"
  - `announce` → "Send summary"
  - `webhook` → "Webhook"

Modal open/close functions:

```typescript
function openScheduleModal() {
  const dialog = document.getElementById("schedule-form-modal") as HTMLDialogElement | null;
  dialog?.showModal();
}

function closeScheduleModal() {
  const dialog = document.getElementById("schedule-form-modal") as HTMLDialogElement | null;
  dialog?.close();
}
```

**Step 5: Implement `renderRunHistory`**

Wrap existing run history in a collapsible `<details>` section. Keep all existing run entry rendering, filters, and pagination. Just wrap in:

```html
<details class="schedule-history">
  <summary class="schedule-history-toggle">Run History (${props.runsTotal} runs)</summary>
  <div class="schedule-history-content">${/* existing run filters + run entries */}</div>
</details>
```

**Step 6: Keep all existing helper functions**

The internal helpers (`toggleSelection`, `summarizeSelection`, `buildChannelOptions`, `resolveChannelLabel`, `renderRunFilterDropdown`, `renderSuggestionList`, `collectBlockingFields`, `focusFormField`, etc.) stay. They're used by the form inside the modal.

**Step 7: Commit**

```bash
scripts/committer "Control UI: rewrite schedule page as card grid with modal form" ui/src/ui/views/cron.ts
```

---

### Task 3: Add CSS for schedule cards, modal, and layout

**Files:**

- Modify: `ui/src/styles/components.css`

**Step 1: Add schedule card grid styles**

Follow the `.skill-grid` / `.skill-card` pattern:

```css
/* Schedule Cards */
.schedule-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

@media (max-width: 900px) {
  .schedule-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .schedule-grid {
    grid-template-columns: 1fr;
  }
}

.schedule-card {
  border: 1px solid var(--border);
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 16px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition:
    border-color var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 var(--card-highlight);
}

.schedule-card:hover {
  border-color: var(--border-strong);
  box-shadow:
    var(--shadow-md),
    inset 0 1px 0 var(--card-highlight);
}

.schedule-card--paused {
  opacity: 0.55;
}

.schedule-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.schedule-card-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-strong);
  letter-spacing: -0.02em;
}

.schedule-card-preview {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schedule-card-schedule {
  font-size: 12px;
  color: var(--accent);
  font-weight: 500;
}

.schedule-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.schedule-card-status {
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.schedule-card-status--ok {
  color: var(--success);
}
.schedule-card-status--error {
  color: var(--danger);
}
.schedule-card-status--neutral {
  color: var(--muted);
}
```

**Step 2: Add schedule modal styles**

Reuse `.channel-modal` pattern but with wider max-width for the form:

```css
.schedule-modal {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: 90%;
  max-width: 640px;
  max-height: 85vh;
  overflow-y: auto;
  animation: scale-in 0.2s var(--ease-out);
  padding: 0;
  color: var(--text);
}

.schedule-modal::backdrop {
  background: rgba(0, 0, 0, 0.5);
  animation: fade-in 0.15s var(--ease-out);
}

.schedule-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 0;
}

.schedule-modal-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-strong);
}

.schedule-modal-close {
  /* same as .channel-modal-close */
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.schedule-modal-close:hover {
  background: var(--bg-hover);
  color: var(--text-strong);
}

.schedule-modal-body {
  padding: 16px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.schedule-modal-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.schedule-modal-section-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-strong);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.schedule-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
```

**Step 3: Add run history collapsible styles**

```css
.schedule-history {
  margin-top: 16px;
}

.schedule-history-toggle {
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-strong);
  padding: 8px 0;
}
```

**Step 4: Remove or keep old cron-workspace styles**

Keep the old `.cron-*` styles for now (they won't be referenced after the view rewrite but removing unused CSS can be a follow-up cleanup). The new `.schedule-*` classes are additive.

**Step 5: Commit**

```bash
scripts/committer "Control UI: add schedule card and modal styles" ui/src/styles/components.css
```

---

### Task 4: Wire up modal open/close state

**Files:**

- Modify: `ui/src/ui/views/cron.ts`

**Step 1: Handle modal open on card click and [+ New Task] click**

When a card is clicked:

1. Call `props.onEdit(job)` to populate the form
2. Open the modal via `document.getElementById("schedule-form-modal")?.showModal()`

When [+ New Task] is clicked:

1. Call `props.onCancelEdit()` to reset form to defaults
2. Open the modal

When modal submit succeeds:

1. Call `props.onAdd()` (which creates or updates)
2. Close modal
3. The existing controller handles refreshing the job list

When modal cancel/close:

1. Call `props.onCancelEdit()` to reset form
2. Close modal

**Step 2: Handle overflow menu actions**

Each card's overflow menu needs stop-propagation (so it doesn't trigger the card click → edit modal). Actions:

- "Run now" → `props.onRun(job)`
- "Clone" → `props.onClone(job)` then open modal
- "History" → `props.onLoadRuns(job.id)` and scroll to/open run history `<details>`
- "Delete" → `props.onRemove(job)` (with confirmation if desired)

**Step 3: Commit**

```bash
scripts/committer "Control UI: wire schedule modal open/close and card actions" ui/src/ui/views/cron.ts
```

---

### Task 5: Build and verify

**Step 1: Run type-check**

Run: `pnpm build`
Expected: PASS

**Step 2: Run lint/format**

Run: `pnpm check`
Fix any issues.

**Step 3: Run tests**

Run: `pnpm test`
Fix any cron-related test failures.

**Step 4: Commit fixes**

```bash
scripts/committer "Control UI: fix schedule page build and lint issues" <files>
```

---

### Notes

- **CronProps interface unchanged**: The controller contract stays the same. All form callbacks, data loading, and mutations are reused as-is.
- **Tab ID stays "cron"**: We only change the display label via i18n, not the internal identifier. This avoids touching `app.ts`, `app-view-state.ts`, `app-settings.ts`, `app-render.ts` state names, and URL paths.
- **Modal uses native `<dialog>`**: Same pattern as `channels.shared.ts`. Opened via `showModal()`, closed via `.close()`. Backdrop click closes.
- **Card grid reuses CSS patterns**: Same grid and card patterns as `.skill-grid`/`.skill-card`.
- **Overflow menu**: A simple `<details>` dropdown or button group. Keep it minimal.
- **Old CSS preserved**: The `.cron-workspace`, `.cron-job`, etc. styles are left in `components.css` for now. They become dead CSS after the view rewrite — cleanup can be a follow-up.
