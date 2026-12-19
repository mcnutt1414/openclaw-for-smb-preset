---
name: signal-first-outbound
description: Build outbound from account movement before message drafting. Use when the user asks to create, score, or run a cold outbound campaign from account lists, Sales Navigator queues, first-party intent, CRM exports, job changes, funding events, social signals, or public web research. Produces a dry-run ranked campaign plan and never sends or enrolls contacts without explicit approval.
---

# Signal-First Outbound

Run this skill when outbound should start with "who moved and why now" instead of "what template should we send?"

Read `references/article-model.md` before using this skill for the first time in a workspace.

## Inputs

Accept any of:

- Account list or ICP description.
- Existing lead queue, CRM export, or spreadsheet.
- Sales Navigator, LinkedIn, X, job board, funding, news, or first-party intent evidence.
- Current offer, proof points, and excluded segments.
- Prior touches or do-not-contact constraints.

## Workflow

1. Define the offer, ICP, exclusions, and source window.
2. Collect evidence for account movement.
3. Cluster every signal by account.
4. Score each account with `why-now-ranker`.
5. Keep only accounts with a quoted trigger and clear play.
6. Draft a short sequence only for non-skip accounts.
7. Keep the whole run in dry-run unless the user approves exact recipients and exact copy.
8. Record outcomes later with `outbound-outcome-learner`.

## Trigger Buckets

- `job`: role opened, role reposted, new decision-maker, budget-owner change.
- `company`: launch, expansion, pricing change, stack change, competitor movement.
- `funding`: raise, acquisition, budget event, board or investor mandate.
- `social`: buyer/company engages a competitor, asks for recommendations, or posts about the exact problem.
- `first_party_intent`: pricing, demo, competitor, solution, or problem-page visit on owned properties.

## Drafting Rules

- Quote the trigger or do not contact the account.
- If the opener could have been sent last month, skip or research more.
- Keep the sequence short because real timing carries the weight.
- Do not invent motivation, budget, tool usage, headcount, pain, or buyer identity.
- Do not send, enroll, like, comment, DM, email, follow, or mutate CRM state from this skill.

Default sequence:

- Touch 1 day 0: open on the real trigger and connect it to a relevant business problem.
- Touch 2 day 3: add one fresh angle, proof point, or consequence.
- Touch 3 day 6: close in one line and leave the door open.

## Output

Return a table or JSONL with:

- `account`
- `person_or_role`
- `trigger_bucket`
- `quoted_trigger`
- `why_now`
- `score`
- `play`
- `source`
- `sequence_draft`
- `approval_needed`
- `skip_reason`

Most accounts should be skipped. A run that leaves most of the market alone can be the correct result.
