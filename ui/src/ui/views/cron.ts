import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import type { CronFieldErrors, CronFieldKey } from "../controllers/cron.ts";
import { formatRelativeTimestamp, formatMs } from "../format.ts";
import { pathForTab } from "../navigation.ts";
import { formatCronSchedule, formatNextRun } from "../presenter.ts";
import type { ChannelUiMetaEntry, CronJob, CronRunLogEntry, CronStatus } from "../types.ts";
import type {
  CronDeliveryStatus,
  CronJobsEnabledFilter,
  CronRunScope,
  CronRunsStatusValue,
  CronJobsSortBy,
  CronRunsStatusFilter,
  CronSortDir,
} from "../types.ts";
import type { CronFormState } from "../ui-types.ts";

export type CronProps = {
  basePath: string;
  loading: boolean;
  jobsLoadingMore: boolean;
  status: CronStatus | null;
  jobs: CronJob[];
  jobsTotal: number;
  jobsHasMore: boolean;
  jobsQuery: string;
  jobsEnabledFilter: CronJobsEnabledFilter;
  jobsSortBy: CronJobsSortBy;
  jobsSortDir: CronSortDir;
  error: string | null;
  busy: boolean;
  form: CronFormState;
  fieldErrors: CronFieldErrors;
  canSubmit: boolean;
  editingJobId: string | null;
  channels: string[];
  channelLabels?: Record<string, string>;
  channelMeta?: ChannelUiMetaEntry[];
  runsJobId: string | null;
  runs: CronRunLogEntry[];
  runsTotal: number;
  runsHasMore: boolean;
  runsLoadingMore: boolean;
  runsScope: CronRunScope;
  runsStatuses: CronRunsStatusValue[];
  runsDeliveryStatuses: CronDeliveryStatus[];
  runsStatusFilter: CronRunsStatusFilter;
  runsQuery: string;
  runsSortDir: CronSortDir;
  agentSuggestions: string[];
  modelSuggestions: string[];
  thinkingSuggestions: string[];
  timezoneSuggestions: string[];
  deliveryToSuggestions: string[];
  onFormChange: (patch: Partial<CronFormState>) => void;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (job: CronJob) => void;
  onClone: (job: CronJob) => void;
  onCancelEdit: () => void;
  onToggle: (job: CronJob, enabled: boolean) => void;
  onRun: (job: CronJob) => void;
  onRemove: (job: CronJob) => void;
  onLoadRuns: (jobId: string) => void;
  onLoadMoreJobs: () => void;
  onJobsFiltersChange: (patch: {
    cronJobsQuery?: string;
    cronJobsEnabledFilter?: CronJobsEnabledFilter;
    cronJobsSortBy?: CronJobsSortBy;
    cronJobsSortDir?: CronSortDir;
  }) => void | Promise<void>;
  onLoadMoreRuns: () => void;
  onRunsFiltersChange: (patch: {
    cronRunsScope?: CronRunScope;
    cronRunsStatuses?: CronRunsStatusValue[];
    cronRunsDeliveryStatuses?: CronDeliveryStatus[];
    cronRunsStatusFilter?: CronRunsStatusFilter;
    cronRunsQuery?: string;
    cronRunsSortDir?: CronSortDir;
  }) => void | Promise<void>;
};

/* ---- Modal open/close helpers ---- */

function openScheduleModal() {
  (document.getElementById("schedule-form-modal") as HTMLDialogElement | null)?.showModal();
}

function closeScheduleModal() {
  (document.getElementById("schedule-form-modal") as HTMLDialogElement | null)?.close();
}

/* ---- Truncation helper ---- */

function truncate(text: string, max: number): string {
  if (!text || text.length <= max) {
    return text || "";
  }
  return text.slice(0, max) + "\u2026";
}

/* ---- Constants ---- */

const RUN_STATUS_OPTIONS: Array<{ value: CronRunsStatusValue; label: string }> = [
  { value: "ok", label: "OK" },
  { value: "error", label: "Error" },
  { value: "skipped", label: "Skipped" },
];

const RUN_DELIVERY_OPTIONS: Array<{ value: CronDeliveryStatus; label: string }> = [
  { value: "delivered", label: "Delivered" },
  { value: "not-delivered", label: "Not delivered" },
  { value: "unknown", label: "Unknown" },
  { value: "not-requested", label: "Not requested" },
];

/* ---- Selection helpers ---- */

function toggleSelection<T extends string>(selected: T[], value: T, checked: boolean): T[] {
  const set = new Set(selected);
  if (checked) {
    set.add(value);
  } else {
    set.delete(value);
  }
  return Array.from(set);
}

function summarizeSelection(selectedLabels: string[], allLabel: string) {
  if (selectedLabels.length === 0) {
    return allLabel;
  }
  if (selectedLabels.length <= 2) {
    return selectedLabels.join(", ");
  }
  return `${selectedLabels[0]} +${selectedLabels.length - 1}`;
}

/* ---- Channel helpers ---- */

function buildChannelOptions(props: CronProps): string[] {
  const options = ["last", ...props.channels.filter(Boolean)];
  const current = props.form.deliveryChannel?.trim();
  if (current && !options.includes(current)) {
    options.push(current);
  }
  const seen = new Set<string>();
  return options.filter((value) => {
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

function resolveChannelLabel(props: CronProps, channel: string): string {
  if (channel === "last") {
    return "last";
  }
  const meta = props.channelMeta?.find((entry) => entry.id === channel);
  if (meta?.label) {
    return meta.label;
  }
  return props.channelLabels?.[channel] ?? channel;
}

/* ---- Run filter dropdown ---- */

function renderRunFilterDropdown(params: {
  id: string;
  title: string;
  summary: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onToggle: (value: string, checked: boolean) => void;
  onClear: () => void;
}) {
  return html`
    <div class="field cron-filter-dropdown" data-filter=${params.id}>
      <span>${params.title}</span>
      <details class="cron-filter-dropdown__details">
        <summary class="btn cron-filter-dropdown__trigger">
          <span>${params.summary}</span>
        </summary>
        <div class="cron-filter-dropdown__panel">
          <div class="cron-filter-dropdown__list">
            ${params.options.map(
              (option) => html`
                <label class="cron-filter-dropdown__option">
                  <input
                    type="checkbox"
                    value=${option.value}
                    .checked=${params.selected.includes(option.value)}
                    @change=${(event: Event) => {
                      const target = event.target as HTMLInputElement;
                      params.onToggle(option.value, target.checked);
                    }}
                  />
                  <span>${option.label}</span>
                </label>
              `,
            )}
          </div>
          <div class="row">
            <button class="btn" type="button" @click=${params.onClear}>Clear</button>
          </div>
        </div>
      </details>
    </div>
  `;
}

/* ---- Suggestion datalist ---- */

function renderSuggestionList(id: string, options: string[]) {
  const clean = Array.from(new Set(options.map((option) => option.trim()).filter(Boolean)));
  if (clean.length === 0) {
    return nothing;
  }
  return html`<datalist id=${id}>
    ${clean.map((value) => html`<option value=${value}></option> `)}
  </datalist>`;
}

/* ---- Validation helpers ---- */

type BlockingField = {
  key: CronFieldKey;
  label: string;
  message: string;
  inputId: string;
};

function errorIdForField(key: CronFieldKey) {
  return `cron-error-${key}`;
}

function inputIdForField(key: CronFieldKey) {
  if (key === "name") {
    return "cron-name";
  }
  if (key === "scheduleAt") {
    return "cron-schedule-at";
  }
  if (key === "everyAmount") {
    return "cron-every-amount";
  }
  if (key === "cronExpr") {
    return "cron-cron-expr";
  }
  if (key === "staggerAmount") {
    return "cron-stagger-amount";
  }
  if (key === "payloadText") {
    return "cron-payload-text";
  }
  if (key === "payloadModel") {
    return "cron-payload-model";
  }
  if (key === "payloadThinking") {
    return "cron-payload-thinking";
  }
  if (key === "timeoutSeconds") {
    return "cron-timeout-seconds";
  }
  return "cron-delivery-to";
}

function fieldLabelForKey(
  key: CronFieldKey,
  form: CronFormState,
  deliveryMode: CronFormState["deliveryMode"],
) {
  if (key === "payloadText") {
    return form.payloadKind === "systemEvent" ? "Main timeline message" : "Assistant task prompt";
  }
  if (key === "deliveryTo") {
    return deliveryMode === "webhook" ? "Webhook URL" : "To";
  }
  const labels: Record<CronFieldKey, string> = {
    name: "Name",
    scheduleAt: "Run at",
    everyAmount: "Every",
    cronExpr: "Expression",
    staggerAmount: "Stagger window",
    payloadText: "Payload text",
    payloadModel: "Model",
    payloadThinking: "Thinking",
    timeoutSeconds: "Timeout (seconds)",
    deliveryTo: "To",
  };
  return labels[key];
}

function collectBlockingFields(
  errors: CronFieldErrors,
  form: CronFormState,
  deliveryMode: CronFormState["deliveryMode"],
): BlockingField[] {
  const orderedKeys: CronFieldKey[] = [
    "name",
    "scheduleAt",
    "everyAmount",
    "cronExpr",
    "staggerAmount",
    "payloadText",
    "payloadModel",
    "payloadThinking",
    "timeoutSeconds",
    "deliveryTo",
  ];
  const fields: BlockingField[] = [];
  for (const key of orderedKeys) {
    const message = errors[key];
    if (!message) {
      continue;
    }
    fields.push({
      key,
      label: fieldLabelForKey(key, form, deliveryMode),
      message,
      inputId: inputIdForField(key),
    });
  }
  return fields;
}

function focusFormField(id: string) {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLElement)) {
    return;
  }
  if (typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  el.focus();
}

/* ---- Render helpers ---- */

function renderFieldLabel(text: string, required = false) {
  return html`<span>
    ${text}
    ${
      required
        ? html`
            <span class="cron-required-marker" aria-hidden="true">*</span>
            <span class="cron-required-sr">required</span>
          `
        : nothing
    }
  </span>`;
}

function renderFieldError(message?: string, id?: string) {
  if (!message) {
    return nothing;
  }
  return html`<div id=${ifDefined(id)} class="cron-help cron-error">${message}</div>`;
}

/* ===========================================================================
   Main renderCron
   =========================================================================== */

export function renderCron(props: CronProps) {
  const isEditing = Boolean(props.editingJobId);
  const isAgentTurn = props.form.payloadKind === "agentTurn";
  const isCronSchedule = props.form.scheduleKind === "cron";
  const channelOptions = buildChannelOptions(props);
  const selectedJob =
    props.runsJobId == null ? undefined : props.jobs.find((job) => job.id === props.runsJobId);
  const selectedRunTitle =
    props.runsScope === "all"
      ? "all jobs"
      : (selectedJob?.name ?? props.runsJobId ?? "(select a job)");
  const runs = props.runs;
  const selectedStatusLabels = RUN_STATUS_OPTIONS.filter((option) =>
    props.runsStatuses.includes(option.value),
  ).map((option) => option.label);
  const selectedDeliveryLabels = RUN_DELIVERY_OPTIONS.filter((option) =>
    props.runsDeliveryStatuses.includes(option.value),
  ).map((option) => option.label);
  const statusSummary = summarizeSelection(selectedStatusLabels, "All statuses");
  const deliverySummary = summarizeSelection(selectedDeliveryLabels, "All delivery");
  const supportsAnnounce =
    props.form.sessionTarget === "isolated" && props.form.payloadKind === "agentTurn";
  const selectedDeliveryMode =
    props.form.deliveryMode === "announce" && !supportsAnnounce ? "none" : props.form.deliveryMode;
  const blockingFields = collectBlockingFields(props.fieldErrors, props.form, selectedDeliveryMode);
  const blockedByValidation = !props.busy && blockingFields.length > 0;
  const submitDisabledReason =
    blockedByValidation && !props.canSubmit
      ? `Fix ${blockingFields.length} ${blockingFields.length === 1 ? "field" : "fields"} to continue.`
      : "";
  const recurringJobs = props.jobs.filter((job) => job.schedule.kind !== "at");

  return html`
    <!-- Header -->
    <section class="card">
      <div class="row" style="justify-content: space-between; align-items: center;">
        <div>
          <div class="card-title">Schedule</div>
          <div class="card-sub">Manage scheduled tasks and automations.</div>
        </div>
        <div class="row" style="gap: 8px;">
          <button class="btn primary" @click=${() => {
            props.onCancelEdit();
            openScheduleModal();
          }}>+ New Task</button>
          <button class="btn" ?disabled=${props.loading} @click=${props.onRefresh}>
            ${props.loading ? "Refreshing\u2026" : "Refresh"}
          </button>
        </div>
      </div>
      ${props.error ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>` : nothing}
    </section>

    <!-- Summary strip -->
    <section class="card cron-summary-strip">
      <div class="cron-summary-strip__left">
        <div class="cron-summary-item">
          <div class="cron-summary-label">Enabled</div>
          <div class="cron-summary-value">
            <span class=${`chip ${props.status?.enabled ? "chip-ok" : "chip-danger"}`}>
              ${props.status ? (props.status.enabled ? "Yes" : "No") : "n/a"}
            </span>
          </div>
        </div>
        <div class="cron-summary-item">
          <div class="cron-summary-label">Tasks</div>
          <div class="cron-summary-value">${props.status?.jobs ?? "n/a"}</div>
        </div>
        <div class="cron-summary-item cron-summary-item--wide">
          <div class="cron-summary-label">Next run</div>
          <div class="cron-summary-value">${formatNextRun(props.status?.nextWakeAtMs ?? null)}</div>
        </div>
      </div>
      <div class="cron-summary-strip__actions">
        <div class="muted">${recurringJobs.length} recurring tasks shown</div>
      </div>
    </section>

    <!-- Filters -->
    <div class="filters" style="margin-bottom: 12px;">
      <label class="field cron-filter-search">
        <span>Search</span>
        <input
          .value=${props.jobsQuery}
          placeholder="Name, description, or agent"
          @input=${(e: Event) =>
            props.onJobsFiltersChange({
              cronJobsQuery: (e.target as HTMLInputElement).value,
            })}
        />
      </label>
      <label class="field">
        <span>Enabled</span>
        <select
          .value=${props.jobsEnabledFilter}
          @change=${(e: Event) =>
            props.onJobsFiltersChange({
              cronJobsEnabledFilter: (e.target as HTMLSelectElement).value as CronJobsEnabledFilter,
            })}
        >
          <option value="all">All</option>
          <option value="enabled">Enabled</option>
          <option value="disabled">Disabled</option>
        </select>
      </label>
      <label class="field">
        <span>Sort</span>
        <select
          .value=${props.jobsSortBy}
          @change=${(e: Event) =>
            props.onJobsFiltersChange({
              cronJobsSortBy: (e.target as HTMLSelectElement).value as CronJobsSortBy,
            })}
        >
          <option value="nextRunAtMs">Next run</option>
          <option value="updatedAtMs">Recently updated</option>
          <option value="name">Name</option>
        </select>
      </label>
      <label class="field">
        <span>Direction</span>
        <select
          .value=${props.jobsSortDir}
          @change=${(e: Event) =>
            props.onJobsFiltersChange({
              cronJobsSortDir: (e.target as HTMLSelectElement).value as CronSortDir,
            })}
        >
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>
    </div>

    <!-- Card grid -->
    ${
      recurringJobs.length === 0
        ? html`
            <div class="muted" style="margin-top: 12px">No matching tasks.</div>
          `
        : html`
            <div class="schedule-grid">
              ${recurringJobs.map((job) => renderScheduleCard(job, props))}
            </div>
          `
    }
    ${
      props.jobsHasMore
        ? html`
            <div class="row" style="margin-top: 12px">
              <button
                class="btn"
                ?disabled=${props.loading || props.jobsLoadingMore}
                @click=${props.onLoadMoreJobs}
              >
                ${props.jobsLoadingMore ? "Loading\u2026" : "Load more tasks"}
              </button>
            </div>
          `
        : nothing
    }

    <!-- Modal dialog for create/edit form -->
    <dialog
      id="schedule-form-modal"
      class="schedule-modal"
      @click=${(e: Event) => {
        if ((e.target as HTMLElement).tagName === "DIALOG") {
          closeScheduleModal();
        }
      }}
    >
      <div class="schedule-modal-header">
        <div class="schedule-modal-title">${isEditing ? "Edit Task" : "New Task"}</div>
        <button class="schedule-modal-close" @click=${() => {
          props.onCancelEdit();
          closeScheduleModal();
        }}>&times;</button>
      </div>
      <div class="schedule-modal-body">
        <div class="cron-required-legend">
          <span class="cron-required-marker" aria-hidden="true">*</span> Required
        </div>

        <!-- Section: Task -->
        <section class="schedule-modal-section">
          <div class="schedule-modal-section-title">Task</div>
          <div class="form-grid cron-form-grid">
            <label class="field cron-span-2">
              ${renderFieldLabel("Task name", true)}
              <input
                id="cron-name"
                .value=${props.form.name}
                placeholder="Morning brief"
                aria-invalid=${props.fieldErrors.name ? "true" : "false"}
                aria-describedby=${ifDefined(
                  props.fieldErrors.name ? errorIdForField("name") : undefined,
                )}
                @input=${(e: Event) =>
                  props.onFormChange({ name: (e.target as HTMLInputElement).value })}
              />
              ${renderFieldError(props.fieldErrors.name, errorIdForField("name"))}
            </label>
            <label class="field cron-span-2">
              ${renderFieldLabel("What should the agent do?", true)}
              <textarea
                id="cron-payload-text"
                .value=${props.form.payloadText}
                aria-invalid=${props.fieldErrors.payloadText ? "true" : "false"}
                aria-describedby=${ifDefined(
                  props.fieldErrors.payloadText ? errorIdForField("payloadText") : undefined,
                )}
                @input=${(e: Event) =>
                  props.onFormChange({
                    payloadText: (e.target as HTMLTextAreaElement).value,
                  })}
                rows="4"
              ></textarea>
              ${renderFieldError(props.fieldErrors.payloadText, errorIdForField("payloadText"))}
            </label>
          </div>

          <!-- Run style radio group -->
          <div class="schedule-modal-section-title" style="margin-top: 8px;">Run style</div>
          <div class="schedule-modal-radio-group">
            <div
              class="schedule-modal-radio ${props.form.sessionTarget === "main" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ sessionTarget: "main" })}
            >
              <label>
                <input
                  type="radio"
                  name="session-target"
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
              class="schedule-modal-radio ${props.form.sessionTarget === "isolated" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ sessionTarget: "isolated" })}
            >
              <label>
                <input
                  type="radio"
                  name="session-target"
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

          <!-- Task type toggle -->
          <div style="margin-top: 8px;">
            ${
              props.form.payloadKind === "agentTurn"
                ? html`<button type="button" class="btn" style="font-size: 12px; padding: 2px 8px;"
                    @click=${() => props.onFormChange({ payloadKind: "systemEvent" })}
                  >Switch to quick note</button>`
                : html`<button type="button" class="btn" style="font-size: 12px; padding: 2px 8px;"
                    @click=${() => props.onFormChange({ payloadKind: "agentTurn" })}
                  >Switch to agent task</button>`
            }
            <div class="schedule-modal-help">
              ${
                props.form.payloadKind === "systemEvent"
                  ? "Sends your text to the gateway main timeline (good for reminders/triggers)."
                  : "Starts an assistant run in its own session using your prompt."
              }
            </div>
          </div>
        </section>

        <!-- Section: When -->
        <section class="schedule-modal-section">
          <div class="schedule-modal-section-title">When</div>
          <div class="schedule-modal-radio-group">
            <div
              class="schedule-modal-radio ${props.form.scheduleKind === "every" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ scheduleKind: "every" })}
            >
              <label>
                <input type="radio" name="schedule-kind" value="every"
                  .checked=${props.form.scheduleKind === "every"}
                  @change=${() => props.onFormChange({ scheduleKind: "every" })}
                  style="display: none;" />
                Repeating
              </label>
            </div>
            <div
              class="schedule-modal-radio ${props.form.scheduleKind === "at" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ scheduleKind: "at" })}
            >
              <label>
                <input type="radio" name="schedule-kind" value="at"
                  .checked=${props.form.scheduleKind === "at"}
                  @change=${() => props.onFormChange({ scheduleKind: "at" })}
                  style="display: none;" />
                Once at
              </label>
            </div>
            <div
              class="schedule-modal-radio ${props.form.scheduleKind === "cron" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ scheduleKind: "cron" })}
            >
              <label>
                <input type="radio" name="schedule-kind" value="cron"
                  .checked=${props.form.scheduleKind === "cron"}
                  @change=${() => props.onFormChange({ scheduleKind: "cron" })}
                  style="display: none;" />
                Custom
              </label>
            </div>
          </div>
          ${renderScheduleFields(props)}
        </section>

        <!-- Section: Notify me -->
        <section class="schedule-modal-section">
          <div class="schedule-modal-section-title">Notify me</div>
          <div class="schedule-modal-radio-group">
            ${
              supportsAnnounce
                ? html`
                    <div
                      class="schedule-modal-radio ${selectedDeliveryMode === "announce" ? "schedule-modal-radio--active" : ""}"
                      @click=${() => props.onFormChange({ deliveryMode: "announce" })}
                    >
                      <label>
                        <input type="radio" name="delivery-mode" value="announce"
                          .checked=${selectedDeliveryMode === "announce"}
                          @change=${() => props.onFormChange({ deliveryMode: "announce" })}
                          style="display: none;" />
                        Send summary
                      </label>
                    </div>
                  `
                : nothing
            }
            <div
              class="schedule-modal-radio ${selectedDeliveryMode === "webhook" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ deliveryMode: "webhook" })}
            >
              <label>
                <input type="radio" name="delivery-mode" value="webhook"
                  .checked=${selectedDeliveryMode === "webhook"}
                  @change=${() => props.onFormChange({ deliveryMode: "webhook" })}
                  style="display: none;" />
                Webhook
              </label>
            </div>
            <div
              class="schedule-modal-radio ${selectedDeliveryMode === "none" ? "schedule-modal-radio--active" : ""}"
              @click=${() => props.onFormChange({ deliveryMode: "none" })}
            >
              <label>
                <input type="radio" name="delivery-mode" value="none"
                  .checked=${selectedDeliveryMode === "none"}
                  @change=${() => props.onFormChange({ deliveryMode: "none" })}
                  style="display: none;" />
                Don't notify
              </label>
            </div>
          </div>
          ${
            selectedDeliveryMode === "announce"
              ? html`
                  <div class="form-grid cron-form-grid">
                    <label class="field">
                      ${renderFieldLabel("Channel")}
                      <select
                        id="cron-delivery-channel"
                        .value=${props.form.deliveryChannel || "last"}
                        @change=${(e: Event) =>
                          props.onFormChange({
                            deliveryChannel: (e.target as HTMLSelectElement).value,
                          })}
                      >
                        ${channelOptions.map(
                          (channel) =>
                            html`<option value=${channel}>
                              ${resolveChannelLabel(props, channel)}
                            </option>`,
                        )}
                      </select>
                      <div class="schedule-modal-help">Choose which connected channel receives the summary.</div>
                    </label>
                    <label class="field">
                      ${renderFieldLabel("To")}
                      <input
                        id="cron-delivery-to"
                        .value=${props.form.deliveryTo}
                        list="cron-delivery-to-suggestions"
                        @input=${(e: Event) =>
                          props.onFormChange({
                            deliveryTo: (e.target as HTMLInputElement).value,
                          })}
                        placeholder="+1555... or chat id"
                      />
                      <div class="schedule-modal-help">Optional recipient override (chat id, phone, or user id).</div>
                    </label>
                  </div>
                `
              : nothing
          }
          ${
            selectedDeliveryMode === "webhook"
              ? html`
                  <div class="form-grid cron-form-grid">
                    <label class="field cron-span-2">
                      ${renderFieldLabel("Webhook URL", true)}
                      <input
                        id="cron-delivery-to"
                        .value=${props.form.deliveryTo}
                        list="cron-delivery-to-suggestions"
                        aria-invalid=${props.fieldErrors.deliveryTo ? "true" : "false"}
                        aria-describedby=${ifDefined(
                          props.fieldErrors.deliveryTo ? errorIdForField("deliveryTo") : undefined,
                        )}
                        @input=${(e: Event) =>
                          props.onFormChange({
                            deliveryTo: (e.target as HTMLInputElement).value,
                          })}
                        placeholder="https://example.com/cron"
                      />
                      <div class="schedule-modal-help">Send run summaries to a webhook endpoint.</div>
                      ${renderFieldError(
                        props.fieldErrors.deliveryTo,
                        errorIdForField("deliveryTo"),
                      )}
                    </label>
                  </div>
                `
              : nothing
          }
        </section>

        <!-- Section: Advanced (collapsible) -->
        <details class="cron-advanced">
          <summary class="cron-advanced__summary">Advanced</summary>
          <div class="schedule-modal-help">
            Optional overrides for delivery guarantees, schedule jitter, and model controls.
          </div>
          <div class="form-grid cron-form-grid">
            <label class="field">
              ${renderFieldLabel("Agent ID")}
              <input
                id="cron-agent-id"
                .value=${props.form.agentId}
                list="cron-agent-suggestions"
                ?disabled=${props.form.clearAgent}
                @input=${(e: Event) =>
                  props.onFormChange({ agentId: (e.target as HTMLInputElement).value })}
                placeholder="main or ops"
              />
              <div class="schedule-modal-help">
                Start typing to pick a known agent, or enter a custom one.
              </div>
            </label>
            <label class="field">
              <span>Description</span>
              <input
                .value=${props.form.description}
                placeholder="Optional context for this task"
                @input=${(e: Event) =>
                  props.onFormChange({ description: (e.target as HTMLInputElement).value })}
              />
            </label>
            <label class="field">
              ${renderFieldLabel("Wake mode")}
              <select
                id="cron-wake-mode"
                .value=${props.form.wakeMode}
                @change=${(e: Event) =>
                  props.onFormChange({
                    wakeMode: (e.target as HTMLSelectElement).value as CronFormState["wakeMode"],
                  })}
              >
                <option value="now">Now</option>
                <option value="next-heartbeat">Next heartbeat</option>
              </select>
              <div class="schedule-modal-help">Now triggers immediately. Next heartbeat waits for the next cycle.</div>
            </label>
            <label class="field checkbox cron-checkbox cron-checkbox-inline">
              <input
                type="checkbox"
                .checked=${props.form.deleteAfterRun}
                @change=${(e: Event) =>
                  props.onFormChange({
                    deleteAfterRun: (e.target as HTMLInputElement).checked,
                  })}
              />
              <span class="field-checkbox__label">Delete after run</span>
              <div class="schedule-modal-help">Best for one-shot reminders that should auto-clean up.</div>
            </label>
            ${
              isCronSchedule
                ? html`
                    <label class="field checkbox cron-checkbox cron-span-2">
                      <input
                        type="checkbox"
                        .checked=${props.form.scheduleExact}
                        @change=${(e: Event) =>
                          props.onFormChange({
                            scheduleExact: (e.target as HTMLInputElement).checked,
                          })}
                      />
                      <span class="field-checkbox__label">Exact timing (no stagger)</span>
                      <div class="schedule-modal-help">Run on exact cron boundaries with no spread.</div>
                    </label>
                    <div class="cron-stagger-group cron-span-2">
                      <label class="field">
                        ${renderFieldLabel("Stagger window")}
                        <input
                          id="cron-stagger-amount"
                          .value=${props.form.staggerAmount}
                          ?disabled=${props.form.scheduleExact}
                          aria-invalid=${props.fieldErrors.staggerAmount ? "true" : "false"}
                          aria-describedby=${ifDefined(
                            props.fieldErrors.staggerAmount
                              ? errorIdForField("staggerAmount")
                              : undefined,
                          )}
                          @input=${(e: Event) =>
                            props.onFormChange({
                              staggerAmount: (e.target as HTMLInputElement).value,
                            })}
                          placeholder="30"
                        />
                        ${renderFieldError(
                          props.fieldErrors.staggerAmount,
                          errorIdForField("staggerAmount"),
                        )}
                      </label>
                      <label class="field">
                        <span>Stagger unit</span>
                        <select
                          .value=${props.form.staggerUnit}
                          ?disabled=${props.form.scheduleExact}
                          @change=${(e: Event) =>
                            props.onFormChange({
                              staggerUnit: (e.target as HTMLSelectElement)
                                .value as CronFormState["staggerUnit"],
                            })}
                        >
                          <option value="seconds">Seconds</option>
                          <option value="minutes">Minutes</option>
                        </select>
                      </label>
                    </div>
                  `
                : nothing
            }
            ${
              isAgentTurn
                ? html`
                    <label class="field">
                      ${renderFieldLabel("Model")}
                      <input
                        id="cron-payload-model"
                        .value=${props.form.payloadModel}
                        list="cron-model-suggestions"
                        @input=${(e: Event) =>
                          props.onFormChange({
                            payloadModel: (e.target as HTMLInputElement).value,
                          })}
                        placeholder="openai/gpt-5.2"
                      />
                      <div class="schedule-modal-help">
                        Start typing to pick a known model, or enter a custom one.
                      </div>
                    </label>
                    <label class="field">
                      ${renderFieldLabel("Thinking")}
                      <input
                        id="cron-payload-thinking"
                        .value=${props.form.payloadThinking}
                        list="cron-thinking-suggestions"
                        @input=${(e: Event) =>
                          props.onFormChange({
                            payloadThinking: (e.target as HTMLInputElement).value,
                          })}
                        placeholder="low"
                      />
                      <div class="schedule-modal-help">Use a suggested level or enter a provider-specific value.</div>
                    </label>
                    <label class="field">
                      ${renderFieldLabel("Timeout (seconds)")}
                      <input
                        id="cron-timeout-seconds"
                        .value=${props.form.timeoutSeconds}
                        placeholder="Optional, e.g. 90"
                        aria-invalid=${props.fieldErrors.timeoutSeconds ? "true" : "false"}
                        aria-describedby=${ifDefined(
                          props.fieldErrors.timeoutSeconds
                            ? errorIdForField("timeoutSeconds")
                            : undefined,
                        )}
                        @input=${(e: Event) =>
                          props.onFormChange({
                            timeoutSeconds: (e.target as HTMLInputElement).value,
                          })}
                      />
                      <div class="schedule-modal-help">
                        Optional. Leave blank to use the gateway default timeout behavior for this run.
                      </div>
                      ${renderFieldError(
                        props.fieldErrors.timeoutSeconds,
                        errorIdForField("timeoutSeconds"),
                      )}
                    </label>
                  `
                : nothing
            }
            <label class="field checkbox cron-checkbox cron-checkbox-inline">
              <input
                type="checkbox"
                .checked=${props.form.enabled}
                @change=${(e: Event) =>
                  props.onFormChange({ enabled: (e.target as HTMLInputElement).checked })}
              />
              <span class="field-checkbox__label">Enabled</span>
            </label>
            <label class="field checkbox cron-checkbox cron-checkbox-inline">
              <input
                type="checkbox"
                .checked=${props.form.clearAgent}
                @change=${(e: Event) =>
                  props.onFormChange({
                    clearAgent: (e.target as HTMLInputElement).checked,
                  })}
              />
              <span class="field-checkbox__label">Clear agent override</span>
              <div class="schedule-modal-help">Force this task to use the gateway default assistant.</div>
            </label>
            ${
              selectedDeliveryMode !== "none"
                ? html`
                    <label class="field checkbox cron-checkbox cron-span-2">
                      <input
                        type="checkbox"
                        .checked=${props.form.deliveryBestEffort}
                        @change=${(e: Event) =>
                          props.onFormChange({
                            deliveryBestEffort: (e.target as HTMLInputElement).checked,
                          })}
                      />
                      <span class="field-checkbox__label">Best effort delivery</span>
                      <div class="schedule-modal-help">Do not fail the task if delivery itself fails.</div>
                    </label>
                  `
                : nothing
            }
          </div>
        </details>

        <!-- Validation errors -->
        ${
          blockedByValidation
            ? html`
                <div class="cron-form-status" role="status" aria-live="polite">
                  <div class="cron-form-status__title">Can't save task yet</div>
                  <div class="schedule-modal-help">Fill the required fields below to enable submit.</div>
                  <ul class="cron-form-status__list">
                    ${blockingFields.map(
                      (field) => html`
                        <li>
                          <button
                            type="button"
                            class="cron-form-status__link"
                            @click=${() => focusFormField(field.inputId)}
                          >
                            ${field.label}: ${field.message}
                          </button>
                        </li>
                      `,
                    )}
                  </ul>
                </div>
              `
            : nothing
        }

        <!-- Modal actions -->
        <div class="schedule-modal-actions">
          <button class="btn" @click=${() => {
            props.onCancelEdit();
            closeScheduleModal();
          }}>Cancel</button>
          <button
            class="btn primary"
            ?disabled=${props.busy || !props.canSubmit}
            @click=${() => {
              props.onAdd();
              if (props.canSubmit) {
                closeScheduleModal();
              }
            }}
          >
            ${props.busy ? "Saving\u2026" : isEditing ? "Save Task" : "Create Task"}
          </button>
          ${
            submitDisabledReason
              ? html`<div class="cron-submit-reason" aria-live="polite">${submitDisabledReason}</div>`
              : nothing
          }
        </div>
      </div>
    </dialog>

    <!-- Run History (collapsible) -->
    <details class="schedule-history">
      <summary class="schedule-history-toggle">
        Run History (${props.runsTotal} runs)
      </summary>
      <div class="schedule-history-content">
        <div class="row" style="justify-content: space-between; align-items: flex-start; gap: 12px;">
          <div class="card-sub">
            ${
              props.runsScope === "all"
                ? "Latest runs across all tasks."
                : `Latest runs for ${selectedRunTitle}.`
            }
          </div>
          <div class="muted">${runs.length} shown of ${props.runsTotal}</div>
        </div>
        <div class="cron-run-filters">
          <div class="cron-run-filters__row cron-run-filters__row--primary">
            <label class="field">
              <span>Scope</span>
              <select
                .value=${props.runsScope}
                @change=${(e: Event) =>
                  props.onRunsFiltersChange({
                    cronRunsScope: (e.target as HTMLSelectElement).value as CronRunScope,
                  })}
              >
                <option value="all">All tasks</option>
                <option value="job" ?disabled=${props.runsJobId == null}>Selected task</option>
              </select>
            </label>
            <label class="field cron-run-filter-search">
              <span>Search runs</span>
              <input
                .value=${props.runsQuery}
                placeholder="Summary, error, or task"
                @input=${(e: Event) =>
                  props.onRunsFiltersChange({
                    cronRunsQuery: (e.target as HTMLInputElement).value,
                  })}
              />
            </label>
            <label class="field">
              <span>Sort</span>
              <select
                .value=${props.runsSortDir}
                @change=${(e: Event) =>
                  props.onRunsFiltersChange({
                    cronRunsSortDir: (e.target as HTMLSelectElement).value as CronSortDir,
                  })}
              >
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </label>
          </div>
          <div class="cron-run-filters__row cron-run-filters__row--secondary">
            ${renderRunFilterDropdown({
              id: "status",
              title: "Status",
              summary: statusSummary,
              options: RUN_STATUS_OPTIONS,
              selected: props.runsStatuses,
              onToggle: (value, checked) => {
                const next = toggleSelection(
                  props.runsStatuses,
                  value as CronRunsStatusValue,
                  checked,
                );
                void props.onRunsFiltersChange({ cronRunsStatuses: next });
              },
              onClear: () => {
                void props.onRunsFiltersChange({ cronRunsStatuses: [] });
              },
            })}
            ${renderRunFilterDropdown({
              id: "delivery",
              title: "Delivery",
              summary: deliverySummary,
              options: RUN_DELIVERY_OPTIONS,
              selected: props.runsDeliveryStatuses,
              onToggle: (value, checked) => {
                const next = toggleSelection(
                  props.runsDeliveryStatuses,
                  value as CronDeliveryStatus,
                  checked,
                );
                void props.onRunsFiltersChange({ cronRunsDeliveryStatuses: next });
              },
              onClear: () => {
                void props.onRunsFiltersChange({ cronRunsDeliveryStatuses: [] });
              },
            })}
          </div>
        </div>
        ${
          props.runsScope === "job" && props.runsJobId == null
            ? html`
                <div class="muted" style="margin-top: 12px">Select a task to inspect run history.</div>
              `
            : runs.length === 0
              ? html`
                  <div class="muted" style="margin-top: 12px">No matching runs.</div>
                `
              : html`
                  <div class="list" style="margin-top: 12px;">
                    ${runs.map((entry) => renderRun(entry, props.basePath))}
                  </div>
                `
        }
        ${
          (props.runsScope === "all" || props.runsJobId != null) && props.runsHasMore
            ? html`
                <div class="row" style="margin-top: 12px">
                  <button
                    class="btn"
                    ?disabled=${props.runsLoadingMore}
                    @click=${props.onLoadMoreRuns}
                  >
                    ${props.runsLoadingMore ? "Loading\u2026" : "Load more runs"}
                  </button>
                </div>
              `
            : nothing
        }
      </div>
    </details>

    ${renderSuggestionList("cron-agent-suggestions", props.agentSuggestions)}
    ${renderSuggestionList("cron-model-suggestions", props.modelSuggestions)}
    ${renderSuggestionList("cron-thinking-suggestions", props.thinkingSuggestions)}
    ${renderSuggestionList("cron-tz-suggestions", props.timezoneSuggestions)}
    ${renderSuggestionList("cron-delivery-to-suggestions", props.deliveryToSuggestions)}
  `;
}

/* ===========================================================================
   Schedule card (replaces renderJob)
   =========================================================================== */

function renderScheduleCard(job: CronJob, props: CronProps) {
  const preview =
    job.payload.kind === "systemEvent"
      ? truncate(job.payload.text, 60)
      : truncate(job.payload.message, 60);
  const status = job.state?.lastStatus ?? null;
  const statusLabel = status ?? "never run";
  const statusClass =
    status === "ok"
      ? "schedule-card-status--ok"
      : status === "error"
        ? "schedule-card-status--error"
        : "schedule-card-status--neutral";

  return html`
    <div
      class="schedule-card ${job.enabled ? "" : "schedule-card--paused"}"
      @click=${(e: Event) => {
        // Don't open modal if clicking toggle or overflow menu
        const target = e.target as HTMLElement;
        if (target.closest(".schedule-card-toggle") || target.closest(".schedule-card-overflow")) {
          return;
        }
        props.onEdit(job);
        openScheduleModal();
      }}
    >
      <div class="schedule-card-header">
        <div class="schedule-card-name">${job.name}</div>
        <label class="schedule-card-toggle" @click=${(e: Event) => e.stopPropagation()}>
          <input
            type="checkbox"
            .checked=${job.enabled}
            ?disabled=${props.busy}
            @change=${() => props.onToggle(job, !job.enabled)}
          />
          <span class="toggle-switch-track"></span>
        </label>
      </div>
      <div class="schedule-card-preview">${preview}</div>
      <div class="schedule-card-schedule">${formatCronSchedule(job)}</div>
      <div class="schedule-card-footer">
        <span class="schedule-card-status ${statusClass}">${statusLabel}</span>
        <div class="schedule-card-actions">
          <details class="schedule-card-overflow" @click=${(e: Event) => e.stopPropagation()}>
            <summary class="schedule-card-overflow-btn">&hellip;</summary>
            <div class="schedule-card-overflow-menu">
              <button @click=${() => {
                props.onRun(job);
              }}>Run now</button>
              <button @click=${() => {
                props.onClone(job);
                openScheduleModal();
              }}>Clone</button>
              <button @click=${() => {
                props.onLoadRuns(job.id);
              }}>History</button>
              <button class="danger" @click=${() => {
                props.onRemove(job);
              }}>Delete</button>
            </div>
          </details>
        </div>
      </div>
    </div>
  `;
}

/* ===========================================================================
   Schedule fields (kept from original)
   =========================================================================== */

function renderScheduleFields(props: CronProps) {
  const form = props.form;
  if (form.scheduleKind === "at") {
    return html`
      <label class="field cron-span-2" style="margin-top: 12px;">
        ${renderFieldLabel("Run at", true)}
        <input
          id="cron-schedule-at"
          type="datetime-local"
          .value=${form.scheduleAt}
          aria-invalid=${props.fieldErrors.scheduleAt ? "true" : "false"}
          aria-describedby=${ifDefined(
            props.fieldErrors.scheduleAt ? errorIdForField("scheduleAt") : undefined,
          )}
          @input=${(e: Event) =>
            props.onFormChange({
              scheduleAt: (e.target as HTMLInputElement).value,
            })}
        />
        ${renderFieldError(props.fieldErrors.scheduleAt, errorIdForField("scheduleAt"))}
      </label>
    `;
  }
  if (form.scheduleKind === "every") {
    return html`
      <div class="form-grid cron-form-grid" style="margin-top: 12px;">
        <label class="field">
          ${renderFieldLabel("Every", true)}
          <input
            id="cron-every-amount"
            .value=${form.everyAmount}
            aria-invalid=${props.fieldErrors.everyAmount ? "true" : "false"}
            aria-describedby=${ifDefined(
              props.fieldErrors.everyAmount ? errorIdForField("everyAmount") : undefined,
            )}
            @input=${(e: Event) =>
              props.onFormChange({
                everyAmount: (e.target as HTMLInputElement).value,
              })}
            placeholder="30"
          />
          ${renderFieldError(props.fieldErrors.everyAmount, errorIdForField("everyAmount"))}
        </label>
        <label class="field">
          <span>Unit</span>
          <select
            .value=${form.everyUnit}
            @change=${(e: Event) =>
              props.onFormChange({
                everyUnit: (e.target as HTMLSelectElement).value as CronFormState["everyUnit"],
              })}
          >
            <option value="minutes">Minutes</option>
            <option value="hours">Hours</option>
            <option value="days">Days</option>
          </select>
        </label>
      </div>
    `;
  }
  return html`
    <div class="form-grid cron-form-grid" style="margin-top: 12px;">
      <label class="field">
        ${renderFieldLabel("Expression", true)}
        <input
          id="cron-cron-expr"
          .value=${form.cronExpr}
          aria-invalid=${props.fieldErrors.cronExpr ? "true" : "false"}
          aria-describedby=${ifDefined(
            props.fieldErrors.cronExpr ? errorIdForField("cronExpr") : undefined,
          )}
          @input=${(e: Event) =>
            props.onFormChange({ cronExpr: (e.target as HTMLInputElement).value })}
          placeholder="0 7 * * *"
        />
        ${renderFieldError(props.fieldErrors.cronExpr, errorIdForField("cronExpr"))}
      </label>
      <label class="field">
        <span>Timezone (optional)</span>
        <input
          .value=${form.cronTz}
          list="cron-tz-suggestions"
          @input=${(e: Event) =>
            props.onFormChange({ cronTz: (e.target as HTMLInputElement).value })}
          placeholder="America/Los_Angeles"
        />
        <div class="schedule-modal-help">Pick a common timezone or enter any valid IANA timezone.</div>
      </label>
      <div class="schedule-modal-help cron-span-2">Need jitter? Use Advanced \u2192 Stagger window / Stagger unit.</div>
    </div>
  `;
}

/* ===========================================================================
   Run history entry (kept from original)
   =========================================================================== */

function formatRunNextLabel(nextRunAtMs: number, nowMs = Date.now()) {
  const rel = formatRelativeTimestamp(nextRunAtMs);
  return nextRunAtMs > nowMs ? `Next ${rel}` : `Due ${rel}`;
}

function renderRun(entry: CronRunLogEntry, basePath: string) {
  const chatUrl =
    typeof entry.sessionKey === "string" && entry.sessionKey.trim().length > 0
      ? `${pathForTab("chat", basePath)}?session=${encodeURIComponent(entry.sessionKey)}`
      : null;
  const status = entry.status ?? "unknown";
  const delivery = entry.deliveryStatus ?? "not-requested";
  const usage = entry.usage;
  const usageSummary =
    usage && typeof usage.total_tokens === "number"
      ? `${usage.total_tokens} tokens`
      : usage && typeof usage.input_tokens === "number" && typeof usage.output_tokens === "number"
        ? `${usage.input_tokens} in / ${usage.output_tokens} out`
        : null;
  return html`
    <div class="list-item cron-run-entry">
      <div class="list-main cron-run-entry__main">
        <div class="list-title cron-run-entry__title">
          ${entry.jobName ?? entry.jobId}
          <span class="muted"> \u00B7 ${status}</span>
        </div>
        <div class="list-sub cron-run-entry__summary">${entry.summary ?? entry.error ?? "No summary."}</div>
        <div class="chip-row" style="margin-top: 6px;">
          <span class="chip">${delivery}</span>
          ${entry.model ? html`<span class="chip">${entry.model}</span>` : nothing}
          ${entry.provider ? html`<span class="chip">${entry.provider}</span>` : nothing}
          ${usageSummary ? html`<span class="chip">${usageSummary}</span>` : nothing}
        </div>
      </div>
      <div class="list-meta cron-run-entry__meta">
        <div>${formatMs(entry.ts)}</div>
        ${typeof entry.runAtMs === "number" ? html`<div class="muted">Run at ${formatMs(entry.runAtMs)}</div>` : nothing}
        <div class="muted">${entry.durationMs ?? 0}ms</div>
        ${
          typeof entry.nextRunAtMs === "number"
            ? html`<div class="muted">${formatRunNextLabel(entry.nextRunAtMs)}</div>`
            : nothing
        }
        ${
          chatUrl
            ? html`<div><a class="session-link" href=${chatUrl}>Open run chat</a></div>`
            : nothing
        }
        ${entry.error ? html`<div class="muted">${entry.error}</div>` : nothing}
        ${entry.deliveryError ? html`<div class="muted">${entry.deliveryError}</div>` : nothing}
      </div>
    </div>
  `;
}
