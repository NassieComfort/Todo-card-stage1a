 // ========== Demo todo data ==========
const todo = {
  id: "1",
  title: "Design onboarding flow",
  description: "Polish the first-run experience: clear steps, empty states, and a smooth completion moment.",
  priority: "High",
  dueAt: new Date(Date.now() + 1000 * 60 * 60 * 36).toISOString(),
  completed: false,
  status: "In Progress",
  tags: ["UX", "Frontend", "Onboarding"]
};

// Temporary data to compare for save/cancel
let editSnapshot = null;

// ========== DOM Elements ==========
const displayView = document.getElementById("displayView");
const editForm = document.getElementById("editForm");
const todoCard = document.querySelector('[data-testid="test-todo-card"]');

// Display elements
const titleEl = document.querySelector('[data-testid="test-todo-title"]');
const descEl = document.querySelector('[data-testid="test-todo-description"]');
const priorityEl = document.querySelector('[data-testid="test-todo-priority"]');
const priorityIndicator = document.querySelector('[data-testid="test-todo-priority-indicator"]');
const dueTimeEl = document.querySelector('[data-testid="test-todo-due-date"]');
const timeRemainingEl = document.querySelector('[data-testid="test-todo-time-remaining"]');
const overdueIndicator = document.querySelector('[data-testid="test-todo-overdue-indicator"]');
const statusControl = document.querySelector('[data-testid="test-todo-status-control"]');
const statusDisplay = document.querySelector('[data-testid="test-todo-status"]');
const checkboxEl = document.querySelector('[data-testid="test-todo-complete-toggle"]');
const tagListEl = document.querySelector('[data-testid="test-todo-tags"]');
const priorityBox = document.getElementById("priorityBox");
const timeBox = document.getElementById("timeBox");

// Expand/collapse elements
const expandToggle = document.querySelector('[data-testid="test-todo-expand-toggle"]');
const collapsibleSection = document.querySelector('[data-testid="test-todo-collapsible-section"]');
const fullDescEl = collapsibleSection?.querySelector('.full-description');

// Edit form elements
const editTitleInput = document.getElementById("editTitle");
const editDescInput = document.getElementById("editDescription");
const editPrioritySelect = document.getElementById("editPriority");
const editDueDateInput = document.getElementById("editDueDate");
const saveBtn = document.querySelector('[data-testid="test-todo-save-button"]');
const cancelBtn = document.getElementById("cancelBtn");

// Action buttons
const editBtn = document.querySelector('[data-testid="test-todo-edit-button"]');
const deleteBtn = document.querySelector('[data-testid="test-todo-delete-button"]');

// ========== Formatting Helpers ==========
function formatDueAbsolute(d) {
  const month = d.toLocaleString("en-US", { month: "short" });
  return `Due ${month} ${d.getDate()}, ${d.getFullYear()}`;
}

function formatDueRelative(now, due) {
  const diffMs = due.getTime() - now.getTime();
  const absMs = Math.abs(diffMs);
  const isOverdue = diffMs < 0;

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  const format = (value, unit) => {
    const plural = value === 1 ? "" : "s";
    return isOverdue
      ? `Overdue by ${value} ${unit}${plural}`
      : `Due in ${value} ${unit}${plural}`;
  };

  if (absMs < minute) {
    const seconds = Math.max(0, Math.round(absMs / 1000));
    if (seconds <= 59) {
      const unit = "sec";
      const plural = seconds === 1 ? "" : "s";
      return isOverdue ? `Overdue by ${seconds} ${unit}${plural}` : `Due in ${seconds} ${unit}${plural}`;
    }
  }

  if (absMs < hour) {
    const minutes = Math.max(1, Math.round(absMs / minute));
    return format(minutes, "minute");
  }

  if (absMs < day) {
    const hours = Math.max(1, Math.round(absMs / hour));
    return format(hours, "hour");
  }

  const days = Math.max(1, Math.round(absMs / day));
  return format(days, "day");
}

function normalizeTagForTestId(tag) {
  return String(tag)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-_]/g, "");
}

// ========== Priority Styling ==========
function applyPriorityStyles(priority) {
  const className = {
    High: "priority-high",
    Medium: "priority-medium",
    Low: "priority-low"
  }[priority] || "priority-low";

  priorityBox.classList.remove("priority-high", "priority-medium", "priority-low");
  priorityBox.classList.add(className);

  priorityEl.classList.remove("priority-high", "priority-medium", "priority-low");
  priorityEl.classList.add(className);

  priorityIndicator.classList.remove("priority-high", "priority-medium", "priority-low");
  priorityIndicator.classList.add(className);
}

// ========== Tags Rendering ==========
function renderTags() {
  tagListEl.innerHTML = "";
  if (!todo.tags || todo.tags.length === 0) {
    const li = document.createElement("li");
    li.className = "no-tags";
    li.textContent = "No tags";
    tagListEl.appendChild(li);
    return;
  }

  for (const tag of todo.tags) {
    const li = document.createElement("li");
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.textContent = tag;
    chip.setAttribute("data-testid", `test-todo-tag-${normalizeTagForTestId(tag)}`);
    chip.setAttribute("aria-label", `Tag: ${tag}`);
    li.appendChild(chip);
    tagListEl.appendChild(li);
  }
}

// ========== Static Rendering ==========
function renderStatic() {
  titleEl.textContent = todo.title;
  descEl.textContent = todo.description;
  
  if (fullDescEl) {
    fullDescEl.textContent = todo.description;
  }

  priorityEl.textContent = todo.priority;
  applyPriorityStyles(todo.priority);

  checkboxEl.checked = !!todo.completed;
  titleEl.classList.toggle("completed", !!todo.completed);

  statusControl.value = todo.status;
  if (statusDisplay) {
    statusDisplay.textContent = todo.status;
  }

  const dueDate = new Date(todo.dueAt);
  dueTimeEl.setAttribute("datetime", dueDate.toISOString());
  dueTimeEl.textContent = formatDueAbsolute(dueDate);

  renderTags();
}

// ========== Live Updates ==========
function updateLive() {
  const now = new Date();
  const due = new Date(todo.dueAt);
  const isOverdue = due.getTime() < now.getTime() && !todo.completed && todo.status !== "Done";

  // Time remaining text
  const text = todo.completed || todo.status === "Done" ? "Completed" : formatDueRelative(now, due);
  timeRemainingEl.textContent = text;

  // Keep status display in sync (for backward compatibility)
  if (statusDisplay) {
    statusDisplay.textContent = todo.status;
  }

  // Overdue indicator
  if (isOverdue) {
    overdueIndicator.classList.add("visible");
    overdueIndicator.textContent = "🔴 ";
    overdueIndicator.setAttribute("aria-label", "Overdue");
  } else {
    overdueIndicator.classList.remove("visible");
    overdueIndicator.textContent = "";
  }

  // Visual state for time box
  timeBox.classList.toggle("overdue", isOverdue);
  timeBox.classList.toggle("on-track", !isOverdue);

  timeRemainingEl.classList.toggle("overdue", isOverdue);
  timeRemainingEl.classList.toggle("on-track", !isOverdue);

  // Keep due date in sync
  dueTimeEl.textContent = formatDueAbsolute(due);
}

// ========== Edit Mode ==========
function enterEditMode() {
  // Save snapshot to compare on cancel
  editSnapshot = JSON.parse(JSON.stringify(todo));

  // Populate form
  editTitleInput.value = todo.title;
  editDescInput.value = todo.description;
  editPrioritySelect.value = todo.priority;

  // Format date for datetime-local input
  const dueDate = new Date(todo.dueAt);
  const isoString = dueDate.toISOString();
  editDueDateInput.value = isoString.slice(0, 16);

  // Toggle views
  displayView.classList.add("hidden");
  displayView.hidden = true;
  editForm.removeAttribute("hidden");
  editForm.hidden = false;

  // Focus first input
  editTitleInput.focus();
}

function exitEditMode() {
  displayView.classList.remove("hidden");
  displayView.hidden = false;
  editForm.setAttribute("hidden", "");
  editForm.hidden = true;

  // Return focus to edit button
  editBtn.focus();
}

function saveEdit() {
  // Validation
  const title = editTitleInput.value.trim();
  const description = editDescInput.value.trim();
  const priority = editPrioritySelect.value;
  const dueDate = editDueDateInput.value;

  if (!title) {
    document.getElementById("titleError").textContent = "Title is required";
    document.getElementById("titleError").classList.add("visible");
    editTitleInput.focus();
    return;
  }

  // Clear errors
  document.getElementById("titleError").classList.remove("visible");
  document.getElementById("descError").classList.remove("visible");
  document.getElementById("priorityError").classList.remove("visible");
  document.getElementById("dueDateError").classList.remove("visible");

  // Update todo object
  todo.title = title;
  todo.description = description;
  todo.priority = priority;
  if (dueDate) {
    todo.dueAt = new Date(dueDate).toISOString();
  }

  // Re-render everything
  renderStatic();
  updateLive();
  exitEditMode();
}

function cancelEdit() {
  if (editSnapshot) {
    Object.assign(todo, editSnapshot);
  }
  exitEditMode();
}

// ========== Status Control ==========
function syncStatus() {
  if (todo.status === "Done") {
    checkboxEl.checked = true;
    todo.completed = true;
  } else if (todo.completed && checkboxEl.checked) {
    todo.status = "Pending";
  }

  updateLive();
}

// ========== Expand/Collapse ==========
function initExpandCollapse() {
  if (!expandToggle || !collapsibleSection) return;

  const isLong = todo.description.length > 150;
  if (!isLong) {
    expandToggle.classList.add("hidden");
  } else {
    expandToggle.classList.remove("hidden");
  }

  expandToggle.addEventListener("click", () => {
    const isExpanded = expandToggle.getAttribute("aria-expanded") === "true";
    expandToggle.setAttribute("aria-expanded", String(!isExpanded));

    if (!isExpanded) {
      collapsibleSection.removeAttribute("hidden");
      collapsibleSection.hidden = false;
      expandToggle.querySelector(".expand-text").textContent = "Show less";
    } else {
      collapsibleSection.setAttribute("hidden", "");
      collapsibleSection.hidden = true;
      expandToggle.querySelector(".expand-text").textContent = "Show more";
    }
  });
}

// ========== Event Listeners ==========
checkboxEl.addEventListener("change", () => {
  todo.completed = checkboxEl.checked;
  if (todo.completed) {
    todo.status = "Done";
    statusControl.value = "Done";
  } else {
    todo.status = "Pending";
    statusControl.value = "Pending";
  }
  if (statusDisplay) {
    statusDisplay.textContent = todo.status;
  }
  titleEl.classList.toggle("completed", !!todo.completed);
  updateLive();
});

statusControl.addEventListener("change", () => {
  todo.status = statusControl.value;
  if (statusDisplay) {
    statusDisplay.textContent = todo.status;
  }
  if (todo.status === "Done") {
    todo.completed = true;
    checkboxEl.checked = true;
  } else if (todo.status === "Pending") {
    todo.completed = false;
    checkboxEl.checked = false;
  }
  titleEl.classList.toggle("completed", !!todo.completed);
  updateLive();
});

editBtn.addEventListener("click", () => {
  enterEditMode();
});

saveBtn.addEventListener("click", (e) => {
  e.preventDefault();
  saveEdit();
});

cancelBtn.addEventListener("click", (e) => {
  e.preventDefault();
  cancelEdit();
});

// Allow Enter to save, Escape to cancel
editForm.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) {
    saveEdit();
  }
  if (e.key === "Escape") {
    cancelEdit();
  }
});

deleteBtn.addEventListener("click", () => {
  showDeleteConfirmation();
});

// ========== Delete Functionality ==========
function showDeleteConfirmation() {
  // Create dialog
  const dialog = document.createElement("div");
  dialog.className = "delete-dialog";
  dialog.innerHTML = `
    <div class="delete-dialog-content">
      <h2 class="delete-dialog-title">Delete Todo?</h2>
      <p class="delete-dialog-message">Are you sure you want to delete "${todo.title}"? This action cannot be undone.</p>
      <div class="delete-dialog-actions">
        <button class="delete-dialog-btn delete-dialog-cancel" id="cancelDeleteBtn">Cancel</button>
        <button class="delete-dialog-btn delete-dialog-confirm" id="confirmDeleteBtn">Delete</button>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);

  const cancelBtn = dialog.querySelector("#cancelDeleteBtn");
  const confirmBtn = dialog.querySelector("#confirmDeleteBtn");

  cancelBtn.addEventListener("click", () => {
    dialog.remove();
    deleteBtn.focus();
  });

  confirmBtn.addEventListener("click", () => {
    deleteTodo();
    dialog.remove();
  });

  // Close on Escape
  const handleEscape = (e) => {
    if (e.key === "Escape") {
      dialog.remove();
      deleteBtn.focus();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);

  // Focus confirm button for accessibility
  confirmBtn.focus();
}

function deleteTodo() {
  // Add deletion animation
  todoCard.classList.add("deleting");

  setTimeout(() => {
    // Reset todo data or handle deletion
    console.log("Todo deleted with id:", todo.id);
    // Optional: Uncomment next line to remove card from DOM
    // todoCard.remove();
  }, 300);
}

// ========== Initialization ==========
renderStatic();
updateLive();
initExpandCollapse();

// Update every 45 seconds
setInterval(updateLive, 45_000);