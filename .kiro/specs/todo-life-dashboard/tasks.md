# Implementation Plan: To-Do List Life Dashboard

## Overview

Implement a zero-dependency, client-side personal productivity dashboard as three files (`index.html`, `css/style.css`, `js/script.js`). Tasks are ordered so each step builds directly on the previous one — scaffolding first, then CSS tokens, then each JS component, then error handling, and finally integration polish. A test suite using `fast-check` is wired up alongside each component so regressions are caught early.

## Tasks

- [x] 1. Project scaffolding — create file structure and HTML skeleton
  - Create `index.html` with the complete semantic skeleton: `<head>` with UTF-8 charset, viewport meta, title, the inline theme-bootstrap `<script>` block (synchronous, before CSS), and `<link rel="stylesheet" href="css/style.css">`.
  - Add the `<body>` with a `<div class="dashboard-grid">` containing placeholders for all four cards: `#clock-card`, `#timer-card`, `#task-card`, `#links-card`.
  - Add the global `#storage-error-banner` element (hidden by default with `class="hidden"`).
  - Add `<script src="js/script.js" defer></script>` at the end of `<body>`.
  - Create `css/style.css` as an empty file with a comment header.
  - Create `js/script.js` as an empty file with a comment header and a stub `DOMContentLoaded` listener.
  - _Requirements: 9.5, 9.6, 10.2_

- [x] 2. CSS foundation — custom properties, layout, card styles, and responsive grid
  - [x] 2.1 Define CSS custom properties and base reset
    - Declare all light-theme tokens on `:root`: `--bg-gradient`, `--card-bg`, `--card-shadow`, `--text-primary`, `--text-secondary`, `--accent`, `--input-bg`, `--border-radius`, `--gap`.
    - Declare dark-theme overrides on `[data-theme="dark"]`.
    - Apply a basic `*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }` reset.
    - Set `body` background to `var(--bg-gradient)`, base font size ≥ 14px, and `min-height: 100vh`.
    - _Requirements: 7.2, 9.1, 9.7_

  - [x] 2.2 Implement `.dashboard-grid` and responsive `.middle-row`
    - Style `.dashboard-grid` with `display: grid`, `grid-template-areas: "greeting" "middle" "links"`, and `gap: var(--gap); padding: var(--gap)`.
    - Style `.middle-row` with `display: grid; grid-template-columns: 1fr 1fr; gap: var(--gap)`.
    - Add `@media (max-width: 767px) { .middle-row { grid-template-columns: 1fr; } }`.
    - _Requirements: 9.3, 9.8_

  - [x] 2.3 Style cards, typography, inputs, and buttons
    - Apply card styles (background `var(--card-bg)`, `border-radius: var(--border-radius)`, `box-shadow: var(--card-shadow)`, `padding: var(--gap)`) to all card elements via a `.card` class.
    - Set heading (`h2`, `h3`) font sizes ≥ 18px using `var(--text-primary)`.
    - Style `input[type="text"]` with `background: var(--input-bg)`, `color: var(--text-primary)`, border, and border-radius.
    - Style `button` with `background: var(--accent)`, white text, border-radius, cursor.
    - Add `.hidden { display: none !important; }` and `.warning { color: red; font-size: 0.875rem; }` utility classes.
    - Add styles for `.completed` tasks (strikethrough), `.link-item`, and the `#storage-error-banner` (dismissible banner fixed at top).
    - _Requirements: 4.5, 7.2, 9.1, 9.7_

- [x] 3. Theme component — inline bootstrap, toggle button, and Storage persistence
  - [x] 3.1 Write the inline theme-bootstrap script in `<head>`
    - Insert a synchronous `<script>` block (before `<link>` to CSS) that reads `localStorage.getItem('theme')`, falls back to `'light'`, and calls `document.documentElement.setAttribute('data-theme', t)` — all wrapped in `try/catch`.
    - _Requirements: 7.4, 7.5_

  - [x] 3.2 Implement `Storage` helper and `showStorageError` in `js/script.js`
    - Define the `Storage` object with `get(key, fallback)` and `set(key, value)` methods, each fully wrapped in `try/catch`.
    - `Storage.get` returns `JSON.parse(localStorage.getItem(key)) ?? fallback` on success, or `fallback` on error.
    - `Storage.set` calls `showStorageError(e)` and returns `false` on failure.
    - Implement `showStorageError(err)` to un-hide `#storage-error-banner`, set its text, log the error, and auto-hide after 5 seconds.
    - Add a close button click handler on `#storage-error-banner` to hide it.
    - _Requirements: 8.4, 4.4, 7.5_

  - [x] 3.3 Implement theme toggle button and `initTheme()`
    - Add a `<button id="theme-toggle">` to the HTML (inside `#clock-card` or a top bar).
    - Implement `initTheme()` in `js/script.js`: reads current `data-theme` attribute and sets toggle button label/icon.
    - Implement the toggle click handler: reads current theme, inverts it, sets `data-theme` attribute, calls `Storage.set('theme', newTheme)`, updates button label.
    - Call `initTheme()` first in `DOMContentLoaded`.
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 3.4 Write property tests for theme component (Properties 22–23)
    - Set up `tests/` directory and install `fast-check` as a dev dependency.
    - Create `tests/theme.test.js`.
    - **Property 22: Theme toggle is its own inverse** — assert that toggling twice restores original `data-theme`.
    - **Property 23: Applied theme is always persisted to storage** — assert `Storage.get('theme', 'light')` equals current `data-theme` after every toggle.
    - _Requirements: 7.2, 7.3_

- [x] 4. Clock / Greeting component
  - [x] 4.1 Implement `formatTime`, `formatDate`, and `getGreeting` pure functions
    - `formatTime(date)` — returns `HH:MM:SS` string from a `Date` using zero-padded `getHours`, `getMinutes`, `getSeconds`.
    - `formatDate(date)` — returns `Day, Month Date, Year` using `date.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })` or equivalent.
    - `getGreeting(hour)` — maps integer hour to "Good Morning" (0–11), "Good Afternoon" (12–17), "Good Evening" (18–23).
    - _Requirements: 1.1, 1.3, 2.1, 2.2, 2.3_

  - [ ]* 4.2 Write property tests for clock formatting (Properties 1–3)
    - Create `tests/clock.test.js`.
    - **Property 1: Clock formatting produces valid HH:MM:SS** — for any `Date`, assert output matches `/^\d{2}:\d{2}:\d{2}$/` with valid ranges.
    - **Property 2: Date formatting produces correctly structured string** — for any `Date`, assert output includes day name, month name, numeric date, and 4-digit year.
    - Create `tests/greeting.test.js`.
    - **Property 3: Greeting text is determined solely by hour** — for any integer in [0, 23], assert exactly one of the three greeting prefixes, with no overlaps.
    - _Requirements: 1.1, 1.3, 2.1, 2.2, 2.3_

  - [x] 4.3 Implement `renderGreeting(name)` and `saveName(name)`
    - `renderGreeting(name)` — calls `getGreeting(new Date().getHours())`, appends trimmed name if non-empty, writes to `#greeting-display`.
    - `saveName(name)` — trims input, writes to `Storage.set('userName', trimmedName)`, calls `renderGreeting(trimmedName)`.
    - _Requirements: 2.4, 2.5, 2.6_

  - [ ]* 4.4 Write property tests for greeting with name (Properties 4–5)
    - Extend `tests/greeting.test.js`.
    - **Property 4: Non-empty name is always included in greeting** — for any non-empty, non-whitespace name and any hour in [0,23], assert `renderGreeting(hour, name)` contains `name.trim()`.
    - **Property 5: saveName always stores the trimmed value** — for any string, assert `Storage.get('userName', '')` equals `input.trim()` after `saveName(input)`.
    - _Requirements: 2.4, 2.6_

  - [x] 4.5 Implement `initClock()` with `setInterval` and name input wiring
    - `initClock()` loads saved `userName` via `Storage.get('userName', '')`, calls `renderGreeting(userName)`.
    - Starts `setInterval(updateClock, 1000)` where `updateClock` sets `#time-display` with `formatTime(new Date())`, `#date-display` with `formatDate(new Date())`, and calls `renderGreeting(currentName)`.
    - Wires `#save-name-btn` click and `#name-input` Enter keypress to `saveName(input.value)`.
    - _Requirements: 1.2, 1.4, 2.6, 2.7_

- [x] 5. Focus Timer component
  - [x] 5.1 Implement `timerState`, `formatTime`, and `initTimer()`
    - Define `timerState` object: `{ remaining: 1500, status: 'idle', interval: null }`.
    - Implement `formatTime(seconds)` — returns `MM:SS` string with zero-padded minutes (`Math.floor(seconds/60)`) and seconds (`seconds % 60`).
    - `initTimer()` renders initial `25:00` into `#timer-display` and hides `#timer-status`.
    - _Requirements: 3.1, 3.2_

  - [ ]* 5.2 Write property tests for timer formatting and reset (Properties 6–7)
    - Create `tests/timer.test.js`.
    - **Property 6: Timer display always formats any second count as MM:SS** — for any integer in [0, 1500], assert output matches `/^\d{2}:\d{2}$/` with correct math.
    - **Property 7: Reset always restores idle state regardless of prior state** — for any `timerState.status`, assert `resetTimer()` yields `remaining === 1500` and `status === 'idle'`.
    - _Requirements: 3.2, 3.7_

  - [x] 5.3 Implement `startTimer()`, `stopTimer()`, `resetTimer()` and state machine
    - `startTimer()` — no-op if `status` is `'running'` or `'complete'`; clears any existing interval; sets `status = 'running'`; starts `setInterval` that decrements `remaining`, updates display, and transitions to `'complete'` at 0.
    - `stopTimer()` — no-op if `status` is `'paused'`, `'idle'`, or `'complete'`; clears interval; sets `status = 'paused'`.
    - `resetTimer()` — valid from any state; clears interval; restores `remaining = 1500`, `status = 'idle'`; updates display; hides `#timer-status`.
    - On reaching `00:00`: clear interval, set `status = 'complete'`, show `#timer-status` with "Session complete!" text and a highlight class.
    - Wire Start/Stop/Reset buttons in `initTimer()`.
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ]* 5.4 Write property test for complete state (Property 8)
    - Extend `tests/timer.test.js`.
    - **Property 8: Complete state ignores start and stop** — for any call to `startTimer()` or `stopTimer()` when `status === 'complete'`, assert `status` remains `'complete'` and `remaining` remains `0`.
    - _Requirements: 3.9_

- [x] 6. Checkpoint — verify scaffold, CSS, theme, clock, and timer
  - Ensure all tests written so far pass, ask the user if questions arise.

- [x] 7. Task Manager component
  - [x] 7.1 Implement `addTask(name)`, `renderTasks()`, and `persistTasks()`
    - Define `tasks = []` in-memory array loaded from `Storage.get('tasks', [])` at init.
    - `addTask(name)`: trims input; rejects if empty/whitespace (show `#task-warning`, keep input); performs case-insensitive duplicate check against `tasks` (show warning, keep input); creates `{ id: crypto.randomUUID(), name: trimmedName, completed: false }`; pushes to `tasks`; calls `persistTasks()` then `renderTasks()`.
    - `persistTasks()` calls `Storage.set('tasks', tasks)`.
    - `renderTasks()` clears `#task-list` and re-renders every task as a `<li>` with checkbox, name `<span>`, Edit, and Delete buttons.
    - Wire `#add-task-btn` click and `#task-input` Enter keypress to `addTask`.
    - _Requirements: 4.1, 4.2, 4.3, 4.10, 5.1, 5.2, 5.3_

  - [ ]* 7.2 Write property tests for task addition (Properties 9–10, 15–16)
    - Create `tests/tasks.test.js`.
    - **Property 9: Adding any valid task name grows the task list by one** — for any valid name not already in list, assert `tasks.length` increments by 1 and new task has `completed: false`.
    - **Property 10: Task addition round-trip persists to storage** — for any valid name, assert `Storage.get('tasks', [])` contains an entry with the trimmed name.
    - **Property 15: Whitespace-only inputs are always rejected** — for any whitespace-only string, assert `tasks.length` unchanged and `Storage.set` not called.
    - **Property 16: Duplicate task names are always rejected** — for any name already in list, assert `tasks.length` unchanged and warning element visible.
    - _Requirements: 4.1, 4.2, 4.10, 5.1, 5.2_

  - [x] 7.3 Implement `toggleTask(id)` and `deleteTask(id)`
    - `toggleTask(id)`: finds task by id, flips `completed`, calls `persistTasks()`, calls `renderTasks()`.
    - `deleteTask(id)`: removes task from array, calls `persistTasks()`, calls `renderTasks()`.
    - Wire checkbox `change` and delete button `click` events in `renderTasks()`.
    - _Requirements: 4.5, 4.6_

  - [ ]* 7.4 Write property tests for toggle and delete (Properties 11–12)
    - Extend `tests/tasks.test.js`.
    - **Property 11: Toggling a task's completion twice restores original state** — for any task with any `completed` value, assert two calls to `toggleTask(id)` return to original value.
    - **Property 12: Deleting a task removes it completely** — for any task in the list, assert after `deleteTask(id)` no task with that id exists in `tasks` or in `Storage.get('tasks', [])`.
    - _Requirements: 4.5, 4.6_

  - [x] 7.5 Implement `enterEditMode(id)`, `confirmEdit(id, newName)`, and `cancelEdit(id)`
    - `enterEditMode(id)`: replaces task `<span>` with a pre-filled `<input class="edit-input">` and swaps Edit button with Confirm (✓) and Cancel (✗) buttons.
    - `confirmEdit(id, newName)`: trims input; validates non-empty and no duplicates (excluding current task); updates `task.name`; calls `persistTasks()`; calls `renderTasks()`.
    - `cancelEdit(id)`: calls `renderTasks()` without modifying `tasks` or calling `Storage.set`.
    - Wire Enter key on `edit-input` to confirm, Escape key to cancel.
    - _Requirements: 4.7, 4.8, 4.9_

  - [ ]* 7.6 Write property tests for edit operations (Properties 13–14)
    - Extend `tests/tasks.test.js`.
    - **Property 13: Confirming an edit updates name and persists** — for any task and valid new name (no duplicate), assert `task.name === newName.trim()` and `Storage.get('tasks', [])` reflects the update.
    - **Property 14: Cancelling an edit preserves the original name** — for any task, assert `enterEditMode` followed by `cancelEdit` leaves `task.name` unchanged and does not call `Storage.set`.
    - _Requirements: 4.8, 4.9_

- [x] 8. Quick Links Manager component
  - [x] 8.1 Implement `addLink(name, url)`, `renderLinks()`, and `persistLinks()`
    - Define `links = []` in-memory array loaded from `Storage.get('links', [])` at init.
    - `addLink(name, url)`: trims name; validates name non-empty and length ≤ 100; validates URL non-empty, length ≤ 2048, and starts with `http://` or `https://`; performs case-insensitive duplicate name check; shows `#link-warning` on any failure; creates `{ id: crypto.randomUUID(), name: trimmedName, url }`; pushes to `links`; calls `persistLinks()`, then `renderLinks()`.
    - `persistLinks()` calls `Storage.set('links', links)`.
    - `renderLinks()` clears `#links-list` and renders each link as `<a href="{{url}}" target="_blank" rel="noopener noreferrer">` wrapped in `.link-item` with a remove button.
    - Wire `#add-link-btn` click to `addLink(nameInput.value, urlInput.value)`.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7_

  - [ ]* 8.2 Write property tests for link addition (Properties 17–18, 20–21)
    - Create `tests/links.test.js`.
    - **Property 17: Adding any valid link grows the links list by one** — for any valid name+URL not duplicating existing name, assert `links.length` increments by 1.
    - **Property 18: Link addition round-trip persists to storage** — for any valid name+URL, assert `Storage.get('links', [])` contains an entry with trimmed name and provided URL.
    - **Property 20: Invalid link inputs are always rejected** — for empty name, empty URL, or non-http(s) URL, assert `links.length` unchanged and warning visible.
    - **Property 21: Duplicate link names are always rejected** — for any name already in list, assert `links.length` unchanged and warning visible.
    - _Requirements: 6.1, 6.2, 6.6, 6.7_

  - [x] 8.3 Implement `removeLink(id)`
    - `removeLink(id)`: removes link from `links` array, calls `persistLinks()`, calls `renderLinks()`.
    - Wire remove button `click` event in `renderLinks()`.
    - _Requirements: 6.5_

  - [ ]* 8.4 Write property test for link deletion (Property 19)
    - Extend `tests/links.test.js`.
    - **Property 19: Deleting a link removes it completely** — for any link in the list, assert after `removeLink(id)` no link with that id exists in `links` or in `Storage.get('links', [])`.
    - _Requirements: 6.5_

- [ ] 9. Storage error handling and error banner
  - [ ] 9.1 Harden all `Storage.get` call-sites with typed fallbacks
    - Audit every `Storage.get` call in `script.js`: tasks must fall back to `[]`, links to `[]`, userName to `''`, theme to `'light'`.
    - Verify `renderTasks()` is called with empty array (not crashed) when load fails.
    - Verify `renderLinks()` is called with empty array when load fails.
    - _Requirements: 4.4, 8.4, 7.5_

  - [x] 9.2 Implement error banner auto-hide and close button
    - Ensure `showStorageError` sets a `setTimeout` to call `banner.classList.add('hidden')` after 5000ms.
    - Ensure the close button on `#storage-error-banner` calls `banner.classList.add('hidden')`.
    - Add CSS styles for the banner (fixed position, high z-index, warning background colour).
    - _Requirements: 8.4_

  - [ ]* 9.3 Write property test for storage failure resilience (Property 24)
    - Create `tests/storage.test.js`.
    - **Property 24: Storage failure leaves in-memory state intact** — for any user action (add/delete/toggle task, add/remove link, save name, change theme) when `localStorage.setItem` throws, assert the in-memory data structure reflects the intended change and the error banner is displayed.
    - _Requirements: 8.4_

- [x] 10. Checkpoint — verify all components and storage error handling
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Final integration and polish
  - [x] 11.1 Wire `DOMContentLoaded` entry point and component init order
    - In `DOMContentLoaded` listener, call in order: `initTheme()`, `initClock()`, `initTimer()`, `initTasks()`, `initLinks()`.
    - Verify theme is applied (via inline script) before CSS loads and before `DOMContentLoaded` fires.
    - _Requirements: 7.4, 8.3_

  - [x] 11.2 Accessibility and keyboard navigation pass
    - Add `aria-label` attributes to all icon-only buttons (Delete, Edit, Confirm, Cancel, Remove Link, Theme Toggle, Close Banner).
    - Ensure all interactive elements are keyboard-focusable and have visible focus rings in both themes.
    - Set `lang="en"` on `<html>`.
    - _Requirements: 9.1, 10.1_

  - [x] 11.3 Responsive layout verification and cross-browser smoke check
    - Verify two-column layout appears at ≥768px and single-column below 768px by inspecting the CSS media query.
    - Confirm no ES6+ features are used that require a polyfill for the latest stable Chrome, Firefox, Edge, Safari (`crypto.randomUUID`, template literals, `const`/`let`, arrow functions are all safe).
    - Confirm `file://` loading works by verifying no absolute `http://` asset paths are used in HTML.
    - _Requirements: 9.3, 10.1, 10.2_

  - [ ]* 11.4 Write integration tests seeding localStorage
    - Create `tests/integration.test.js`.
    - Seed `localStorage` with representative tasks, links, userName, and theme; call `initDashboard()` (or each init function in order); assert DOM reflects seeded state.
    - Covers Requirements 2.7, 4.3, 6.3, 7.4, 8.3.
    - _Requirements: 2.7, 4.3, 6.3, 7.4, 8.3_

- [x] 12. Final checkpoint — all tests pass, all requirements covered
  - Run full test suite; ensure all tests pass; ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- The inline theme script (task 3.1) MUST appear in `<head>` before the `<link>` to CSS — this is the only way to prevent FOUC.
- `crypto.randomUUID()` is available in all modern browsers (Chrome 92+, Firefox 95+, Edge 92+, Safari 15.4+) and in Node.js 14.17+ for test use.
- Tests run in Node.js; the production app remains dependency-free.
- Property-based tests use `fast-check` (dev dependency only); install with `npm install --save-dev fast-check`.
- Checkpoints at tasks 6 and 10 provide natural pause points to validate progress before continuing.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["3.3"] },
    { "id": 4, "tasks": ["3.4", "4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 6, "tasks": ["4.4", "4.5", "5.2"] },
    { "id": 7, "tasks": ["5.3"] },
    { "id": 8, "tasks": ["5.4", "7.1"] },
    { "id": 9, "tasks": ["7.2", "7.3"] },
    { "id": 10, "tasks": ["7.4", "7.5", "8.1"] },
    { "id": 11, "tasks": ["7.6", "8.2", "8.3"] },
    { "id": 12, "tasks": ["8.4", "9.1"] },
    { "id": 13, "tasks": ["9.2"] },
    { "id": 14, "tasks": ["9.3", "11.1"] },
    { "id": 15, "tasks": ["11.2", "11.3"] },
    { "id": 16, "tasks": ["11.4"] }
  ]
}
```
