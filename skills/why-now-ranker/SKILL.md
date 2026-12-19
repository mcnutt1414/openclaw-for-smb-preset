---
name: why-now-ranker
description: Rank outbound accounts by trigger quality, why-now clarity, ICP fit, owner clarity, evidence strength, and play selection. Use after source research returns account movement from jobs, company changes, funding, social engagement, first-party intent, Sales Navigator, LinkedIn, X, CRM, or spreadsheet inputs.
---

# Why-Now Ranker

Use this skill to turn noisy account movement into a short ordered list.

Read `references/rubric.md` before scoring a real batch.

## Scoring

Score 0-100:

- 30 trigger freshness and specificity.
- 25 ICP fit and owner clarity.
- 20 pain relevance to the offer.
- 15 evidence quality and source reliability.
- 10 prior relationship or first-party intent.

## Play Selection

- `first_touch`: score >= 75, clear owner, fresh trigger, no prior-thread conflict.
- `follow_up`: existing relationship or prior touch plus a new trigger.
- `nurture`: relevant account but timing, owner, or evidence is incomplete.
- `skip`: no quoted trigger, stale movement, weak ICP fit, vague AI interest, or unverifiable source.

## Required Output

Return JSONL or a markdown table with:

- `account`
- `score`
- `play`
- `trigger_bucket`
- `quoted_trigger`
- `why_now`
- `rationale`
- `source`
- `do_not_send_reason`

When the caller asks for a send queue, return only accounts where `play` is not `skip`; preserve skipped accounts in an audit section.

## Hard Rules

- No quote, no contact.
- No source, no contact.
- No clear owner or role, do not personalize to a named buyer.
- If the account never showed a signal, write nothing.
