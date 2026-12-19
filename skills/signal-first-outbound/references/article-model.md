# Article Model

Source model: signal-based outbound from Claude Code.

## Core Thesis

Outbound starts from movement, not a rented list or sender setup. The agent should find who moved, decide why now, skip weak accounts, then draft short outreach only for accounts with a real trigger.

## Operating Loop

1. Put the source/sender tool inside the operating agent.
2. Point the agent at an account list or ICP.
3. Search public web and first-party intent sources.
4. Cluster hits by account.
5. Score account, quote the trigger, choose play.
6. Write no outreach until why-now is clear.
7. Build a short sequence from the trigger.
8. Keep output in dry-run until approved.
9. Feed replies, meetings, silence, bounces, and skips back into the weights.

## Account Object

```json
{
  "account": "northwind.io",
  "person_or_role": "RevOps lead",
  "trigger_bucket": "job",
  "quoted_trigger": "reposted a RevOps role",
  "why_now": "RevOps hiring suggests current workflow or budget pressure.",
  "score": 82,
  "play": "first_touch",
  "rationale": "Relevant role movement with clear owner and current timing.",
  "source": "https://example.invalid/source"
}
```

Allowed `play` values:

- `first_touch`
- `follow_up`
- `nurture`
- `skip`

## Quality Bar

Good output has:

- A quoted source-backed trigger.
- A plain-English why-now.
- A clear skip reason for weak accounts.
- No invented personalization.
- Approval gating before external action.
