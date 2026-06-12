/**
 * To-Do Life Dashboard — Main Script
 * All dashboard behaviour: clock, timer, tasks, links, theme, storage.
 * Requirements: 9.6 (single JS file), 8.1
 */

// === STORAGE HELPER ===
// Requirements: 8.4, 4.4, 7.5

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

function showStorageError(err) {
  const banner = document.getElementById('storage-error-banner');
  const msg = document.getElementById('storage-error-message');
  if (banner) {
    if (msg) msg.textContent = 'Unable to save data. Changes are temporary.';
    banner.classList.remove('hidden');
    console.error('[Storage]', err);
    setTimeout(() => banner.classList.add('hidden'), 5000);
  }
}

// === THEME COMPONENT ===
// Requirements: 7.1, 7.2, 7.3

/**
 * Reads the current data-theme attribute and sets the toggle button label/icon.
 * Wires the toggle button click handler to invert the theme and persist it.
 */
function initTheme() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  function updateToggleLabel(theme) {
    if (theme === 'dark') {
      btn.textContent = '☀️ Light Mode';
      btn.setAttribute('aria-label', 'Switch to light mode');
    } else {
      btn.textContent = '🌙 Dark Mode';
      btn.setAttribute('aria-label', 'Switch to dark mode');
    }
  }

  // Sync button label with the theme already applied by the inline bootstrap script
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  updateToggleLabel(currentTheme);

  btn.addEventListener('click', function () {
    const oldTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = oldTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    Storage.set('theme', newTheme);
    updateToggleLabel(newTheme);
  });
}

// === CLOCK / GREETING COMPONENT ===
// Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.6, 2.7

/** Module-scoped name used by updateClock; updated by saveName and initClock. */
let currentName = '';

/**
 * Formats a Date object as a zero-padded HH:MM:SS string.
 * @param {Date} date
 * @returns {string} e.g. "09:05:03"
 */
function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Formats a Date object as a human-readable date string.
 * @param {Date} date
 * @returns {string} e.g. "Monday, June 9, 2025"
 */
function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Returns a time-based greeting string for the given hour.
 * @param {number} hour — integer in [0, 23]
 * @returns {string} "Good Morning" | "Good Afternoon" | "Good Evening"
 */
function getGreeting(hour) {
  if (hour >= 0 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Renders a time-based greeting (with optional name) into #greeting-display.
 * Requirements: 2.4, 2.5
 * @param {string} name — may be empty or whitespace
 */
function renderGreeting(name) {
  const greetingEl = document.getElementById('greeting-display');
  if (!greetingEl) return;

  const base = getGreeting(new Date().getHours());
  const trimmedName = (name || '').trim();
  greetingEl.textContent = trimmedName.length > 0
    ? `${base}, ${trimmedName}!`
    : `${base}!`;
}

/**
 * Trims the given name, persists it to localStorage, updates currentName,
 * and re-renders the greeting.
 * Requirements: 2.6
 * @param {string} name
 */
function saveName(name) {
  const trimmedName = (name || '').trim();
  currentName = trimmedName;
  Storage.set('userName', trimmedName);
  renderGreeting(trimmedName);
}

/**
 * Updates #time-display and #date-display with the current time/date,
 * and refreshes the greeting using the module-scoped currentName.
 * Called once immediately in initClock(), then every second via setInterval.
 * Requirements: 1.2, 1.4
 */
function updateClock() {
  const now = new Date();
  const timeEl = document.getElementById('time-display');
  const dateEl = document.getElementById('date-display');
  if (timeEl) timeEl.textContent = formatTime(now);
  if (dateEl) dateEl.textContent = formatDate(now);
  renderGreeting(currentName);
}

/**
 * Loads the saved user name, renders the initial greeting, starts the 1-second
 * clock interval, and wires the name-save button and Enter-key handler.
 * Requirements: 1.2, 1.4, 2.6, 2.7
 */
function initClock() {
  // Restore saved name from localStorage
  currentName = Storage.get('userName', '');
  renderGreeting(currentName);

  // Run once immediately so the clock shows without waiting for the first tick
  updateClock();

  // Tick every second
  setInterval(updateClock, 1000);

  // Wire name-save controls
  const input = document.getElementById('name-input');
  const saveBtn = document.getElementById('save-name-btn');

  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      if (input) saveName(input.value);
    });
  }

  if (input) {
    input.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') saveName(input.value);
    });
  }
}

// === FOCUS TIMER COMPONENT ===
// Requirements: 3.1, 3.2

/**
 * In-memory timer state.
 * remaining — seconds left (1500 = 25 minutes)
 * status    — 'idle' | 'running' | 'paused' | 'complete'
 * interval  — setInterval handle, or null when not running
 */
const timerState = {
  remaining: 1500,
  status: 'idle',
  interval: null
};

/**
 * Formats an integer number of seconds as a zero-padded MM:SS string.
 * @param {number} seconds — integer in [0, 1500]
 * @returns {string} e.g. "25:00", "04:37", "00:00"
 */
function timerFormatTime(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * Renders the initial 25:00 display and hides the status paragraph.
 * Wires Start, Stop, and Reset button click events.
 * Called once on DOMContentLoaded.
 */
function initTimer() {
  const display = document.getElementById('timer-display');
  const status  = document.getElementById('timer-status');
  if (display) display.textContent = timerFormatTime(timerState.remaining);
  if (status)  status.classList.add('hidden');

  const btnStart = document.getElementById('timer-start');
  const btnStop  = document.getElementById('timer-stop');
  const btnReset = document.getElementById('timer-reset');
  if (btnStart) btnStart.addEventListener('click', startTimer);
  if (btnStop)  btnStop.addEventListener('click', stopTimer);
  if (btnReset) btnReset.addEventListener('click', resetTimer);
}

/**
 * Starts the countdown timer.
 * No-op if status is already 'running' or 'complete'.
 * Clears any existing interval before starting a new one.
 * Requirements: 3.3, 3.4, 3.5, 3.6, 3.8
 */
function startTimer() {
  if (timerState.status === 'running' || timerState.status === 'complete') return;

  // Clear any stale interval (e.g. paused state may still hold a handle)
  if (timerState.interval !== null) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }

  timerState.status = 'running';

  timerState.interval = setInterval(function () {
    timerState.remaining -= 1;

    const display = document.getElementById('timer-display');
    if (display) display.textContent = timerFormatTime(timerState.remaining);

    if (timerState.remaining <= 0) {
      // Transition to COMPLETE
      clearInterval(timerState.interval);
      timerState.interval = null;
      timerState.status = 'complete';

      const statusEl = document.getElementById('timer-status');
      if (statusEl) {
        statusEl.textContent = 'Session complete!';
        statusEl.classList.add('complete');
        statusEl.classList.remove('hidden');
      }
    }
  }, 1000);
}

/**
 * Pauses the countdown timer.
 * No-op if status is 'paused', 'idle', or 'complete'.
 * Requirements: 3.6
 */
function stopTimer() {
  if (
    timerState.status === 'paused' ||
    timerState.status === 'idle' ||
    timerState.status === 'complete'
  ) return;

  clearInterval(timerState.interval);
  timerState.interval = null;
  timerState.status = 'paused';
}

/**
 * Resets the timer to its initial idle state.
 * Valid from any state (IDLE, RUNNING, PAUSED, COMPLETE).
 * Requirements: 3.7
 */
function resetTimer() {
  clearInterval(timerState.interval);
  timerState.interval = null;
  timerState.remaining = 1500;
  timerState.status = 'idle';

  const display = document.getElementById('timer-display');
  if (display) display.textContent = timerFormatTime(timerState.remaining);

  const statusEl = document.getElementById('timer-status');
  if (statusEl) {
    statusEl.textContent = '';
    statusEl.classList.remove('complete');
    statusEl.classList.add('hidden');
  }
}

// === TASK MANAGER COMPONENT ===
// Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.1, 5.2, 5.3

/**
 * In-memory tasks array. Loaded from localStorage on initTasks().
 * Source of truth for all task rendering.
 * @type {Array<{id: string, name: string, completed: boolean}>}
 */
let tasks = [];

/**
 * Persists the current in-memory tasks array to localStorage.
 * Requirements: 4.2
 */
function persistTasks() {
  Storage.set('tasks', tasks);
}

/**
 * Clears #task-list and re-renders every task from the in-memory tasks array.
 * Each <li> contains a checkbox, name <span>, Edit button, and Delete button.
 * Requirements: 4.3, 4.5, 5.3
 */
function renderTasks() {
  const list = document.getElementById('task-list');
  if (!list) return;

  list.innerHTML = '';

  tasks.forEach(function (task) {
    const li = document.createElement('li');
    li.setAttribute('data-id', task.id);
    if (task.completed) li.classList.add('completed');

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.name}" as ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', function () {
      toggleTask(task.id);
    });

    // Name span
    const nameSpan = document.createElement('span');
    nameSpan.className = 'task-name';
    nameSpan.textContent = task.name;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', function () {
      enterEditMode(task.id);
    });

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', function () {
      deleteTask(task.id);
    });

    li.appendChild(checkbox);
    li.appendChild(nameSpan);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    list.appendChild(li);
  });
}

/**
 * Validates and adds a new task to the tasks array.
 * - Trims input; rejects if empty/whitespace (shows #task-warning, keeps input).
 * - Performs case-insensitive duplicate check; shows warning if duplicate.
 * - Creates { id, name, completed: false }, pushes to tasks, persists, re-renders.
 * Requirements: 4.1, 4.2, 4.10, 5.1, 5.2
 * @param {string} name
 */
function addTask(name) {
  const warning = document.getElementById('task-warning');
  const input   = document.getElementById('task-input');
  const trimmedName = (name || '').trim();

  // Helper to show a warning message
  function showWarning(msg) {
    if (warning) {
      warning.textContent = msg;
      warning.classList.remove('hidden');
    }
  }

  // Helper to hide the warning
  function hideWarning() {
    if (warning) {
      warning.textContent = '';
      warning.classList.add('hidden');
    }
  }

  // Reject empty/whitespace input — Requirements: 4.10
  if (trimmedName.length === 0) {
    showWarning('Task name cannot be empty.');
    return;
  }

  // Duplicate check (case-insensitive) — Requirements: 5.1, 5.2
  const isDuplicate = tasks.some(
    t => t.name.trim().toLowerCase() === trimmedName.toLowerCase()
  );
  if (isDuplicate) {
    showWarning('A task with that name already exists.');
    return;
  }

  // All validation passed — clear warning
  hideWarning();

  // Create and store the new task — Requirements: 4.1
  const newTask = {
    id: crypto.randomUUID(),
    name: trimmedName,
    completed: false
  };
  tasks.push(newTask);

  // Clear the input field
  if (input) input.value = '';

  // Persist then re-render — Requirements: 4.2, 4.3
  persistTasks();
  renderTasks();
}

/**
 * Toggles the completed state of the task with the given id.
 * Persists and re-renders.
 * Requirements: 4.5
 * @param {string} id
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  persistTasks();
  renderTasks();
}

/**
 * Removes the task with the given id from the tasks array.
 * Persists and re-renders.
 * Requirements: 4.6
 * @param {string} id
 */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  persistTasks();
  renderTasks();
}

/**
 * Switches a task <li> into inline edit mode:
 * replaces the name <span> with a pre-filled <input class="edit-input">
 * and swaps the Edit button with Confirm (✓) and Cancel (✗) buttons.
 * Requirements: 4.7
 * @param {string} id
 */
function enterEditMode(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const li = document.querySelector(`#task-list li[data-id="${id}"]`);
  if (!li) return;

  // Replace name span with an edit input
  const nameSpan = li.querySelector('.task-name');
  const editBtn  = li.querySelector('.edit-btn');

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.value = task.name;
  editInput.maxLength = 200;
  editInput.setAttribute('aria-label', 'Edit task name');

  // Confirm button
  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'confirm-edit-btn';
  confirmBtn.setAttribute('aria-label', 'Confirm edit');
  confirmBtn.textContent = '✓';
  confirmBtn.addEventListener('click', function () {
    confirmEdit(id, editInput.value);
  });

  // Cancel button
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'cancel-edit-btn';
  cancelBtn.setAttribute('aria-label', 'Cancel edit');
  cancelBtn.textContent = '✗';
  cancelBtn.addEventListener('click', function () {
    cancelEdit(id);
  });

  // Keyboard shortcuts: Enter to confirm, Escape to cancel
  editInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter')  confirmEdit(id, editInput.value);
    if (e.key === 'Escape') cancelEdit(id);
  });

  // Swap DOM nodes
  li.replaceChild(editInput, nameSpan);
  li.replaceChild(confirmBtn, editBtn);
  li.appendChild(cancelBtn);

  editInput.focus();
}

/**
 * Validates and applies the edited name for the task with the given id.
 * - Rejects empty/whitespace; rejects duplicates (excluding the task being edited).
 * - Shows #task-warning on validation failure so the user knows why the edit was rejected.
 * - Updates task.name, persists, re-renders on success.
 * Requirements: 4.8
 * @param {string} id
 * @param {string} newName
 */
function confirmEdit(id, newName) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const trimmedName = (newName || '').trim();
  const warning = document.getElementById('task-warning');

  function showWarning(msg) {
    if (warning) {
      warning.textContent = msg;
      warning.classList.remove('hidden');
    }
  }

  // Reject empty/whitespace input
  if (trimmedName.length === 0) {
    showWarning('Task name cannot be empty.');
    return;
  }

  // Duplicate check excluding the current task
  const isDuplicate = tasks.some(
    t => t.id !== id && t.name.trim().toLowerCase() === trimmedName.toLowerCase()
  );
  if (isDuplicate) {
    showWarning('A task with that name already exists.');
    return;
  }

  // Clear any prior warning and apply the update
  if (warning) {
    warning.textContent = '';
    warning.classList.add('hidden');
  }

  task.name = trimmedName;
  persistTasks();
  renderTasks();
}

/**
 * Cancels inline editing for the given task id without modifying tasks or storage.
 * Re-renders to restore the original view.
 * Requirements: 4.9
 */
function cancelEdit() {
  renderTasks();
}

/**
 * Loads tasks from localStorage, then renders them.
 * Wires #add-task-btn click and #task-input Enter keypress to addTask.
 * Called once on DOMContentLoaded.
 * Requirements: 4.3, 5.3
 */
function initTasks() {
  tasks = Storage.get('tasks', []);
  renderTasks();

  const input  = document.getElementById('task-input');
  const addBtn = document.getElementById('add-task-btn');

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      if (input) addTask(input.value);
    });
  }

  if (input) {
    input.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') addTask(input.value);
    });
  }
}

// === QUICK LINKS MANAGER COMPONENT ===
// Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7

/**
 * In-memory links array. Loaded from localStorage on initLinks().
 * Source of truth for all link rendering.
 * @type {Array<{id: string, name: string, url: string}>}
 */
let links = [];

/**
 * Persists the current in-memory links array to localStorage.
 * Requirements: 6.2
 */
function persistLinks() {
  Storage.set('links', links);
}

/**
 * Clears #links-list and re-renders every link from the in-memory links array.
 * Each .link-item contains an <a> opening in a new tab and a remove button.
 * Requirements: 6.3, 6.4
 */
function renderLinks() {
  const list = document.getElementById('links-list');
  if (!list) return;

  list.innerHTML = '';

  links.forEach(function (link) {
    const item = document.createElement('div');
    item.className = 'link-item';
    item.setAttribute('data-id', link.id);

    // Anchor — opens in new tab with security attributes
    const anchor = document.createElement('a');
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = link.name;

    // Remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-link-btn';
    removeBtn.setAttribute('aria-label', 'Remove link');
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', function () {
      removeLink(link.id);
    });

    item.appendChild(anchor);
    item.appendChild(removeBtn);
    list.appendChild(item);
  });
}

/**
 * Validates and adds a new link to the links array.
 * - Trims name; rejects if name empty or length > 100.
 * - Rejects if URL empty, length > 2048, or does not start with http:// or https://.
 * - Performs case-insensitive duplicate name check.
 * - Shows #link-warning on any validation failure.
 * - Creates { id, name: trimmedName, url }, pushes to links, persists, re-renders.
 * Requirements: 6.1, 6.2, 6.6, 6.7
 * @param {string} name
 * @param {string} url
 */
function addLink(name, url) {
  const warning = document.getElementById('link-warning');
  const nameInput = document.getElementById('link-name-input');
  const urlInput  = document.getElementById('link-url-input');
  const trimmedName = (name || '').trim();

  function showWarning(msg) {
    if (warning) {
      warning.textContent = msg;
      warning.classList.remove('hidden');
    }
  }

  function hideWarning() {
    if (warning) {
      warning.textContent = '';
      warning.classList.add('hidden');
    }
  }

  // Validate name — Requirements: 6.1, 6.6
  if (trimmedName.length === 0) {
    showWarning('Link name cannot be empty.');
    return;
  }
  if (trimmedName.length > 100) {
    showWarning('Link name must be 100 characters or fewer.');
    return;
  }

  // Validate URL — Requirements: 6.1, 6.6
  const trimmedUrl = (url || '').trim();
  if (trimmedUrl.length === 0) {
    showWarning('URL cannot be empty.');
    return;
  }
  if (trimmedUrl.length > 2048) {
    showWarning('URL must be 2048 characters or fewer.');
    return;
  }
  if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
    showWarning('URL must start with http:// or https://');
    return;
  }

  // Duplicate name check (case-insensitive) — Requirements: 6.7
  const isDuplicate = links.some(
    l => l.name.trim().toLowerCase() === trimmedName.toLowerCase()
  );
  if (isDuplicate) {
    showWarning('A link with that name already exists.');
    return;
  }

  // All validation passed — clear warning
  hideWarning();

  // Create and store the new link — Requirements: 6.1
  const newLink = {
    id: crypto.randomUUID(),
    name: trimmedName,
    url: trimmedUrl
  };
  links.push(newLink);

  // Clear input fields
  if (nameInput) nameInput.value = '';
  if (urlInput)  urlInput.value  = '';

  // Persist then re-render — Requirements: 6.2, 6.3
  persistLinks();
  renderLinks();
}

/**
 * Removes the link with the given id from the links array.
 * Persists and re-renders.
 * Requirements: 6.5
 * @param {string} id
 */
function removeLink(id) {
  links = links.filter(l => l.id !== id);
  persistLinks();
  renderLinks();
}

/**
 * Loads links from localStorage, renders them, and wires the Add Link button.
 * Called once on DOMContentLoaded.
 * Requirements: 6.3
 */
function initLinks() {
  links = Storage.get('links', []);
  renderLinks();

  const nameInput = document.getElementById('link-name-input');
  const urlInput  = document.getElementById('link-url-input');
  const addBtn    = document.getElementById('add-link-btn');

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      addLink(
        nameInput ? nameInput.value : '',
        urlInput  ? urlInput.value  : ''
      );
    });
  }
}

// === ENTRY POINT ===

document.addEventListener('DOMContentLoaded', function () {
  // Component initialisation order (theme applied inline before this fires):
  // initTheme() → initClock() → initTimer() → initTasks() → initLinks()
  initTheme();
  initClock();
  initTimer();
  initTasks();
  initLinks();

  // Storage error banner close button
  document.getElementById('storage-error-close')?.addEventListener('click', () => document.getElementById('storage-error-banner')?.classList.add('hidden'));
});
