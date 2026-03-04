import { html, nothing } from "lit";
import type { SupabaseUser } from "../supabase.ts";
import type { ThemeTransitionContext } from "../theme-transition.ts";
import type { ThemeMode } from "../theme.ts";

export type SettingsProps = {
  authUser: SupabaseUser | null;
  authLoading: boolean;
  authError: string | null;
  settingsEmail: string;
  settingsPassword: string;
  settingsAuthMode: "login" | "signup";
  settingsName: string;
  settingsNameDirty: boolean;
  theme: ThemeMode;
  settingsBillingStatus: string | null;
  settingsBillingLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignUp: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: () => Promise<void>;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onAuthModeToggle: () => void;
  onNameChange: (v: string) => void;
  setTheme: (theme: ThemeMode, context?: ThemeTransitionContext) => void;
  onOpenBillingPortal: () => void;
};

export function renderSettings(props: SettingsProps) {
  return html`
    ${renderAccountCard(props)}
    ${renderBillingCard(props)}
    ${renderPreferencesCard(props)}
  `;
}

// ---------------------------------------------------------------------------
// Card 1 — Account
// ---------------------------------------------------------------------------

function renderAccountCard(props: SettingsProps) {
  if (props.authUser) {
    return renderLoggedInAccount(props);
  }
  return renderAuthForm(props);
}

function renderAuthForm(props: SettingsProps) {
  const isLogin = props.settingsAuthMode === "login";
  const onSubmit = (e: Event) => {
    e.preventDefault();
    void (isLogin ? props.onSignIn() : props.onSignUp());
  };

  return html`
    <section class="card">
      <div class="card-title">Account</div>
      <div class="card-sub">Sign in or create an account to manage your workspace.</div>

      ${
        props.authError
          ? html`<div class="callout danger" style="margin-top: 12px;">${props.authError}</div>`
          : nothing
      }

      <form class="settings-auth-form" @submit=${onSubmit}>
        <label class="field">
          <span>Email</span>
          <input
            type="email"
            .value=${props.settingsEmail}
            @input=${(e: Event) => props.onEmailChange((e.target as HTMLInputElement).value)}
            placeholder="you@example.com"
            autocomplete="email"
          />
        </label>
        <label class="field">
          <span>Password</span>
          <input
            type="password"
            .value=${props.settingsPassword}
            @input=${(e: Event) => props.onPasswordChange((e.target as HTMLInputElement).value)}
            placeholder="Password"
            autocomplete=${isLogin ? "current-password" : "new-password"}
          />
        </label>
        <div class="row" style="gap: 10px; margin-top: 8px;">
          <button class="btn primary" type="submit" ?disabled=${props.authLoading}>
            ${props.authLoading ? "Loading\u2026" : isLogin ? "Sign In" : "Sign Up"}
          </button>
          <button
            class="btn"
            type="button"
            @click=${props.onAuthModeToggle}
          >
            ${isLogin ? "Need an account? Sign Up" : "Have an account? Sign In"}
          </button>
        </div>
      </form>
    </section>
  `;
}

function renderLoggedInAccount(props: SettingsProps) {
  const user = props.authUser!;
  const email = user.email ?? "";
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    "";
  const initials = deriveInitials(fullName || email);

  return html`
    <section class="card">
      <div class="card-title">Account</div>
      <div class="card-sub">Manage your profile and sign out.</div>

      <div class="settings-profile-row">
        <div class="settings-avatar" title=${email}>${initials}</div>
        <div class="settings-profile-info">
          <div class="settings-profile-email">${email}</div>
          ${fullName ? html`<div class="muted">${fullName}</div>` : nothing}
        </div>
      </div>

      <label class="field" style="margin-top: 14px;">
        <span>Display name</span>
        <input
          .value=${props.settingsName}
          @input=${(e: Event) => {
            props.onNameChange((e.target as HTMLInputElement).value);
          }}
          placeholder="Your name"
        />
      </label>

      ${
        props.authError
          ? html`<div class="callout danger" style="margin-top: 12px;">${props.authError}</div>`
          : nothing
      }

      <div class="row" style="gap: 10px; margin-top: 12px;">
        <button
          class="btn primary"
          ?disabled=${props.authLoading || !props.settingsNameDirty}
          @click=${() => void props.onUpdateProfile()}
        >
          ${props.authLoading ? "Saving\u2026" : "Save"}
        </button>
        <button
          class="btn"
          ?disabled=${props.authLoading}
          @click=${() => void props.onSignOut()}
        >
          Sign Out
        </button>
      </div>
    </section>
  `;
}

function deriveInitials(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) {
    return "?";
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

// ---------------------------------------------------------------------------
// Card 2 — Billing
// ---------------------------------------------------------------------------

function renderBillingCard(props: SettingsProps) {
  const status = props.settingsBillingStatus ?? "none";
  const badgeClass = status === "active" ? "chip-ok" : status === "trial" ? "chip-warn" : "";

  return html`
    <section class="card">
      <div class="card-title">Billing</div>
      <div class="card-sub">Manage your subscription and payment details.</div>

      <div class="settings-plan-row">
        <span class="chip ${badgeClass}">${status === "none" ? "No subscription" : status}</span>
      </div>

      <div class="row" style="gap: 10px; margin-top: 14px;">
        <button
          class="btn"
          ?disabled=${props.settingsBillingLoading}
          @click=${props.onOpenBillingPortal}
        >
          ${props.settingsBillingLoading ? "Loading\u2026" : "Manage Billing"}
        </button>
        ${
          status === "none"
            ? html`<button class="btn primary" @click=${props.onOpenBillingPortal}>Upgrade</button>`
            : nothing
        }
      </div>
    </section>
  `;
}

// ---------------------------------------------------------------------------
// Card 3 — Preferences
// ---------------------------------------------------------------------------

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function renderPreferencesCard(props: SettingsProps) {
  return html`
    <section class="card">
      <div class="card-title">Preferences</div>
      <div class="card-sub">Customize your dashboard experience.</div>

      <div style="margin-top: 14px;">
        <span class="field-label">Theme</span>
        <div class="settings-theme-options">
          ${THEME_OPTIONS.map(
            (opt) => html`
              <label class="settings-theme-option ${props.theme === opt.value ? "settings-theme-option--active" : ""}">
                <input
                  type="radio"
                  name="theme"
                  .value=${opt.value}
                  .checked=${props.theme === opt.value}
                  @change=${(e: Event) => {
                    const target = e.target as HTMLInputElement;
                    if (target.checked) {
                      props.setTheme(target.value as ThemeMode, { element: target });
                    }
                  }}
                />
                <span>${opt.label}</span>
              </label>
            `,
          )}
        </div>
      </div>
    </section>
  `;
}
