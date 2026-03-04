# Dashboard Tab Reorganization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reorganize dashboard tabs into end-user (always visible) and developer (toggled) groups so SMB operators see a clean, focused interface.

**Architecture:** Split `TAB_GROUPS` in `navigation.ts` into `USER_TAB_GROUPS` and `DEV_TAB_GROUPS`. Add a `developerMode` boolean to `UiSettings` (persisted in localStorage). The sidebar nav in `app-render.ts` conditionally renders dev tabs based on this flag. A toggle switch in the nav footer lets users flip developer mode.

**Tech Stack:** Lit, TypeScript, Vitest

---

### Task 1: Update navigation.ts tab group definitions

**Files:**

- Modify: `ui/src/ui/navigation.ts:4-12`

**Step 1: Write the failing test**

Add test to `ui/src/ui/navigation.test.ts`:

```typescript
describe("USER_TAB_GROUPS and DEV_TAB_GROUPS", () => {
  it("USER_TAB_GROUPS contains end-user tabs", () => {
    const userTabs = USER_TAB_GROUPS.flatMap((g) => g.tabs);
    expect(userTabs).toEqual(["chat", "channels", "sessions", "usage", "skills", "cron"]);
  });

  it("DEV_TAB_GROUPS contains developer tabs", () => {
    const devTabs = DEV_TAB_GROUPS.flatMap((g) => g.tabs);
    expect(devTabs).toEqual([
      "overview",
      "instances",
      "agents",
      "nodes",
      "config",
      "debug",
      "logs",
    ]);
  });

  it("TAB_GROUPS includes all tabs from both sets", () => {
    const allTabs = TAB_GROUPS.flatMap((g) => g.tabs);
    const userTabs = USER_TAB_GROUPS.flatMap((g) => g.tabs);
    const devTabs = DEV_TAB_GROUPS.flatMap((g) => g.tabs);
    expect(new Set(allTabs)).toEqual(new Set([...userTabs, ...devTabs]));
  });
});
```

**Step 2: Run test to verify it fails**

Run: `pnpm test ui/src/ui/navigation.test.ts`
Expected: FAIL — `USER_TAB_GROUPS` and `DEV_TAB_GROUPS` not exported

**Step 3: Implement the tab group split**

In `ui/src/ui/navigation.ts`, replace the `TAB_GROUPS` definition:

```typescript
export const USER_TAB_GROUPS = [
  { label: "chat", tabs: ["chat"] },
  {
    label: "control",
    tabs: ["channels", "sessions", "usage", "skills", "cron"],
  },
] as const;

export const DEV_TAB_GROUPS = [
  {
    label: "developer",
    tabs: ["overview", "instances", "agents", "nodes", "config", "debug", "logs"],
  },
] as const;

export const TAB_GROUPS = [...USER_TAB_GROUPS, ...DEV_TAB_GROUPS];
```

Note: `TAB_GROUPS` must remain exported for backward compatibility — it's used in tests and in `app-render.ts`.

**Step 4: Update the existing test**

The existing test at line 175-189 checks for group labels `"Chat"`, `"Control"`, `"Agent"`, `"Settings"` but the actual labels are lowercase. Update the `TAB_GROUPS` test to reflect the new structure:

```typescript
describe("TAB_GROUPS", () => {
  it("contains all expected groups", () => {
    const labels = TAB_GROUPS.map((g) => g.label);
    expect(labels).toContain("chat");
    expect(labels).toContain("control");
    expect(labels).toContain("developer");
  });

  it("all tabs are unique", () => {
    const allTabs = TAB_GROUPS.flatMap((g) => g.tabs);
    const uniqueTabs = new Set(allTabs);
    expect(uniqueTabs.size).toBe(allTabs.length);
  });
});
```

**Step 5: Run tests to verify they pass**

Run: `pnpm test ui/src/ui/navigation.test.ts`
Expected: PASS

**Step 6: Commit**

```bash
scripts/committer "Control UI: split TAB_GROUPS into user and developer sets" ui/src/ui/navigation.ts ui/src/ui/navigation.test.ts
```

---

### Task 2: Add developerMode to UiSettings and storage

**Files:**

- Modify: `ui/src/ui/storage.ts:6-17` (UiSettings type)
- Modify: `ui/src/ui/storage.ts:26-37` (defaults)
- Modify: `ui/src/ui/storage.ts:39-86` (loadSettings parsing)

**Step 1: Add `developerMode` to `UiSettings` type**

In `ui/src/ui/storage.ts`, add to the `UiSettings` type:

```typescript
developerMode: boolean; // Show developer tabs in nav
```

**Step 2: Set default to `false`**

In the `defaults` object inside `loadSettings()`:

```typescript
developerMode: false,
```

**Step 3: Add parsing in `loadSettings()`**

Add after the `navGroupsCollapsed` parsing:

```typescript
developerMode:
  typeof parsed.developerMode === "boolean" ? parsed.developerMode : defaults.developerMode,
```

**Step 4: Run type-check to verify**

Run: `pnpm build`
Expected: may show errors in `app.ts` if it doesn't initialize the new field — that's expected, we'll fix in the next task.

**Step 5: Commit**

```bash
scripts/committer "Control UI: add developerMode to UiSettings" ui/src/ui/storage.ts
```

---

### Task 3: Add i18n key for the developer nav group

**Files:**

- Modify: `ui/src/i18n/locales/en.ts:17-24` (nav section)

**Step 1: Add the `developer` nav label**

In the `nav` section of `ui/src/i18n/locales/en.ts`, add:

```typescript
developer: "Developer",
```

**Step 2: Commit**

```bash
scripts/committer "Control UI: add developer nav label to i18n" ui/src/i18n/locales/en.ts
```

---

### Task 4: Conditionally render tab groups in sidebar

**Files:**

- Modify: `ui/src/ui/app-render.ts:67` (import)
- Modify: `ui/src/ui/app-render.ts:262-287` (sidebar rendering)

**Step 1: Update the import**

In `ui/src/ui/app-render.ts` line 67, change:

```typescript
import { normalizeBasePath, TAB_GROUPS, subtitleForTab, titleForTab } from "./navigation.ts";
```

to:

```typescript
import {
  normalizeBasePath,
  USER_TAB_GROUPS,
  DEV_TAB_GROUPS,
  subtitleForTab,
  titleForTab,
} from "./navigation.ts";
```

**Step 2: Replace TAB_GROUPS.map with conditional rendering**

Replace the `TAB_GROUPS.map(...)` block at line 262 with:

```typescript
${USER_TAB_GROUPS.map((group) => {
  const isGroupCollapsed = state.settings.navGroupsCollapsed[group.label] ?? false;
  const hasActiveTab = group.tabs.some((tab) => tab === state.tab);
  return html`
    <div class="nav-group ${isGroupCollapsed && !hasActiveTab ? "nav-group--collapsed" : ""}">
      <button
        class="nav-label"
        @click=${() => {
          const next = { ...state.settings.navGroupsCollapsed };
          next[group.label] = !isGroupCollapsed;
          state.applySettings({
            ...state.settings,
            navGroupsCollapsed: next,
          });
        }}
        aria-expanded=${!isGroupCollapsed}
      >
        <span class="nav-label__text">${t(`nav.${group.label}`)}</span>
        <span class="nav-label__chevron">${isGroupCollapsed ? "+" : "−"}</span>
      </button>
      <div class="nav-group__items">
        ${group.tabs.map((tab) => renderTab(state, tab))}
      </div>
    </div>
  `;
})}
${state.settings.developerMode
  ? DEV_TAB_GROUPS.map((group) => {
      const isGroupCollapsed = state.settings.navGroupsCollapsed[group.label] ?? false;
      const hasActiveTab = group.tabs.some((tab) => tab === state.tab);
      return html`
        <div class="nav-group ${isGroupCollapsed && !hasActiveTab ? "nav-group--collapsed" : ""}">
          <button
            class="nav-label"
            @click=${() => {
              const next = { ...state.settings.navGroupsCollapsed };
              next[group.label] = !isGroupCollapsed;
              state.applySettings({
                ...state.settings,
                navGroupsCollapsed: next,
              });
            }}
            aria-expanded=${!isGroupCollapsed}
          >
            <span class="nav-label__text">${t(`nav.${group.label}`)}</span>
            <span class="nav-label__chevron">${isGroupCollapsed ? "+" : "−"}</span>
          </button>
          <div class="nav-group__items">
            ${group.tabs.map((tab) => renderTab(state, tab))}
          </div>
        </div>
      `;
    })
  : nothing}
```

**Step 3: Add developer mode toggle before the Resources links section**

Before the `nav-group--links` div (around line 288), add:

```typescript
<div class="nav-group nav-group--dev-toggle">
  <label class="nav-dev-toggle">
    <span class="nav-dev-toggle__label">${t("nav.developer")}</span>
    <input
      type="checkbox"
      .checked=${state.settings.developerMode}
      @change=${(e: Event) => {
        const checked = (e.target as HTMLInputElement).checked;
        state.applySettings({
          ...state.settings,
          developerMode: checked,
        });
      }}
    />
    <span class="nav-dev-toggle__switch"></span>
  </label>
</div>
```

**Step 4: Run type-check**

Run: `pnpm build`
Expected: PASS (or errors from other locale files missing the key — fix those in Task 5 if needed)

**Step 5: Commit**

```bash
scripts/committer "Control UI: conditionally render dev tabs with toggle" ui/src/ui/app-render.ts
```

---

### Task 5: Add CSS for the developer toggle switch

**Files:**

- Find and modify the main CSS file for the control UI nav styles

**Step 1: Locate the nav styles**

Search for `.nav-item` or `.nav-group` CSS definitions in the UI styles.

**Step 2: Add toggle styles**

```css
.nav-dev-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 0.75rem;
  color: var(--text-muted);
  user-select: none;
}

.nav-dev-toggle input {
  display: none;
}

.nav-dev-toggle__switch {
  position: relative;
  width: 32px;
  height: 18px;
  background: var(--border);
  border-radius: 9px;
  transition: background 0.2s;
}

.nav-dev-toggle__switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  background: var(--bg);
  border-radius: 50%;
  transition: transform 0.2s;
}

.nav-dev-toggle input:checked + .nav-dev-toggle__switch {
  background: var(--accent);
}

.nav-dev-toggle input:checked + .nav-dev-toggle__switch::after {
  transform: translateX(14px);
}
```

**Step 3: Commit**

```bash
scripts/committer "Control UI: add developer toggle switch styles" <css-file-path>
```

---

### Task 6: Update other i18n locale files

**Files:**

- Modify: `ui/src/i18n/locales/de.ts`
- Modify: `ui/src/i18n/locales/pt-BR.ts`
- Modify: `ui/src/i18n/locales/zh-CN.ts`
- Modify: `ui/src/i18n/locales/zh-TW.ts`

**Step 1: Add `developer` key to each locale's `nav` section**

For each locale file, add:

- de: `developer: "Entwickler",`
- pt-BR: `developer: "Desenvolvedor",`
- zh-CN: `developer: "开发者",`
- zh-TW: `developer: "開發者",`

**Step 2: Commit**

```bash
scripts/committer "Control UI: add developer nav label to all locales" ui/src/i18n/locales/de.ts ui/src/i18n/locales/pt-BR.ts ui/src/i18n/locales/zh-CN.ts ui/src/i18n/locales/zh-TW.ts
```

---

### Task 7: Run full test suite and fix issues

**Step 1: Run type-check**

Run: `pnpm build`
Expected: PASS

**Step 2: Run lint/format**

Run: `pnpm check`
Fix any issues.

**Step 3: Run tests**

Run: `pnpm test`
Expected: PASS

**Step 4: Fix any failures**

Address failures related to the navigation restructure (e.g., browser tests, snapshot tests).

**Step 5: Commit any fixes**

```bash
scripts/committer "Control UI: fix lint and test issues from tab reorganization" <files>
```

---

### Notes

- **Pre-existing test bug:** `navigation.test.ts` line 178-181 checks for capitalized labels (`"Chat"`, `"Control"`) but actual labels are lowercase. Task 1 fixes this as part of the test update.
- **Routing unchanged:** All tab routes remain functional regardless of developer mode — direct URL access always works, tabs are only hidden from the nav sidebar.
- **CSS file location:** Task 5 requires finding the actual CSS file — search for `.nav-group` or `.nav-item` styles. The exact path needs to be discovered during implementation.
