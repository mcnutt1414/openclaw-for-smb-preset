---
name: outbound-outcome-learner
description: Learn from outbound campaign outcomes by reweighting trigger buckets, opener patterns, skip rules, and follow-up plays using replies, meetings booked, no replies, bounces, unsubscribes, reviewer decisions, and CRM outcomes. Use after a signal-first outbound batch, dry-run review, Sales Navigator queue pass, or cold outreach experiment.
---

# Outbound Outcome Learner

Use this skill after a batch has outcomes. The goal is to make replies, silence, bounces, and skips improve the next run.

## Inputs

- Ranked account table from `why-now-ranker`.
- Dry-run or sent sequence copy.
- Outcomes: replied, booked meeting, no reply, bounced, unsubscribed, manually rejected, skipped.
- Reviewer comments or approval decisions.
- Source URLs or visible IDs.

## Workflow

1. Join each outcome back to account, trigger bucket, score, play, opener, and source.
2. Separate signal-quality failures from copy failures.
3. Increase weight for trigger buckets that produce replies or meetings.
4. Decrease weight for buckets that produce silence, bounces, weak reviewer decisions, or bad-fit replies.
5. Cut opener patterns that could have been sent without the trigger.
6. Add skip rules for repeated false positives.
7. Propose updates to `why-now-ranker` and `signal-first-outbound`.
8. Send customer-visible copy changes through explicit approval before use.

## Weight Update Format

```json
{
  "bucket": "job",
  "old_weight": 0.35,
  "new_weight": 0.42,
  "reason": "Reposted RevOps roles produced two replies and one booked meeting.",
  "evidence": ["run-2026-06-12-row-4", "run-2026-06-12-row-9"]
}
```

## Output

- Outcome summary.
- Winning buckets.
- Losing buckets.
- Opener changes.
- New skip rules.
- Proposed skill edits.
- Next test.

## Guardrails

- Do not declare a bucket good from send volume alone.
- Do not overfit one reply unless the reviewer confirms it was a good-fit reply.
- Do not weaken approval gates because a previous sequence performed well.
