# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application built with HTML, CSS, and vanilla JavaScript. It provides a personal productivity dashboard featuring a live clock with greeting, a focus timer, a to-do list, and a quick links manager — all persisted via the browser's Local Storage API. The application supports light/dark mode, personalized greetings, and duplicate task prevention.

## Glossary

- **Dashboard**: The single-page web application described in this document
- **Clock**: The component that displays the current time and date, updating every second
- **Greeting**: The time-sensitive welcome message displayed below the date
- **Focus_Timer**: The countdown timer component initialized to 25 minutes
- **Task_Manager**: The component responsible for adding, editing, completing, and deleting tasks
- **Task**: A single to-do item with a name, completion state, and a unique identifier
- **Quick_Links_Manager**: The component responsible for adding and removing saved web links
- **Link**: A saved entry consisting of a display name and a URL
- **Local_Storage**: The browser's built-in `localStorage` API used as the sole persistence mechanism
- **Theme**: The visual mode of the Dashboard, either light or dark
- **User_Name**: The personalized name entered by the user for use in the greeting

---

## Requirements

### Requirement 1: Live Clock Display

**User Story:** As a user, I want to see the current time and date on the dashboard, so that I am always aware of the time without leaving the page.

#### Acceptance Criteria

1. THE Clock SHALL display the current time in `HH:MM:SS` 24-hour format using the user's local system time zone.
2. WHEN the Dashboard loads, THE Clock SHALL begin updating the time display at an interval of 1000ms (±50ms tolerance).
3. WHEN the Dashboard loads, THE Clock SHALL display the current date in the format `Day, Month Date, Year` (e.g., Monday, June 9, 2025).
4. WHEN the calendar date changes (e.g., at midnight), THE Clock SHALL update the displayed date to the new date on the next tick.

---

### Requirement 2: Time-Based Greeting

**User Story:** As a user, I want a personalized greeting based on the time of day and my name, so that the dashboard feels welcoming and relevant.

#### Acceptance Criteria

1. WHEN the current local hour is between 0 and 11 (inclusive), THE Greeting SHALL display "Good Morning".
2. WHEN the current local hour is between 12 and 17 (inclusive), THE Greeting SHALL display "Good Afternoon".
3. WHEN the current local hour is between 18 and 23 (inclusive), THE Greeting SHALL display "Good Evening".
4. WHERE User_Name has been saved and is non-empty, THE Greeting SHALL append the User_Name to the greeting message (e.g., "Good Morning, Budi!").
5. WHERE no User_Name has been saved, THE Greeting SHALL display the greeting without a name (e.g., "Good Morning").
6. WHEN the user enters a name in the name input field and confirms by pressing Enter or clicking the save button, THE Dashboard SHALL save the trimmed User_Name to Local_Storage and update the Greeting immediately.
7. WHEN the Dashboard loads, THE Dashboard SHALL load the User_Name from Local_Storage and apply it to the Greeting before the first paint.

---

### Requirement 3: Focus Timer

**User Story:** As a user, I want a countdown focus timer, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a default countdown value of 25 minutes (displayed as 25:00).
2. THE Focus_Timer SHALL display the remaining time in `MM:SS` format at all times.
3. WHEN the user activates the Start button and the timer is not already running, THE Focus_Timer SHALL begin counting down one second per second.
4. WHEN the user activates the Start button and the timer is already running, THE Focus_Timer SHALL take no action.
5. WHEN the user activates the Stop button and the timer is running, THE Focus_Timer SHALL pause the countdown at its current value.
6. WHEN the user activates the Stop button and the timer is already paused, THE Focus_Timer SHALL take no action.
7. WHEN the user activates the Reset button, THE Focus_Timer SHALL stop the countdown and restore the display to 25:00.
8. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visual notification (e.g., highlighted display or status text) indicating the session is complete.
9. WHEN the countdown has reached 00:00, THE Focus_Timer SHALL only respond to the Reset button until Reset is activated.

---

### Requirement 4: Task Management

**User Story:** As a user, I want to add, complete, edit, and delete tasks, so that I can track my to-do items effectively.

#### Acceptance Criteria

1. WHEN the user enters a task name (1–200 non-whitespace characters) and activates the Add button, THE Task_Manager SHALL add the Task to the task list.
2. WHEN a Task is added, THE Task_Manager SHALL persist all tasks to Local_Storage immediately.
3. WHEN the Dashboard loads, THE Task_Manager SHALL load all saved tasks from Local_Storage and render them in their saved state.
4. WHEN the Dashboard loads and Local_Storage read fails, THE Task_Manager SHALL render an empty task list and log the error without crashing.
5. WHEN the user activates the checkbox of a Task, THE Task_Manager SHALL toggle the Task's completion state: applying strikethrough styling when checked, and removing strikethrough styling when unchecked.
6. WHEN the user activates the delete button of a Task, THE Task_Manager SHALL remove that Task from the list and update Local_Storage immediately.
7. WHEN the user activates the edit control of a Task, THE Task_Manager SHALL replace the task name text with an inline input field pre-filled with the current task name.
8. WHEN the user confirms an inline edit (by pressing Enter or clicking a confirm button), THE Task_Manager SHALL update the Task name to the trimmed input value and persist the change to Local_Storage, then restore display mode.
9. WHEN the user cancels an inline edit (by pressing Escape or clicking a cancel button), THE Task_Manager SHALL discard the change and restore the original task name display without modifying Local_Storage.
10. IF the input field contains only whitespace or is empty when the user activates the Add button, THEN THE Task_Manager SHALL not add a Task.

---

### Requirement 5: Duplicate Task Prevention

**User Story:** As a user, I want to be prevented from adding duplicate tasks, so that my list remains clean and non-redundant.

#### Acceptance Criteria

1. WHEN the user attempts to add a Task, THE Task_Manager SHALL trim leading/trailing whitespace from the input and perform a case-insensitive comparison against all existing (non-deleted) Task names.
2. IF the trimmed input matches an existing Task name (case-insensitive, after trimming), THEN THE Task_Manager SHALL display a visible warning message, retain the user's input in the input field, and not add the Task.
3. IF the trimmed input does not match any existing Task name, THEN THE Task_Manager SHALL proceed with adding the Task.

---

### Requirement 6: Quick Links Manager

**User Story:** As a user, I want to save and access frequently used web links, so that I can navigate to them quickly from the dashboard.

#### Acceptance Criteria

1. WHEN the user provides a link name (1–100 characters) and a valid URL (1–2048 characters, beginning with `http://` or `https://`) and activates the Add Link button, THE Quick_Links_Manager SHALL add the Link to the links list.
2. WHEN a Link is added, THE Quick_Links_Manager SHALL persist all links to Local_Storage immediately.
3. WHEN the Dashboard loads, THE Quick_Links_Manager SHALL load all saved links from Local_Storage and render them as clickable buttons.
4. WHEN the user activates a saved Link button, THE Quick_Links_Manager SHALL open the corresponding URL in a new browser tab.
5. WHEN the user activates the remove button on a Link, THE Quick_Links_Manager SHALL remove that Link from the list and update Local_Storage immediately.
6. IF the link name field is empty, the URL field is empty, or the URL does not begin with `http://` or `https://` when the user activates Add Link, THEN THE Quick_Links_Manager SHALL display a visible validation message and not add the Link.
7. IF the user submits a link name that already exists in the links list (case-insensitive), THEN THE Quick_Links_Manager SHALL display a warning message and not add the duplicate Link.

---

### Requirement 7: Light/Dark Mode

**User Story:** As a user, I want to toggle between light and dark visual themes, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle button to switch between light and dark Theme.
2. WHEN the user activates the theme toggle, THE Dashboard SHALL apply the selected Theme to all visible UI components, including the page background, card backgrounds, text colors, input fields, and buttons.
3. WHEN a Theme is selected, THE Dashboard SHALL save the Theme preference to Local_Storage immediately.
4. WHEN the Dashboard loads, THE Dashboard SHALL read the Theme preference from Local_Storage and apply it prior to the first paint; IF no preference is saved, THE Dashboard SHALL default to light Theme.
5. IF Local_Storage is unavailable when reading the Theme preference, THE Dashboard SHALL default to light Theme and continue operating without error.

---

### Requirement 8: Data Persistence

**User Story:** As a user, I want my tasks, links, name, and preferences to be saved automatically, so that my data is preserved across browser sessions.

#### Acceptance Criteria

1. THE Dashboard SHALL use the browser Local_Storage API as the sole persistence mechanism for all user data.
2. WHEN any user data changes (tasks, links, User_Name, Theme), THE Dashboard SHALL write the updated data to Local_Storage synchronously before the operation completes.
3. WHEN the Dashboard loads, THE Dashboard SHALL read all stored data from Local_Storage and restore the previous session state before displaying content to the user.
4. IF Local_Storage read or write fails (e.g., storage quota exceeded or access denied), THE Dashboard SHALL display a user-visible error message and continue operating with in-memory state for the current session.
5. THE Dashboard SHALL operate fully without a backend server or network connection.

---

### Requirement 9: Layout and Visual Design

**User Story:** As a user, I want a clean and visually organized dashboard, so that I can find information and interact with features easily.

#### Acceptance Criteria

1. THE Dashboard SHALL render all sections as white rounded cards on a purple/violet gradient background.
2. THE Dashboard SHALL display the Greeting card at the top spanning the full width.
3. WHEN the viewport width is 768px or wider, THE Dashboard SHALL display the Focus_Timer card and the Task_Manager card side by side in a two-column layout below the Greeting card; WHEN the viewport width is below 768px, THE Dashboard SHALL stack those cards in a single column.
4. THE Dashboard SHALL display the Quick_Links_Manager card at the bottom of the page.
5. THE Dashboard SHALL use exactly one CSS file for all styling.
6. THE Dashboard SHALL use exactly one JavaScript file for all behavior.
7. THE Dashboard SHALL apply a base body font size of at least 14px and heading font sizes of at least 18px to ensure readable typography.
8. THE Dashboard SHALL apply a minimum padding of 16px between adjacent cards to provide clear visual separation between sections.

---

### Requirement 10: Browser Compatibility

**User Story:** As a user, I want the dashboard to work in any modern browser, so that I am not restricted to a specific browser.

#### Acceptance Criteria

1. THE Dashboard SHALL function correctly in the latest stable versions of Chrome, Firefox, Edge, and Safari, using only standard HTML5, CSS3, and ES6+ JavaScript features.
2. THE Dashboard SHALL operate as a standalone web application loadable directly from the file system (via `file://` protocol) without requiring a local server.
3. THE Dashboard SHALL not use any third-party libraries or frameworks; all functionality SHALL be implemented using native browser APIs.
