# OpenClaw repository guidance

OpenClaw is a self-hosted personal AI assistant with a gateway, messaging channels, CLI, and companion apps. This checkout is the `mcnutt1414/openclaw-for-smb-preset` fork; confirm the target remote when working with upstream issues or releases.

## Layout

- `src/`: TypeScript ESM core; CLI in `src/cli` and `src/commands`, gateway in `src/gateway`, shared channel/routing logic in `src/channels` and `src/routing`.
- `extensions/*`: channel/plugin workspace packages; public SDK in `src/plugin-sdk`.
- `ui/`: web control UI; `apps/`: macOS, iOS, and Android clients.
- Tests are colocated as `*.test.ts`; `*.e2e.test.ts` and live tests have separate Vitest configurations.
- `docs/`: Mintlify docs; `dist/`: build output. Read `SECURITY.md` for trust boundaries and `docs/testing.md` for specialized test setup.

## Commands

Use Node >=22.12.0 and the pnpm version pinned in `package.json`.

- Install: `pnpm install`.
- CLI from source: `pnpm openclaw <args>`; web UI dev server: `pnpm ui:dev`.
- Build core: `pnpm build`; build web UI: `pnpm ui:build`.
- Typecheck: `pnpm exec tsgo`; lint, format check, and boundary checks: `pnpm check`.
- Format check: `pnpm format:check`. Both `pnpm format` and `pnpm format:fix` write files.
- Full default tests: `pnpm test`; unit subset: `pnpm test:fast -- <test-path>` (excludes gateway and extensions).
- Gateway subset: `pnpm exec vitest run --config vitest.gateway.config.ts <test-path>`.
- Web UI tests: `pnpm test:ui`; docs checks: `pnpm check:docs`.

For memory pressure, use `OPENCLAW_TEST_PROFILE=low OPENCLAW_TEST_SERIAL_GATEWAY=1 pnpm test`. Live/provider and Docker suites require separate setup; select them from `docs/testing.md`.

## Implementation constraints

- Keep shared channel code channel-agnostic. Routing, allowlists, pairing, command gating, and onboarding changes must account for built-in and extension channels; `pnpm check` enforces several of these boundaries.
- Keep plugin-only dependencies in the extension manifest. Runtime dependencies belong in `dependencies`; avoid `workspace:*` there because standalone plugin installation uses npm. Keep the `openclaw` SDK relationship in dev/peer dependencies.
- Preserve the pinned Carbon dependency. Dependency patches/overrides need explicit task scope; patched packages require exact versions.
- Use explicit typed composition/inheritance instead of prototype mutation. Do not suppress typing with `@ts-nocheck` or disable `no-explicit-any`.
- Reuse `src/cli/progress.ts`, `src/terminal/table.ts`, and `src/terminal/palette.ts` for terminal output.
- Adding a connection provider requires matching configuration/status support across the relevant apps, web UI, onboarding, and docs.
- Tool input schemas must remain compatible with provider validators: use object schemas, enum helpers, and optional fields instead of union/composition schemas or nullable unions.
- Generate `src/canvas-host/a2ui/.bundle.hash` through `pnpm canvas:a2ui:bundle`; do not hand-edit it.

## Docs and delivery

Use root-relative extensionless links inside Mintlify docs and absolute docs URLs in README. `docs/zh-CN/**` is generated; translation changes follow `docs/.i18n/README.md`. Use placeholders for credentials, phone numbers, hostnames, and personal paths.

For commits, use `scripts/committer "<message>" <files...>`; PR structure is in `.github/pull_request_template.md`. Changelog entries describe user-visible changes. For release work, consult `docs/reference/RELEASING.md` and, for macOS, `docs/platforms/mac/release.md`. Version changes and publishing require explicit release scope.
