import { html, nothing } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { CronJob } from "../types.ts";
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
        ${
          !job.enabled
            ? html`
                <span class="task-card-badge task-card-badge--paused">Paused</span>
              `
            : nothing
        }
        ${
          job.state?.lastError
            ? html`<span class="task-card-badge task-card-badge--error" title=${job.state.lastError}>Error</span>`
            : nothing
        }
      </div>
      <div class="task-card-actions">
        ${
          column === "queued"
            ? html`<button class="btn task-card-action" @click=${() => props.onRun(job)} title="Run now">Run</button>`
            : nothing
        }
        ${
          column === "failed"
            ? html`<button class="btn task-card-action" @click=${() => props.onRun(job)} title="Retry">Retry</button>`
            : nothing
        }
        ${
          column === "done"
            ? html`<button class="btn task-card-action danger" @click=${() => props.onRemove(job)} title="Remove">Remove</button>`
            : nothing
        }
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
        ${
          jobs.length === 0
            ? html`<div class="task-column-empty">${column.emptyText}</div>`
            : jobs.map((job) => renderTaskCard(job, column.key, props))
        }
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
            class="schedule-modal-radio ${props.form.sessionTarget === "main" ? "schedule-modal-radio--active" : ""}"
            @click=${() => props.onFormChange({ sessionTarget: "main" })}
          >
            <label>
              <input type="radio" name="task-session-target" value="main"
                .checked=${props.form.sessionTarget === "main"}
                @change=${() => props.onFormChange({ sessionTarget: "main" })}
                style="display: none;" />
              Quick check
            </label>
            <span class="help">Posts to the main timeline</span>
          </div>
          <div
            class="schedule-modal-radio ${props.form.sessionTarget === "isolated" ? "schedule-modal-radio--active" : ""}"
            @click=${() => props.onFormChange({ sessionTarget: "isolated" })}
          >
            <label>
              <input type="radio" name="task-session-target" value="isolated"
                .checked=${props.form.sessionTarget === "isolated"}
                @change=${() => props.onFormChange({ sessionTarget: "isolated" })}
                style="display: none;" />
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
        >Cancel</button>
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
            requestAnimationFrame(() => {
              props.onAdd();
              closeTaskModal();
            });
          }}
        >${props.editingJobId ? "Save" : "Create Task"}</button>
      </div>
    </div>
  `;
}

/* ===========================================================================
   Main renderTasks
   =========================================================================== */

export function renderTasks(props: CronProps) {
  const oneTimeTasks = props.jobs.filter(isOneTimeTask);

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
          <button class="btn primary" @click=${() => {
            props.onCancelEdit();
            props.onFormChange({
              scheduleKind: "at",
              scheduleAt: new Date().toISOString().slice(0, 16),
              deleteAfterRun: false,
              payloadKind: "agentTurn",
              sessionTarget: "isolated",
            });
            openTaskModal();
          }}>+ New Task</button>
          <button class="btn" ?disabled=${props.loading} @click=${props.onRefresh}>
            ${props.loading ? "Refreshing\u2026" : "Refresh"}
          </button>
        </div>
      </div>
      ${props.error ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>` : nothing}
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
        <button class="schedule-modal-close" @click=${() => {
          props.onCancelEdit();
          closeTaskModal();
        }}>&times;</button>
      </div>
      ${renderTaskForm(props)}
    </dialog>
  `;
}
