# Dashboard Tab Reorganization: Developer vs End-User

## Goal

Reorganize the dashboard tabs so non-technical SMB operators see a clean, focused interface while developer/power-user tabs are available behind a toggle.

## Current Structure

```
Chat:     Chat
Control:  Overview, Channels, Instances, Sessions, Usage, Cron
Agent:    Agents, Skills, Nodes
Settings: Config, Debug, Logs
```

## New Structure

### Always visible (end-user)

| Group   | Tabs                                    |
| ------- | --------------------------------------- |
| Chat    | Chat                                    |
| Control | Channels, Sessions, Usage, Skills, Cron |

### Developer mode (toggled)

| Group     | Tabs                                                    |
| --------- | ------------------------------------------------------- |
| Developer | Overview, Instances, Agents, Nodes, Config, Debug, Logs |

## Developer Toggle

- Small switch in the sidebar (bottom of nav or header area)
- Labeled "Developer" with a code/wrench icon
- State persisted in `localStorage` (key: `openclaw:developerMode`)
- Default: **off**
- When off: only Chat + Control groups in nav
- When on: Developer group appears below Control

## Routing

- Developer tab routes (`/overview`, `/instances`, `/agents`, `/nodes`, `/config`, `/debug`, `/logs`) remain functional even when toggle is off
- Direct URL access still works (bookmarks, shared links)
- Tabs are hidden from nav only, not disabled

## Files Changed

1. `ui/src/ui/navigation.ts` — split `TAB_GROUPS` into `USER_TAB_GROUPS` and `DEV_TAB_GROUPS`
2. `ui/src/ui/app.ts` — add `developerMode` to `AppViewState`, hydrate from localStorage
3. `ui/src/ui/app-render.helpers.ts` — conditionally render dev tab group based on state
4. Sidebar rendering — add toggle switch UI element

## What Stays the Same

- All tab views, controllers, rendering logic unchanged
- No tabs removed
- URL paths unchanged
- Tab type union unchanged (all tabs still valid routes)
