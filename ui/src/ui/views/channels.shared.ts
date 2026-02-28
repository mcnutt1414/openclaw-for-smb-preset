import { html, nothing, type TemplateResult } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { ChannelAccountSnapshot, ChannelsStatusSnapshot } from "../types.ts";
import type { ChannelKey, ChannelsProps } from "./channels.types.ts";

export function channelEnabled(key: ChannelKey, props: ChannelsProps) {
  const snapshot = props.snapshot;
  const channels = snapshot?.channels as Record<string, unknown> | null;
  if (!snapshot || !channels) {
    return false;
  }
  const channelStatus = channels[key] as Record<string, unknown> | undefined;
  const configured = typeof channelStatus?.configured === "boolean" && channelStatus.configured;
  const running = typeof channelStatus?.running === "boolean" && channelStatus.running;
  const connected = typeof channelStatus?.connected === "boolean" && channelStatus.connected;
  const accounts = snapshot.channelAccounts?.[key] ?? [];
  const accountActive = accounts.some(
    (account) => account.configured || account.running || account.connected,
  );
  return configured || running || connected || accountActive;
}

export function getChannelAccountCount(
  key: ChannelKey,
  channelAccounts?: Record<string, ChannelAccountSnapshot[]> | null,
): number {
  return channelAccounts?.[key]?.length ?? 0;
}

export function renderChannelAccountCount(
  key: ChannelKey,
  channelAccounts?: Record<string, ChannelAccountSnapshot[]> | null,
) {
  const count = getChannelAccountCount(key, channelAccounts);
  if (count < 2) {
    return nothing;
  }
  return html`<div class="account-count">Accounts (${count})</div>`;
}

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
  if (!channelStatus) {
    return "inactive";
  }
  const configured = channelStatus.configured === true;
  const running = channelStatus.running === true;
  const connected = channelStatus.connected === true;
  const linked = channelStatus.linked === true;
  const hasError =
    typeof channelStatus.lastError === "string" && channelStatus.lastError.length > 0;

  if (hasError) {
    return "error";
  }
  if ((connected || linked) && running) {
    return "connected";
  }
  if (configured && running) {
    return "connected";
  }
  if (configured && !running) {
    return "reconnecting";
  }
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
    return html`
      <span class="btn-setup">Set up</span>
    `;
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
      if (typeof val === "number" && val > 0) {
        candidates.push(val);
      }
    }
  }
  if (channelAccounts) {
    for (const account of channelAccounts) {
      if (account.lastInboundAt) {
        candidates.push(account.lastInboundAt);
      }
    }
  }
  return candidates.length > 0 ? Math.max(...candidates) : null;
}

/** Render the "Active 2m ago" activity line. */
export function renderLastActivity(ts: number | null) {
  if (!ts) {
    return nothing;
  }
  return html`<span class="channel-card-activity">Active ${formatRelativeTimestamp(ts)}</span>`;
}

/** Inline SVG icons for each channel. Simple silhouettes. */
export function renderChannelIcon(key: ChannelKey) {
  const color = channelBrandColor(key);
  const icons: Record<string, TemplateResult> = {
    whatsapp: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
        />
        <path
          d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.96 7.96 0 01-4.106-1.138l-.294-.176-2.862.85.85-2.862-.176-.294A7.96 7.96 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"
        />
      </svg>
    `,
    telegram: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
        />
      </svg>
    `,
    discord: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.947 2.418-2.157 2.418z"
        />
      </svg>
    `,
    slack: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.27 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.163 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.163 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.163 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.27a2.527 2.527 0 0 1-2.52-2.523 2.527 2.527 0 0 1 2.52-2.52h6.315A2.528 2.528 0 0 1 24 15.163a2.528 2.528 0 0 1-2.522 2.523h-6.315z"
        />
      </svg>
    `,
    signal: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm0-4h-2V7h2v6zm4 4h-2v-2h2v2zm0-4h-2V7h2v6z"
        />
      </svg>
    `,
    imessage: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M12 2C6.477 2 2 5.813 2 10.5c0 2.61 1.432 4.943 3.665 6.49-.2.78-.607 2.104-1.16 3.01 1.708-.544 3.066-1.344 3.882-1.886A11.47 11.47 0 0012 19c5.523 0 10-3.813 10-8.5S17.523 2 12 2z"
        />
      </svg>
    `,
    nostr: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        />
      </svg>
    `,
    googlechat: html`
      <svg viewBox="0 0 24 24">
        <path
          d="M12 2C6.48 2 2 6.48 2 12c0 1.73.46 3.35 1.24 4.77L2 22l5.23-1.24C8.65 21.54 10.27 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm-2 13H8v-2h2v2zm0-3H8V8h2v4zm4 3h-2v-2h2v2zm0-3h-2V8h2v4z"
        />
      </svg>
    `,
  };
  const icon =
    icons[key] ??
    html`
      <svg viewBox="0 0 24 24">
        <path
          d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"
        />
      </svg>
    `;
  return html`
    <div class="channel-card-icon" style="background: ${color}">
      ${icon}
    </div>
  `;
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
          ${renderStatusPill(status)}
          ${renderLastActivity(lastActivity)}
        </div>

        ${errorContent ?? nothing}

        <details class="channel-card-details">
          <summary>Details</summary>
          <div class="channel-card-details-content">
            ${detailContent}
          </div>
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
    if (meta?.label) {
      return meta.label;
    }
  }
  const labels = snapshot?.channelLabels;
  if (labels?.[key]) {
    return labels[key];
  }
  return key.charAt(0).toUpperCase() + key.slice(1);
}
