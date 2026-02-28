import { html, nothing } from "lit";
import { formatRelativeTimestamp } from "../format.ts";
import type { SlackStatus } from "../types.ts";
import { renderChannelConfigSection } from "./channels.config.ts";
import { renderChannelCardShell } from "./channels.shared.ts";
import type { ChannelsProps } from "./channels.types.ts";

export function renderSlackCard(params: {
  props: ChannelsProps;
  slack?: SlackStatus | null;
  accountCountLabel: unknown;
}) {
  const { props, slack } = params;

  const errorContent = slack?.lastError
    ? html`<div class="callout danger" style="margin-top: 12px;">${slack.lastError}</div>`
    : nothing;

  const detailContent = html`
    ${params.accountCountLabel}
    <div class="status-list" style="margin-top: 12px;">
      <div><span class="label">Configured</span><span>${slack?.configured ? "Yes" : "No"}</span></div>
      <div><span class="label">Running</span><span>${slack?.running ? "Yes" : "No"}</span></div>
      <div><span class="label">Last start</span><span>${slack?.lastStartAt ? formatRelativeTimestamp(slack.lastStartAt) : "n/a"}</span></div>
      <div><span class="label">Last probe</span><span>${slack?.lastProbeAt ? formatRelativeTimestamp(slack.lastProbeAt) : "n/a"}</span></div>
    </div>
    ${
      slack?.probe
        ? html`<div class="callout" style="margin-top: 12px;">Probe ${slack.probe.ok ? "ok" : "failed"} · ${slack.probe.status ?? ""} ${slack.probe.error ?? ""}</div>`
        : nothing
    }
    ${renderChannelConfigSection({ channelId: "slack", props })}
    <div class="row" style="margin-top: 12px;">
      <button class="btn" @click=${() => props.onRefresh(true)}>Probe</button>
    </div>
  `;

  return renderChannelCardShell({
    key: "slack",
    snapshot: props.snapshot,
    channelAccounts: props.snapshot?.channelAccounts?.slack,
    detailContent,
    errorContent,
  });
}
