# Dashboard Channels & Skills Redesign - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace developer-focused status lists and jargon chips with visual, SMB-friendly channel cards and skill tile grids.

**Architecture:** Pure presentation-layer changes. All new CSS classes go in `ui/src/styles/components.css`. Channel cards get brand-colored top borders, inline SVG icons, and composite status pills. Skills become a responsive card grid with toggle switches. Technical details move behind expandable `<details>` sections. No controller/API/type changes.

**Tech Stack:** Lit 3 (web components, `html` tagged templates), vanilla CSS with CSS custom properties, Vite dev server.

---

### Task 1: Add CSS for channel cards, status pills, toggle switches, and skill grid

**Files:**

- Modify: `ui/src/styles/components.css` (append new sections)

**Step 1: Add channel card styles to components.css**

Append this CSS at the end of `ui/src/styles/components.css`:

```css
/* ===========================================
   Channel Cards - Brand-colored visual cards
   =========================================== */

.channel-card {
  border: 1px solid var(--border);
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 0;
  overflow: hidden;
  animation: rise 0.35s var(--ease-out) backwards;
  transition:
    border-color var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 var(--card-highlight);
}

.channel-card:hover {
  border-color: var(--border-strong);
  box-shadow:
    var(--shadow-md),
    inset 0 1px 0 var(--card-highlight);
}

.channel-card-stripe {
  height: 4px;
  width: 100%;
}

.channel-card-body {
  padding: 20px;
}

.channel-card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.channel-card-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.channel-card-icon svg {
  width: 20px;
  height: 20px;
  fill: #fff;
}

.channel-card-info {
  flex: 1;
  min-width: 0;
}

.channel-card-name {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-strong);
}

.channel-card-desc {
  color: var(--muted);
  font-size: 13px;
  margin-top: 2px;
  line-height: 1.4;
}

.channel-card-status {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.channel-card-activity {
  color: var(--muted);
  font-size: 12px;
}

.channel-card-details {
  margin-top: 16px;
  border-top: 1px solid var(--border);
  padding-top: 12px;
}

.channel-card-details summary {
  cursor: pointer;
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  user-select: none;
  padding: 4px 0;
  list-style: none;
}

.channel-card-details summary::before {
  content: "▸ ";
}

.channel-card-details[open] summary::before {
  content: "▾ ";
}

.channel-card-details-content {
  margin-top: 12px;
}

/* ===========================================
   Status Pills
   =========================================== */

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
}

.status-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-pill-connected {
  background: var(--ok-subtle);
  color: var(--ok);
}

.status-pill-connected .status-pill-dot {
  background: var(--ok);
  animation: pulse-subtle 2s ease-in-out infinite;
}

.status-pill-reconnecting {
  background: var(--warn-subtle);
  color: var(--warn);
}

.status-pill-reconnecting .status-pill-dot {
  background: var(--warn);
  animation: pulse-subtle 1.5s ease-in-out infinite;
}

.status-pill-error {
  background: var(--danger-subtle);
  color: var(--danger);
}

.status-pill-error .status-pill-dot {
  background: var(--danger);
}

.status-pill-inactive {
  background: var(--bg-muted);
  color: var(--muted);
}

.status-pill-inactive .status-pill-dot {
  background: var(--muted-strong);
}

.btn-setup {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  border-radius: var(--radius-full);
  font-size: 13px;
  font-weight: 600;
  background: var(--accent-subtle);
  color: var(--accent);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-out);
}

.btn-setup:hover {
  background: var(--accent);
  color: var(--accent-foreground);
}

/* ===========================================
   Toggle Switch
   =========================================== */

.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  gap: 8px;
  user-select: none;
}

.toggle-switch input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-switch-track {
  position: relative;
  width: 36px;
  height: 20px;
  background: var(--border-strong);
  border-radius: var(--radius-full);
  transition: background var(--duration-fast) var(--ease-out);
  flex-shrink: 0;
}

.toggle-switch input:checked + .toggle-switch-track {
  background: var(--ok);
}

.toggle-switch-track::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: transform var(--duration-fast) var(--ease-spring);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
}

.toggle-switch input:checked + .toggle-switch-track::after {
  transform: translateX(16px);
}

.toggle-switch input:focus-visible + .toggle-switch-track {
  box-shadow: var(--focus-ring);
}

.toggle-switch-label {
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
}

/* ===========================================
   Skill Cards - App store tile grid
   =========================================== */

.skill-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

@media (max-width: 900px) {
  .skill-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .skill-grid {
    grid-template-columns: 1fr;
  }
}

.skill-card {
  border: 1px solid var(--border);
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 16px;
  animation: rise 0.35s var(--ease-out) backwards;
  transition:
    border-color var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    opacity var(--duration-normal) var(--ease-out);
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 var(--card-highlight);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skill-card:hover {
  border-color: var(--border-strong);
  box-shadow:
    var(--shadow-md),
    inset 0 1px 0 var(--card-highlight);
}

.skill-card-disabled {
  opacity: 0.5;
}

.skill-card-emoji {
  font-size: 24px;
  line-height: 1;
}

.skill-card-name {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-strong);
}

.skill-card-desc {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
  flex: 1;
}

.skill-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  gap: 8px;
}

.skill-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.skill-card-setup {
  font-size: 12px;
  color: var(--accent);
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  font-weight: 500;
}

.skill-card-setup:hover {
  text-decoration: underline;
}

.skill-card-expand {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

/* ===========================================
   Section Divider - Group headers
   =========================================== */

.section-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 20px 0 12px;
}

.section-divider:first-child {
  margin-top: 0;
}

.section-divider-label {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted);
  white-space: nowrap;
}

.section-divider-count {
  font-size: 11px;
  font-weight: 600;
  background: var(--bg-muted);
  color: var(--muted);
  padding: 2px 8px;
  border-radius: var(--radius-full);
  line-height: 1.3;
}

.section-divider-line {
  flex: 1;
  height: 1px;
  background: var(--border);
}
```

**Step 2: Verify the dev server compiles**

Run: `cd ui && pnpm dev` (or verify no CSS syntax errors by checking the existing build)

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`
Expected: Build succeeds with no CSS errors.

**Step 3: Commit**

```bash
scripts/committer "Control UI: add CSS for channel cards, status pills, toggle switches, and skill grid" ui/src/styles/components.css
```

---

### Task 2: Add shared channel helpers (icons, brand colors, status derivation, value props)

**Files:**

- Modify: `ui/src/ui/views/channels.shared.ts` (add new exports, keep existing ones)

**Step 1: Add shared helpers to channels.shared.ts**

Add these new exports after the existing code in `channels.shared.ts`:

```typescript
import { html, nothing, type TemplateResult } from "lit";
import type { ChannelAccountSnapshot, ChannelsStatusSnapshot } from "../types.ts";
import { formatRelativeTimestamp } from "../format.ts";
import type { ChannelKey, ChannelsProps } from "./channels.types.ts";

// -- existing channelEnabled, getChannelAccountCount, renderChannelAccountCount stay --

/** Brand color for each channel, used for stripe + icon background. */
export function channelBrandColor(key: ChannelKey): string {
  const colors: Record<string, string> = {
    whatsapp: "#25D366",
    telegram: "#229ED9",
    discord: "#5865F2",
    slack: "#4A154B",
    signal: "#3A76F0",
    imessage: "#34AADC",
    nostr: "#8B5CF6",
    googlechat: "#00AC47",
  };
  return colors[key] ?? "#14b8a6";
}

/** One-liner value prop for SMB owners. */
export function channelValueProp(key: ChannelKey): string {
  const props: Record<string, string> = {
    whatsapp: "Reach customers on WhatsApp",
    telegram: "Connect your Telegram bot",
    discord: "Manage your Discord community",
    slack: "Integrate with your team\u2019s Slack",
    signal: "Secure messaging with Signal",
    imessage: "Apple iMessage integration",
    nostr: "Decentralized social presence",
    googlechat: "Connect Google Chat workspace",
  };
  return props[key] ?? "Connect this channel";
}

export type ChannelCompositeStatus = "connected" | "reconnecting" | "error" | "inactive";

/** Derive a single user-friendly status from channel state fields. */
export function deriveChannelStatus(
  channelStatus: Record<string, unknown> | undefined,
): ChannelCompositeStatus {
  if (!channelStatus) return "inactive";
  const configured = channelStatus.configured === true;
  const running = channelStatus.running === true;
  const connected = channelStatus.connected === true;
  const linked = channelStatus.linked === true;
  const hasError =
    typeof channelStatus.lastError === "string" && channelStatus.lastError.length > 0;

  if (hasError) return "error";
  if ((connected || linked) && running) return "connected";
  if (configured && running) return "connected";
  if (configured && !running) return "reconnecting";
  return "inactive";
}

/** Human-friendly status label. */
export function statusLabel(status: ChannelCompositeStatus): string {
  switch (status) {
    case "connected":
      return "Connected";
    case "reconnecting":
      return "Reconnecting";
    case "error":
      return "Error";
    case "inactive":
      return "Set up";
  }
}

/** Render the status pill or setup button. */
export function renderStatusPill(status: ChannelCompositeStatus) {
  if (status === "inactive") {
    return html`<span class="btn-setup">Set up</span>`;
  }
  return html`
    <span class="status-pill status-pill-${status}">
      <span class="status-pill-dot"></span>
      ${statusLabel(status)}
    </span>
  `;
}

/** Pick the most recent activity timestamp from a channel status object. */
export function channelLastActivity(
  channelStatus: Record<string, unknown> | undefined,
  channelAccounts: ChannelAccountSnapshot[] | undefined,
): number | null {
  const candidates: number[] = [];
  if (channelStatus) {
    for (const key of [
      "lastMessageAt",
      "lastConnectedAt",
      "lastEventAt",
      "lastStartAt",
      "lastProbeAt",
    ]) {
      const val = channelStatus[key];
      if (typeof val === "number" && val > 0) candidates.push(val);
    }
  }
  if (channelAccounts) {
    for (const account of channelAccounts) {
      if (account.lastInboundAt) candidates.push(account.lastInboundAt);
    }
  }
  return candidates.length > 0 ? Math.max(...candidates) : null;
}

/** Render the "Active 2m ago" activity line. */
export function renderLastActivity(ts: number | null) {
  if (!ts) return nothing;
  return html`<span class="channel-card-activity">Active ${formatRelativeTimestamp(ts)}</span>`;
}

/** Inline SVG icons for each channel. Simple silhouettes. */
export function renderChannelIcon(key: ChannelKey) {
  const color = channelBrandColor(key);
  const icons: Record<string, TemplateResult> = {
    whatsapp: html`<svg viewBox="0 0 24 24">
      <path
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
      />
      <path
        d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.96 7.96 0 01-4.106-1.138l-.294-.176-2.862.85.85-2.862-.176-.294A7.96 7.96 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"
      />
    </svg>`,
    telegram: html`<svg viewBox="0 0 24 24">
      <path
        d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
      />
    </svg>`,
    discord: html`<svg viewBox="0 0 24 24">
      <path
        d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.947 2.418-2.157 2.418z"
      />
    </svg>`,
    slack: html`<svg viewBox="0 0 24 24">
      <path
        d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.27 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.163 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.163 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.163 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.27a2.527 2.527 0 0 1-2.52-2.523 2.527 2.527 0 0 1 2.52-2.52h6.315A2.528 2.528 0 0 1 24 15.163a2.528 2.528 0 0 1-2.522 2.523h-6.315z"
      />
    </svg>`,
    signal: html`<svg viewBox="0 0 24 24">
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm0-4h-2V7h2v6zm4 4h-2v-2h2v2zm0-4h-2V7h2v6z"
      />
    </svg>`,
    imessage: html`<svg viewBox="0 0 24 24">
      <path
        d="M12 2C6.477 2 2 5.813 2 10.5c0 2.61 1.432 4.943 3.665 6.49-.2.78-.607 2.104-1.16 3.01 1.708-.544 3.066-1.344 3.882-1.886A11.47 11.47 0 0012 19c5.523 0 10-3.813 10-8.5S17.523 2 12 2z"
      />
    </svg>`,
    nostr: html`<svg viewBox="0 0 24 24">
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
      />
    </svg>`,
    googlechat: html`<svg viewBox="0 0 24 24">
      <path
        d="M12 2C6.48 2 2 6.48 2 12c0 1.73.46 3.35 1.24 4.77L2 22l5.23-1.24C8.65 21.54 10.27 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm-2 13H8v-2h2v2zm0-3H8V8h2v4zm4 3h-2v-2h2v2zm0-3h-2V8h2v4z"
      />
    </svg>`,
  };
  const icon =
    icons[key] ??
    html`<svg viewBox="0 0 24 24">
      <path
        d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"
      />
    </svg>`;
  return html` <div class="channel-card-icon" style="background: ${color}">${icon}</div> `;
}

/** Wrap a channel's existing detail content in the new card shell. */
export function renderChannelCardShell(params: {
  key: ChannelKey;
  snapshot: ChannelsStatusSnapshot | null;
  channelAccounts: ChannelAccountSnapshot[] | undefined;
  detailContent: TemplateResult | typeof nothing;
  errorContent?: TemplateResult | typeof nothing;
}) {
  const { key, snapshot, channelAccounts, detailContent, errorContent } = params;
  const color = channelBrandColor(key);
  const label = resolveChannelLabelFromSnapshot(snapshot, key);
  const valueProp = channelValueProp(key);
  const channels = snapshot?.channels as Record<string, unknown> | null;
  const channelStatus = channels?.[key] as Record<string, unknown> | undefined;
  const status = deriveChannelStatus(channelStatus);
  const lastActivity = channelLastActivity(channelStatus, channelAccounts);

  return html`
    <div class="channel-card">
      <div class="channel-card-stripe" style="background: ${color}"></div>
      <div class="channel-card-body">
        <div class="channel-card-header">
          ${renderChannelIcon(key)}
          <div class="channel-card-info">
            <div class="channel-card-name">${label}</div>
            <div class="channel-card-desc">${valueProp}</div>
          </div>
        </div>

        <div class="channel-card-status">
          ${renderStatusPill(status)} ${renderLastActivity(lastActivity)}
        </div>

        ${errorContent ?? nothing}

        <details class="channel-card-details">
          <summary>Details</summary>
          <div class="channel-card-details-content">${detailContent}</div>
        </details>
      </div>
    </div>
  `;
}

function resolveChannelLabelFromSnapshot(
  snapshot: ChannelsStatusSnapshot | null,
  key: string,
): string {
  if (snapshot?.channelMeta?.length) {
    const meta = snapshot.channelMeta.find((e) => e.id === key);
    if (meta?.label) return meta.label;
  }
  if (snapshot?.channelLabels?.[key]) return snapshot.channelLabels[key];
  // Capitalize first letter as fallback
  return key.charAt(0).toUpperCase() + key.slice(1);
}
```

Note: The existing imports at the top of `channels.shared.ts` need updating. The file currently imports `html, nothing` from `lit` (it uses `nothing` in `renderChannelAccountCount`). Update the import to also include `TemplateResult` since `renderChannelCardShell` and `renderChannelIcon` return it. Also add the missing `formatRelativeTimestamp` import and the `ChannelsStatusSnapshot` type import.

**Step 2: Verify build**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`
Expected: Build succeeds.

**Step 3: Commit**

```bash
scripts/committer "Control UI: add shared channel card helpers (icons, brand colors, status pills)" ui/src/ui/views/channels.shared.ts
```

---

### Task 3: Refactor WhatsApp card to use new channel card shell

**Files:**

- Modify: `ui/src/ui/views/channels.whatsapp.ts`

**Step 1: Rewrite the WhatsApp card**

Replace the entire `renderWhatsAppCard` function body. Keep the same export signature. Wrap the existing detail content (status-list, QR code, buttons) inside `renderChannelCardShell`, passing them as `detailContent`. The error callout moves to `errorContent`.

```typescript
import { html, nothing } from "lit";
import { formatRelativeTimestamp, formatDurationHuman } from "../format.ts";
import type { WhatsAppStatus } from "../types.ts";
import { renderChannelConfigSection } from "./channels.config.ts";
import { renderChannelCardShell } from "./channels.shared.ts";
import type { ChannelsProps } from "./channels.types.ts";

export function renderWhatsAppCard(params: {
  props: ChannelsProps;
  whatsapp?: WhatsAppStatus;
  accountCountLabel: unknown;
}) {
  const { props, whatsapp } = params;

  const errorContent = whatsapp?.lastError
    ? html`<div class="callout danger" style="margin-top: 12px;">${whatsapp.lastError}</div>`
    : nothing;

  const detailContent = html`
    ${params.accountCountLabel}

    <div class="status-list" style="margin-top: 12px;">
      <div>
        <span class="label">Configured</span>
        <span>${whatsapp?.configured ? "Yes" : "No"}</span>
      </div>
      <div>
        <span class="label">Linked</span>
        <span>${whatsapp?.linked ? "Yes" : "No"}</span>
      </div>
      <div>
        <span class="label">Running</span>
        <span>${whatsapp?.running ? "Yes" : "No"}</span>
      </div>
      <div>
        <span class="label">Connected</span>
        <span>${whatsapp?.connected ? "Yes" : "No"}</span>
      </div>
      <div>
        <span class="label">Last connect</span>
        <span
          >${whatsapp?.lastConnectedAt
            ? formatRelativeTimestamp(whatsapp.lastConnectedAt)
            : "n/a"}</span
        >
      </div>
      <div>
        <span class="label">Last message</span>
        <span
          >${whatsapp?.lastMessageAt
            ? formatRelativeTimestamp(whatsapp.lastMessageAt)
            : "n/a"}</span
        >
      </div>
      <div>
        <span class="label">Auth age</span>
        <span
          >${whatsapp?.authAgeMs != null ? formatDurationHuman(whatsapp.authAgeMs) : "n/a"}</span
        >
      </div>
    </div>

    ${props.whatsappMessage
      ? html`<div class="callout" style="margin-top: 12px;">${props.whatsappMessage}</div>`
      : nothing}
    ${props.whatsappQrDataUrl
      ? html`<div class="qr-wrap"><img src=${props.whatsappQrDataUrl} alt="WhatsApp QR" /></div>`
      : nothing}

    <div class="row" style="margin-top: 14px; flex-wrap: wrap;">
      <button
        class="btn primary"
        ?disabled=${props.whatsappBusy}
        @click=${() => props.onWhatsAppStart(false)}
      >
        ${props.whatsappBusy ? "Working\u2026" : "Show QR"}
      </button>
      <button
        class="btn"
        ?disabled=${props.whatsappBusy}
        @click=${() => props.onWhatsAppStart(true)}
      >
        Relink
      </button>
      <button class="btn" ?disabled=${props.whatsappBusy} @click=${() => props.onWhatsAppWait()}>
        Wait for scan
      </button>
      <button
        class="btn danger"
        ?disabled=${props.whatsappBusy}
        @click=${() => props.onWhatsAppLogout()}
      >
        Logout
      </button>
      <button class="btn" @click=${() => props.onRefresh(true)}>Refresh</button>
    </div>

    ${renderChannelConfigSection({ channelId: "whatsapp", props })}
  `;

  return renderChannelCardShell({
    key: "whatsapp",
    snapshot: props.snapshot,
    channelAccounts: props.snapshot?.channelAccounts?.whatsapp,
    detailContent,
    errorContent,
  });
}
```

**Step 2: Verify build**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`

**Step 3: Commit**

```bash
scripts/committer "Control UI: refactor WhatsApp card to visual channel card shell" ui/src/ui/views/channels.whatsapp.ts
```

---

### Task 4: Refactor Telegram, Discord, Slack, Signal, iMessage, Google Chat cards

**Files:**

- Modify: `ui/src/ui/views/channels.telegram.ts`
- Modify: `ui/src/ui/views/channels.discord.ts`
- Modify: `ui/src/ui/views/channels.slack.ts`
- Modify: `ui/src/ui/views/channels.signal.ts`
- Modify: `ui/src/ui/views/channels.imessage.ts`
- Modify: `ui/src/ui/views/channels.googlechat.ts`

**Step 1: Apply the same pattern to each file**

Each channel card follows the same pattern as WhatsApp: import `renderChannelCardShell` from `channels.shared.ts`, move all existing content into `detailContent`, extract errors to `errorContent`, and return `renderChannelCardShell(...)`.

The pattern for each is identical. For example, Discord:

```typescript
import { html, nothing } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { DiscordStatus } from "../types.ts";
import { renderChannelConfigSection } from "./channels.config.ts";
import { renderChannelCardShell } from "./channels.shared.ts";
import type { ChannelsProps } from "./channels.types.ts";

export function renderDiscordCard(params: {
  props: ChannelsProps;
  discord?: DiscordStatus | null;
  accountCountLabel: unknown;
}) {
  const { props, discord } = params;

  const errorContent = discord?.lastError
    ? html`<div class="callout danger" style="margin-top: 12px;">${discord.lastError}</div>`
    : nothing;

  const detailContent = html`
    ${params.accountCountLabel}
    <div class="status-list" style="margin-top: 12px;">
      <div>
        <span class="label">Configured</span><span>${discord?.configured ? "Yes" : "No"}</span>
      </div>
      <div><span class="label">Running</span><span>${discord?.running ? "Yes" : "No"}</span></div>
      <div>
        <span class="label">Last start</span
        ><span>${discord?.lastStartAt ? formatRelativeTimestamp(discord.lastStartAt) : "n/a"}</span>
      </div>
      <div>
        <span class="label">Last probe</span
        ><span>${discord?.lastProbeAt ? formatRelativeTimestamp(discord.lastProbeAt) : "n/a"}</span>
      </div>
    </div>
    ${discord?.probe
      ? html`<div class="callout" style="margin-top: 12px;">
          Probe ${discord.probe.ok ? "ok" : "failed"} · ${discord.probe.status ?? ""}
          ${discord.probe.error ?? ""}
        </div>`
      : nothing}
    ${renderChannelConfigSection({ channelId: "discord", props })}
    <div class="row" style="margin-top: 12px;">
      <button class="btn" @click=${() => props.onRefresh(true)}>Probe</button>
    </div>
  `;

  return renderChannelCardShell({
    key: "discord",
    snapshot: props.snapshot,
    channelAccounts: props.snapshot?.channelAccounts?.discord,
    detailContent,
    errorContent,
  });
}
```

Repeat this exact pattern for Telegram, Slack, Signal, iMessage, and Google Chat, preserving each channel's unique detail content (Telegram has multi-account, etc.) inside `detailContent`.

**Step 2: Verify build**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`

**Step 3: Commit**

```bash
scripts/committer "Control UI: refactor remaining channel cards to visual card shell" ui/src/ui/views/channels.telegram.ts ui/src/ui/views/channels.discord.ts ui/src/ui/views/channels.slack.ts ui/src/ui/views/channels.signal.ts ui/src/ui/views/channels.imessage.ts ui/src/ui/views/channels.googlechat.ts
```

---

### Task 5: Refactor Nostr card and generic channel card

**Files:**

- Modify: `ui/src/ui/views/channels.nostr.ts`
- Modify: `ui/src/ui/views/channels.ts` (the `renderGenericChannelCard` function)

**Step 1: Wrap Nostr card in the shell**

Same pattern as others. Nostr is more complex (profile section, multi-account), but all of that moves into `detailContent`. Keep all existing rendering for the profile form, accounts, etc.

**Step 2: Wrap generic channel card in the shell**

The `renderGenericChannelCard` function in `channels.ts` uses the same pattern. Wrap its body in `renderChannelCardShell`.

**Step 3: Collapse the channel health section by default**

In `renderChannels()` at the bottom, wrap the channel health `<section>` in a `<details>`:

```typescript
<details style="margin-top: 18px;">
  <summary class="card-title" style="cursor: pointer; padding: 12px 0;">Channel health</summary>
  <section class="card">
    ...existing health content...
  </section>
</details>
```

**Step 4: Verify build**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`

**Step 5: Commit**

```bash
scripts/committer "Control UI: refactor Nostr + generic channel cards, collapse health section" ui/src/ui/views/channels.nostr.ts ui/src/ui/views/channels.ts
```

---

### Task 6: Rewrite skills view with card grid and toggle switches

**Files:**

- Modify: `ui/src/ui/views/skills.ts`
- Modify: `ui/src/ui/views/skills-shared.ts`

**Step 1: Rewrite skills.ts**

Replace the skills rendering with card grid layout. Each skill becomes a `.skill-card` with emoji, name, description, toggle switch, and optional expand for API key / install.

```typescript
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
            placeholder="Search skills…"
          />
        </label>
        <div class="muted">${filtered.length} skills</div>
      </div>

      ${props.error
        ? html`<div class="callout danger" style="margin-top: 12px;">${props.error}</div>`
        : nothing}
      ${filtered.length === 0
        ? html`<div class="muted" style="margin-top: 16px">No skills found.</div>`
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
          `}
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
          ${canInstall
            ? html`<button
                class="btn"
                style="font-size: 12px; padding: 4px 10px;"
                ?disabled=${busy}
                @click=${() => props.onInstall(skill.skillKey, skill.name, skill.install[0].id)}
              >
                ${busy ? "Installing\u2026" : "Install"}
              </button>`
            : nothing}
        </div>
      </div>

      ${message
        ? html`<div
            class="muted"
            style="margin-top: 6px; font-size: 12px; color: ${message.kind === "error"
              ? "var(--danger)"
              : "var(--ok)"};"
          >
            ${message.message}
          </div>`
        : nothing}
      ${needsSetup && !skill.disabled
        ? html`
            <details class="skill-card-expand">
              <summary class="skill-card-setup">Requires setup</summary>
              <div style="margin-top: 8px;">
                ${missing.length > 0
                  ? html`<div class="muted" style="font-size: 12px; margin-bottom: 8px;">
                      Missing: ${missing.join(", ")}
                    </div>`
                  : nothing}
                ${skill.primaryEnv
                  ? html`
                      <div class="field">
                        <span>API key</span>
                        <input
                          type="password"
                          .value=${apiKey}
                          @input=${(e: Event) =>
                            props.onEdit(skill.skillKey, (e.target as HTMLInputElement).value)}
                        />
                      </div>
                      <button
                        class="btn primary"
                        style="margin-top: 8px; font-size: 12px; padding: 4px 10px;"
                        ?disabled=${busy}
                        @click=${() => props.onSaveKey(skill.skillKey)}
                      >
                        Save key
                      </button>
                    `
                  : nothing}
              </div>
            </details>
          `
        : nothing}
    </div>
  `;
}
```

**Step 2: Simplify skills-shared.ts**

Remove `renderSkillStatusChips` and `computeSkillReasons` exports (no longer used). Keep `computeSkillMissing` as it's still used.

```typescript
import type { SkillStatusEntry } from "../types.ts";

export function computeSkillMissing(skill: SkillStatusEntry): string[] {
  return [
    ...skill.missing.bins.map((b) => `bin:${b}`),
    ...skill.missing.env.map((e) => `env:${e}`),
    ...skill.missing.config.map((c) => `config:${c}`),
    ...skill.missing.os.map((o) => `os:${o}`),
  ];
}
```

**Step 3: Verify build**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm build`

**Step 4: Commit**

```bash
scripts/committer "Control UI: rewrite skills view as card grid with toggle switches" ui/src/ui/views/skills.ts ui/src/ui/views/skills-shared.ts
```

---

### Task 7: Visual verification and polish

**Files:**

- Possibly tweak: `ui/src/styles/components.css`, any channel card file

**Step 1: Start the dev server and visually verify**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset/ui && pnpm dev`

Open the dashboard in a browser and check:

- Channel cards show brand-colored top stripes
- SVG icons render inside colored circles
- Status pills show correct state (connected/reconnecting/error/set up)
- "Details" toggle expands to show technical details
- Skills grid is 3 columns on wide screens, responsive down
- Toggle switches work (on/off animation)
- "Requires setup" expand works for skills with API keys
- Light and dark theme both look correct

**Step 2: Fix any visual issues found**

Adjust spacing, colors, or typography as needed.

**Step 3: Run lint and type check**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm check && pnpm build`

**Step 4: Run tests**

Run: `cd /Users/ryanmcnutt/Documents/openclaw-for-smb-preset && pnpm test`

**Step 5: Commit any polish**

```bash
scripts/committer "Control UI: polish channel + skills card styling" <changed-files>
```
