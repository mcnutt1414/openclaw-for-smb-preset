import { html, nothing } from "lit";
import type { SkillMessageMap } from "../controllers/skills.ts";
import { clampText } from "../format.ts";
import type { SkillStatusEntry, SkillStatusReport } from "../types.ts";
import { groupSkills } from "./skills-grouping.ts";
import { computeSkillMissing } from "./skills-shared.ts";

export type SkillsProps = {
  loading: boolean;
  report: SkillStatusReport | null;
  error: string | null;
  filter: string;
  edits: Record<string, string>;
  busyKey: string | null;
  messages: SkillMessageMap;
  onFilterChange: (next: string) => void;
  onRefresh: () => void;
  onToggle: (skillKey: string, enabled: boolean) => void;
  onEdit: (skillKey: string, value: string) => void;
  onSaveKey: (skillKey: string) => void;
  onInstall: (skillKey: string, name: string, installId: string) => void;
};

export function renderSkills(props: SkillsProps) {
  const skills = props.report?.skills ?? [];
  const filter = props.filter.trim().toLowerCase();
  const filtered = filter
    ? skills.filter((skill) =>
        [skill.name, skill.description, skill.source].join(" ").toLowerCase().includes(filter),
      )
    : skills;
  const groups = groupSkills(filtered);

  return html`
    <section class="card">
      <div class="row" style="justify-content: space-between;">
        <div>
          <div class="card-title">Skills</div>
          <div class="card-sub">Enable the capabilities your assistant needs.</div>
        </div>
        <button class="btn" ?disabled=${props.loading} @click=${props.onRefresh}>
          ${props.loading ? "Loading\u2026" : "Refresh"}
        </button>
      </div>

      <div class="filters" style="margin-top: 14px;">
        <label class="field" style="flex: 1;">
          <span>Search</span>
          <input
            .value=${props.filter}
            @input=${(e: Event) => props.onFilterChange((e.target as HTMLInputElement).value)}
            placeholder="Search skills\u2026"
          />
        </label>
        <div class="muted">${filtered.length} skills</div>
      </div>

      ${
        props.error
          ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>`
          : nothing
      }

      ${
        filtered.length === 0
          ? html`
              <div class="muted" style="margin-top: 16px">No skills found.</div>
            `
          : html`
          <div style="margin-top: 16px;">
            ${groups.map(
              (group) => html`
              <div class="section-divider">
                <span class="section-divider-label">${group.label}</span>
                <span class="section-divider-count">${group.skills.length}</span>
                <span class="section-divider-line"></span>
              </div>
              <div class="skill-grid">
                ${group.skills.map((skill) => renderSkillCard(skill, props))}
              </div>
            `,
            )}
          </div>
        `
      }
    </section>
  `;
}

function renderSkillCard(skill: SkillStatusEntry, props: SkillsProps) {
  const busy = props.busyKey === skill.skillKey;
  const apiKey = props.edits[skill.skillKey] ?? "";
  const message = props.messages[skill.skillKey] ?? null;
  const canInstall = skill.install.length > 0 && skill.missing.bins.length > 0;
  const missing = computeSkillMissing(skill);
  const needsSetup = Boolean(skill.primaryEnv) || missing.length > 0;

  return html`
    <div class="skill-card ${skill.disabled ? "skill-card-disabled" : ""}">
      <div class="skill-card-emoji">${skill.emoji ?? "\u2699\uFE0F"}</div>
      <div class="skill-card-name">${skill.name}</div>
      <div class="skill-card-desc">${clampText(skill.description, 80)}</div>

      <div class="skill-card-footer">
        <label class="toggle-switch">
          <input
            type="checkbox"
            ?checked=${!skill.disabled}
            ?disabled=${busy}
            @change=${() => props.onToggle(skill.skillKey, skill.disabled)}
          />
          <span class="toggle-switch-track"></span>
        </label>

        <div class="skill-card-actions">
          ${
            canInstall
              ? html`<button
                class="btn"
                style="font-size: 12px; padding: 4px 10px;"
                ?disabled=${busy}
                @click=${() => props.onInstall(skill.skillKey, skill.name, skill.install[0].id)}
              >${busy ? "Installing\u2026" : "Install"}</button>`
              : nothing
          }
        </div>
      </div>

      ${
        message
          ? html`<div class="muted" style="margin-top: 6px; font-size: 12px; color: ${
              message.kind === "error" ? "var(--danger)" : "var(--ok)"
            };">${message.message}</div>`
          : nothing
      }

      ${
        needsSetup && !skill.disabled
          ? html`
          <details class="skill-card-expand">
            <summary class="skill-card-setup">Requires setup</summary>
            <div style="margin-top: 8px;">
              ${
                missing.length > 0
                  ? html`<div class="muted" style="font-size: 12px; margin-bottom: 8px;">Missing: ${missing.join(", ")}</div>`
                  : nothing
              }
              ${
                skill.primaryEnv
                  ? html`
                  <div class="field">
                    <span>API key</span>
                    <input
                      type="password"
                      .value=${apiKey}
                      @input=${(e: Event) => props.onEdit(skill.skillKey, (e.target as HTMLInputElement).value)}
                    />
                  </div>
                  <button
                    class="btn primary"
                    style="margin-top: 8px; font-size: 12px; padding: 4px 10px;"
                    ?disabled=${busy}
                    @click=${() => props.onSaveKey(skill.skillKey)}
                  >Save key</button>
                `
                  : nothing
              }
            </div>
          </details>
        `
          : nothing
      }
    </div>
  `;
}
