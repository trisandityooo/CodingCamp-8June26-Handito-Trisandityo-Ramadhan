# Design Document — To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a zero-dependency, client-side web application delivered as three files: `index.html`, `css/style.css`, and `js/script.js`. It runs directly from the file system (via the `file://` protocol) in any modern browser without a build step, a local server, or any third-party libraries.

The dashboard bundles four functional components on a single page:

| Component | Purpose |
|---|---|
| Clock / Greeting card | Live `HH:MM:SS` clock, formatted date, and a time-based personalised greeting |
| Focus Timer card | 25-minute countdown with start / stop / reset controls |
| Task Manager card | Add, complete, edit, delete tasks with duplicate prevention |
| Quick Links card | Save, open, and remove named URLs |

All user data (tasks, links, user name, theme preference) is persisted exclusively via the browser's `localStorage` API, wrapped in `try/catch` blocks for quota and access-denied resilience.

### Design Goals

- **No framework dependency** — plain HTML5 + CSS3 + ES6+
- **Single-file per layer** — one HTML, one CSS, one JS
- **Resilient persistence** — graceful degradation when `localStorage` is unavailable
- **Accessible and readable** — base font ≥ 14px, headings ≥ 18px, sufficient contrast ratios
- **Responsive** — two-column layout ≥ 768 px viewport, stacked below that

---

## Architecture

The application is a single-page application (SPA) rendered entirely in the browser. There is no server, no build pipeline, and no module bundler.

```
┌────────────────────────────────────────────────────────────┐
│                        index.html                          │
│  ┌──────────────┐   ┌──────────────┐   ┌───────────────┐  │
│  │  Clock /     │   │  Focus Timer │   │  Task Manager │  │
│  │  Greeting    │   │  Card        │   │  Card         │  │
│  └──────────────┘   └──────────────┘   └───────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Quick Links Card                        │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                            │
│  style.css  ←→  CSS custom properties (--bg, --text …)    │
│  script.js  ←→  Module-like IIFE sections per component    │
└────────────────────────────────────────────────────────────┘
        │                          │
        ▼                          ▼
  localStorage API           System clock (Date)
```

### Execution Model

All JavaScript executes in a single global script file. The file is divided into logical sections with `// === SECTION ===` comments that mirror the component structure. The entry point is a `DOMContentLoaded` listener that initialises all components in dependency order:

1. Theme (must apply before first paint to avoid flash)
2. User name / greeting
3. Clock (starts `setInterval`)
4. Focus Timer
5. Task Manager
6. Quick Links Manager

### Persistence Strategy

`localStorage` operations are centralised in a thin `Storage` helper object:

```js
const Storage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { showStorageError(e); return false; }
  }
};
```

This ensures every read has a typed fallback and every write shows a user-visible error on failure, satisfying Requirements 4.4, 7.5, and 8.4.

---

## Components and Interfaces

### 1. Clock / Greeting Component

**Responsibility:** Display the live time, formatted date, and time-sensitive personalised greeting.

**DOM surface:**
```html
<div id="clock-card">
  <div id="time-display"></div>   <!-- HH:MM:SS -->
  <div id="date-display"></div>   <!-- Monday, June 9, 2025 -->
  <div id="greeting-display"></div>
  <input id="name-input" type="text" placeholder="Enter your name" />
  <button id="save-name-btn">Save</button>
</div>
```

**Behaviour:**
- `setInterval(updateClock, 1000)` drives both the clock and the greeting refresh.
- `updateClock()` reads `new Date()`, formats strings via `toLocaleString`, and writes to the DOM.
- `getGreeting(hour)` — pure function mapping hour → greeting string (see Data Models).
- Name saving trims input, writes to `localStorage`, calls `renderGreeting()`.

**Interface (internal):**
```js
function initClock() {}          // called once on DOMContentLoaded
function renderGreeting(name) {} // pure render, no storage side-effects
function saveName(name) {}       // validates, stores, re-renders
```

---

### 2. Focus Timer Component

**Responsibility:** Countdown timer initialised to 25:00 with start / stop / reset.

**DOM surface:**
```html
<div id="timer-card">
  <div id="timer-display">25:00</div>
  <p id="timer-status"></p>       <!-- "Session complete!" when done -->
  <button id="timer-start">Start</button>
  <button id="timer-stop">Stop</button>
  <button id="timer-reset">Reset</button>
</div>
```

**State machine:**

```
         ┌─────────────────────────────────┐
         │           IDLE (25:00)          │
         └──────────────┬──────────────────┘
                        │ Start
                        ▼
         ┌─────────────────────────────────┐
         │           RUNNING               │◄──────────┐
         └──────┬──────────────────────────┘            │
                │ Stop               │ tick → 0:00      │ Reset (from any state)
                ▼                    ▼                   │
         ┌──────────────┐   ┌──────────────────┐        │
         │    PAUSED    │   │    COMPLETE       │        │
         └──────┬───────┘   └────────┬─────────┘        │
                │ Start              │ Reset             │
                └────────────────────┴───────────────────┘
```

**Interface:**
```js
function initTimer() {}
function startTimer() {}   // no-op if already RUNNING
function stopTimer() {}    // no-op if already PAUSED or COMPLETE
function resetTimer() {}   // valid from any state
```

The timer uses a single `setInterval` handle (`timerInterval`). On `resetTimer`, the interval is cleared and state is restored to IDLE.

---

### 3. Task Manager Component

**Responsibility:** CRUD operations on tasks with duplicate prevention and localStorage persistence.

**DOM surface:**
```html
<div id="task-card">
  <input id="task-input" maxlength="200" />
  <button id="add-task-btn">Add</button>
  <p id="task-warning" class="warning hidden"></p>
  <ul id="task-list"></ul>
</div>
```

Each task list item:
```html
<li data-id="{{uuid}}">
  <input type="checkbox" />
  <span class="task-name">{{name}}</span>
  <button class="edit-btn">Edit</button>
  <button class="delete-btn">Delete</button>
  <!-- inline edit mode replaces span with: -->
  <input class="edit-input" value="{{name}}" />
  <button class="confirm-edit-btn">✓</button>
  <button class="cancel-edit-btn">✗</button>
</li>
```

**Interface:**
```js
function initTasks() {}
function addTask(name) {}          // validates, deduplicates, persists
function toggleTask(id) {}         // toggle completion state
function deleteTask(id) {}         // removes, persists
function enterEditMode(id) {}      // swaps span → input
function confirmEdit(id, newName) {}
function cancelEdit(id) {}
function renderTasks() {}          // full re-render from in-memory array
function persistTasks() {}         // Storage.set('tasks', tasks)
```

**Duplicate check:** `tasks.some(t => t.name.trim().toLowerCase() === input.trim().toLowerCase())`

---

### 4. Quick Links Manager Component

**Responsibility:** Save and render named URLs; open in new tab; remove.

**DOM surface:**
```html
<div id="links-card">
  <input id="link-name-input" maxlength="100" />
  <input id="link-url-input" maxlength="2048" />
  <button id="add-link-btn">Add Link</button>
  <p id="link-warning" class="warning hidden"></p>
  <div id="links-list"></div>
</div>
```

Each link:
```html
<div class="link-item" data-id="{{uuid}}">
  <a href="{{url}}" target="_blank" rel="noopener noreferrer">{{name}}</a>
  <button class="remove-link-btn">×</button>
</div>
```

**Validation rules:**
- Name: 1–100 characters, non-empty after trim
- URL: 1–2048 characters, starts with `http://` or `https://`
- Duplicate name: case-insensitive match against existing links

**Interface:**
```js
function initLinks() {}
function addLink(name, url) {}
function removeLink(id) {}
function renderLinks() {}
function persistLinks() {}
```

---

### 5. Theme Component

**Responsibility:** Toggle light / dark mode, persist preference, apply before first paint.

**Implementation:** A `data-theme` attribute on `<html>` (`light` | `dark`) drives CSS custom property overrides. The script block in `<head>` (inline, before CSS load) reads `localStorage` and sets `data-theme` immediately to avoid flash of unstyled content (FOUC).

```html
<head>
  <script>
    // Inline theme bootstrap — must be synchronous and before CSS
    (function() {
      try {
        const t = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', t);
      } catch(e) {}
    })();
  </script>
  <link rel="stylesheet" href="css/style.css" />
</head>
```

---

## Data Models

### Task

```js
{
  id: string,        // crypto.randomUUID() or Date.now().toString()
  name: string,      // trimmed, 1–200 chars
  completed: boolean // default: false
}
```

`localStorage` key: `"tasks"` — stored as `JSON.stringify(Task[])`.

### Link

```js
{
  id: string,   // crypto.randomUUID() or Date.now().toString()
  name: string, // trimmed, 1–100 chars
  url: string   // validated, 1–2048 chars, http(s)://
}
```

`localStorage` key: `"links"` — stored as `JSON.stringify(Link[])`.

### User Name

`localStorage` key: `"userName"` — stored as a raw JSON string (e.g. `"\"Budi\""`).

### Theme Preference

`localStorage` key: `"theme"` — stored as `"light"` or `"dark"` (plain string).

### In-Memory Application State

```js
let tasks  = [];   // Task[]  — source of truth for task rendering
let links  = [];   // Link[]  — source of truth for link rendering
let timerState = {
  remaining: 1500, // seconds (25 * 60)
  status: 'idle',  // 'idle' | 'running' | 'paused' | 'complete'
  interval: null   // setInterval handle
};
```

---

## CSS Architecture

### Custom Properties (theme tokens)

```css
:root {
  --bg-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --card-bg: #ffffff;
  --card-shadow: 0 4px 24px rgba(0,0,0,0.10);
  --text-primary: #1a1a2e;
  --text-secondary: #555;
  --accent: #764ba2;
  --input-bg: #f4f4f8;
  --border-radius: 16px;
  --gap: 16px;
}

[data-theme="dark"] {
  --card-bg: #1e1e2e;
  --text-primary: #e0e0f0;
  --text-secondary: #aaa;
  --input-bg: #2a2a3e;
}
```

### Responsive Layout

```css
.dashboard-grid {
  display: grid;
  grid-template-areas:
    "greeting"
    "middle"
    "links";
  gap: var(--gap);
  padding: var(--gap);
}

.middle-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--gap);
}

@media (max-width: 767px) {
  .middle-row {
    grid-template-columns: 1fr;
  }
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Clock formatting produces valid HH:MM:SS

*For any* `Date` object, calling the clock formatting function shall produce a string matching the pattern `HH:MM:SS` where hours are in the range 00–23, minutes in 00–59, and seconds in 00–59.

**Validates: Requirements 1.1**

---

### Property 2: Date formatting produces correctly structured string

*For any* `Date` object, calling the date formatting function shall produce a non-empty string that includes a day name, a month name, a numeric date, and a four-digit year.

**Validates: Requirements 1.3**

---

### Property 3: Greeting text is determined solely by hour

*For any* integer hour in the range [0, 23], `getGreeting(hour)` shall return a string beginning with exactly one of "Good Morning" (hours 0–11), "Good Afternoon" (hours 12–17), or "Good Evening" (hours 18–23) — with no overlaps and no gaps.

**Validates: Requirements 2.1, 2.2, 2.3**

---

### Property 4: Non-empty name is always included in greeting

*For any* non-empty, non-whitespace name string and *any* hour in [0, 23], the output of `renderGreeting(hour, name)` shall contain the trimmed name as a substring.

**Validates: Requirements 2.4**

---

### Property 5: saveName always stores the trimmed value

*For any* string (including strings with leading/trailing whitespace), calling `saveName(input)` shall store exactly `input.trim()` to `localStorage` and display the trimmed value in the greeting.

**Validates: Requirements 2.6**

---

### Property 6: Timer display always formats any second count as MM:SS

*For any* integer in the range [0, 1500] (the timer's full value range), calling `formatTime(seconds)` shall return a string matching `\d{2}:\d{2}` where the minutes component equals `Math.floor(seconds / 60)` (zero-padded to 2 digits) and the seconds component equals `seconds % 60` (zero-padded to 2 digits).

**Validates: Requirements 3.2**

---

### Property 7: Reset always restores idle state regardless of prior state

*For any* timer state (`'idle'`, `'running'`, `'paused'`, `'complete'`), calling `resetTimer()` shall result in `timerState.remaining === 1500` and `timerState.status === 'idle'`.

**Validates: Requirements 3.7**

---

### Property 8: Complete state ignores start and stop

*For any* application of `startTimer()` or `stopTimer()` to a timer in the `'complete'` state, the timer state shall remain `'complete'` and `remaining` shall remain `0`.

**Validates: Requirements 3.9**

---

### Property 9: Adding any valid task name grows the task list by one

*For any* non-empty, non-whitespace task name of length ≤ 200 characters that does not already exist in the task list, calling `addTask(name)` shall increase `tasks.length` by exactly 1 and the new task shall have `completed: false`.

**Validates: Requirements 4.1**

---

### Property 10: Task addition round-trip persists to storage

*For any* valid task name, after `addTask(name)` completes, `Storage.get('tasks', [])` shall return an array containing a task object with the trimmed name as its `name` property.

**Validates: Requirements 4.2**

---

### Property 11: Toggling a task's completion twice restores original state

*For any* task with any completion state, calling `toggleTask(id)` twice shall result in the task's `completed` field returning to its original value.

**Validates: Requirements 4.5**

---

### Property 12: Deleting a task removes it completely

*For any* task present in the task list, calling `deleteTask(id)` shall result in no task with that `id` remaining in the `tasks` array, and `Storage.get('tasks', [])` shall also not contain the deleted task's id.

**Validates: Requirements 4.6**

---

### Property 13: Confirming an edit updates name and persists

*For any* task and *any* valid new task name that does not duplicate an existing task name, calling `confirmEdit(id, newName)` shall update the task's `name` to `newName.trim()` and `Storage.get('tasks', [])` shall reflect the updated name.

**Validates: Requirements 4.8**

---

### Property 14: Cancelling an edit preserves the original name

*For any* task with any current name, calling `enterEditMode(id)` followed by `cancelEdit(id)` shall leave the task's `name` unchanged and shall not call `Storage.set`.

**Validates: Requirements 4.9**

---

### Property 15: Whitespace-only inputs are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), calling `addTask(input)` shall leave `tasks.length` unchanged and shall not call `Storage.set`.

**Validates: Requirements 4.10**

---

### Property 16: Duplicate task names are always rejected

*For any* task name already present in the task list, attempting to add a string that equals it after `trim().toLowerCase()` shall leave `tasks.length` unchanged and shall display the warning element.

**Validates: Requirements 5.1, 5.2**

---

### Property 17: Adding any valid link grows the links list by one

*For any* non-empty link name (≤ 100 chars) and URL starting with `http://` or `https://` (≤ 2048 chars) that does not duplicate an existing link name, calling `addLink(name, url)` shall increase `links.length` by exactly 1.

**Validates: Requirements 6.1**

---

### Property 18: Link addition round-trip persists to storage

*For any* valid link name and URL, after `addLink(name, url)` completes, `Storage.get('links', [])` shall contain an object with the trimmed name and the provided URL.

**Validates: Requirements 6.2**

---

### Property 19: Deleting a link removes it completely

*For any* link present in the links list, calling `removeLink(id)` shall result in no link with that `id` remaining in the `links` array and `Storage.get('links', [])` shall also not contain it.

**Validates: Requirements 6.5**

---

### Property 20: Invalid link inputs are always rejected

*For any* combination of inputs where the name is empty, the URL is empty, or the URL does not start with `http://` or `https://`, calling `addLink(name, url)` shall leave `links.length` unchanged and shall display the warning element.

**Validates: Requirements 6.6**

---

### Property 21: Duplicate link names are always rejected

*For any* link name already present in the links list, attempting to add a string that equals it after `trim().toLowerCase()` shall leave `links.length` unchanged and shall display the warning element.

**Validates: Requirements 6.7**

---

### Property 22: Theme toggle is its own inverse

*For any* initial `data-theme` attribute value (`'light'` or `'dark'`), calling the theme toggle function twice shall restore the `data-theme` attribute to its original value.

**Validates: Requirements 7.2**

---

### Property 23: Applied theme is always persisted to storage

*For any* theme toggle action, the value returned by `Storage.get('theme', 'light')` shall equal the current `document.documentElement.getAttribute('data-theme')` after the toggle completes.

**Validates: Requirements 7.3**

---

### Property 24: Storage failure leaves in-memory state intact

*For any* user action that mutates application state (add/delete/toggle task, add/remove link, save name, change theme) when `localStorage.setItem` throws an error, the corresponding in-memory data structure (`tasks`, `links`, `timerState`, etc.) shall still reflect the intended change, and a user-visible error message shall be displayed.

**Validates: Requirements 8.4**

---

## Error Handling

All error paths follow a consistent strategy:

| Failure scenario | Recovery behavior |
|---|---|
| `localStorage.getItem` throws on load | Use typed fallback value (`[]` for arrays, `null` for strings, `'light'` for theme); log to console |
| `localStorage.setItem` throws on write | Display dismissible error banner to user; in-memory state still reflects the change |
| `localStorage` full quota | Same as write failure above |
| Task input empty/whitespace | Show inline warning below input; do not add task |
| Duplicate task name | Show inline warning; retain user input; do not add task |
| Invalid link URL | Show inline warning; do not add link |
| Duplicate link name | Show inline warning; retain user input; do not add link |
| Timer tick at 00:00 | Clear interval, set status to `'complete'`, render notification |

### Error Banner Implementation

```js
function showStorageError(err) {
  const banner = document.getElementById('storage-error-banner');
  banner.textContent = 'Unable to save data. Changes are temporary.';
  banner.classList.remove('hidden');
  console.error('[Storage]', err);
}
```

The banner has a close button and auto-hides after 5 seconds. It does not block any user interactions.

---

## Testing Strategy

### Overview

The project uses a dual-testing approach:
- **Unit tests** for specific examples, edge cases, and error conditions
- **Property-based tests** for universal properties across all valid inputs

Since this is a zero-dependency project, the testing toolchain also avoids external test runners for property tests. Tests are written as standalone scripts runnable in Node.js using the built-in `assert` module paired with a lightweight property-testing library.

**Recommended PBT library:** [`fast-check`](https://fast-check.dev/) (v3.x) — well-maintained, zero-dependency compatible, works in Node.js and browser environments.

```
npm install --save-dev fast-check
```

> Note: Tests run in Node.js for automation. The production app remains dependency-free.

### Test File Structure

```
tests/
├── clock.test.js        // Properties 1–2, clock formatting
├── greeting.test.js     // Properties 3–5, greeting logic
├── timer.test.js        // Properties 6–8, timer logic
├── tasks.test.js        // Properties 9–16, task manager
├── links.test.js        // Properties 17–21, quick links
├── theme.test.js        // Properties 22–23, theme toggle
└── storage.test.js      // Property 24, storage error resilience
```

### Property Test Configuration

Each property test runs a minimum of **100 iterations** per property. Tag format in comments:

```js
// Feature: todo-life-dashboard, Property 3: Greeting text is determined solely by hour
fc.assert(fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
  const result = getGreeting(hour);
  if (hour <= 11) return result.startsWith('Good Morning');
  if (hour <= 17) return result.startsWith('Good Afternoon');
  return result.startsWith('Good Evening');
}), { numRuns: 100 });
```

### Unit Testing Balance

Unit tests (example-based) cover:
- Timer state machine transitions (start from idle, stop when running, no-op cases) — Requirements 3.3–3.6, 3.8
- Dashboard load / init from seeded `localStorage` — Requirements 2.7, 4.3, 6.3, 7.4, 8.3
- `window.open` called correctly when link button clicked — Requirement 6.4
- Theme defaults to `'light'` when `localStorage` throws on read — Requirement 7.5
- Storage error banner appears on write failure — Requirement 4.4

### Smoke / Structural Checks

The following requirements are verified by code review or simple structural assertions in a smoke test file:
- Only one CSS file and one JS file referenced (Requirements 9.5, 9.6)
- No `<script src="...">` tags pointing to external origins (Requirement 10.3)
- `localStorage` is the only persistence API used (Requirement 8.1)

### Integration Tests

Integration tests seed `localStorage` with representative data, call `initDashboard()`, and verify the rendered DOM reflects the seeded state. These cover Requirements 2.7, 4.3, 6.3, 7.4, 8.3, and cross-browser compatibility (Requirements 10.1, 10.2) is verified manually.
