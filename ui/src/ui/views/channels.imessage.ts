import { html, nothing } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { IMessageStatus } from "../types.ts";
import { renderChannelConfigSection } from "./channels.config.ts";
import { renderChannelCardShell } from "./channels.shared.ts";
import type { ChannelsProps } from "./channels.types.ts";

export function renderIMessageCard(params: {
  props: ChannelsProps;
  imessage?: IMessageStatus | null;
  accountCountLabel: unknown;
}) {
  const { props, imessage } = params;

  const errorContent = imessage?.lastError
    ? html`<div class="callout danger" style="margin-top: 12px;">${imessage.lastError}</div>`
    : nothing;

  const detailContent = html`
    ${params.accountCountLabel}
    <div class="status-list" style="margin-top: 12px;">
      <div><span class="label">Configured</span><span>${imessage?.configured ? "Yes" : "No"}</span></div>
      <div><span class="label">Running</span><span>${imessage?.running ? "Yes" : "No"}</span></div>
      <div><span class="label">Last start</span><span>${imessage?.lastStartAt ? formatRelativeTimestamp(imessage.lastStartAt) : "n/a"}</span></div>
      <div><span class="label">Last probe</span><span>${imessage?.lastProbeAt ? formatRelativeTimestamp(imessage.lastProbeAt) : "n/a"}</span></div>
    </div>
    ${
      imessage?.probe
        ? html`<div class="callout" style="margin-top: 12px;">Probe ${imessage.probe.ok ? "ok" : "failed"} · ${imessage.probe.error ?? ""}</div>`
        : nothing
    }
    ${renderChannelConfigSection({ channelId: "imessage", props })}
    <div class="row" style="margin-top: 12px;">
      <button class="btn" @click=${() => props.onRefresh(true)}>Probe</button>
    </div>
  `;

  return renderChannelCardShell({
    key: "imessage",
    snapshot: props.snapshot,
    channelAccounts: props.snapshot?.channelAccounts?.imessage,
    detailContent,
    errorContent,
  });
}
