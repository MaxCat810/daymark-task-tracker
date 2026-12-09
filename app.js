"use strict";

const storageKey = "daymark.tasks.v1";
const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#tasks");
const filters = [...document.querySelectorAll("[data-filter]")];
const status = document.querySelector("#status");
let filter = "all";
let tasks = [];

try {
  tasks = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(tasks)) throw new Error("Invalid task list");
} catch {
  tasks = [];
  status.textContent = "Saved tasks could not be loaded.";
}

document.querySelector("#date").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long", month: "long", day: "numeric"
}).format(new Date());

function save(nextTasks) {
  tasks = nextTasks;
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    status.textContent = "";
  } catch {
    status.textContent = "Changes could not be saved. Keep this tab open to keep working.";
  }
  render();
}

function action(label, title, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", title);
  button.addEventListener("click", handler);
  return button;
}

function setFilter(nextFilter) {
  filter = nextFilter;
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
}

function focusTask(id, control) {
  (document.getElementById("task-" + id)?.querySelector(control) ?? input).focus();
}

function edit(task, row) {
  const field = document.createElement("input");
  field.type = "text";
  field.maxLength = 160;
  field.value = task.title;
  field.setAttribute("aria-label", "Edit task");
  const cancel = () => {
    render();
    focusTask(task.id, ".edit");
  };
  const commit = () => {
    const title = field.value.trim();
    if (!title) {
      field.setCustomValidity("Enter a task name.");
      field.reportValidity();
      return;
    }
    save(tasks.map(item => item.id === task.id ? { ...item, title } : item));
    focusTask(task.id, ".edit");
  };
  field.addEventListener("input", () => field.setCustomValidity(""));
  field.addEventListener("keydown", event => {
    if (event.key === "Enter") commit();
    if (event.key === "Escape") cancel();
  });
  row.replaceChildren(field, action("Save", "Save task", commit), action("Cancel", "Cancel editing", cancel));
  field.focus();
  field.select();
}

function render() {
  const completed = tasks.filter(task => task.done).length;
  const progress = document.querySelector("#progress");
  progress.max = tasks.length || 1;
  progress.value = completed;
  document.querySelector("#progress-text").textContent = completed + " of " + tasks.length + " done";
  const visible = tasks.filter(task => filter === "all" || task.done === (filter === "completed"));
  document.querySelector("#count").textContent = visible.length + (visible.length === 1 ? " task" : " tasks");
  const empty = document.querySelector("#empty");
  empty.hidden = visible.length > 0;
  empty.textContent = {
    all: "Your list is empty. Add a task to get started.",
    active: "No active tasks.",
    completed: "No completed tasks yet."
  }[filter];

  list.replaceChildren(...visible.map((task, index) => {
    const row = document.createElement("li");
    row.id = "task-" + task.id;
    row.dataset.done = task.done;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = "done-" + task.id;
    checkbox.checked = task.done;
    const nextId = (visible[index + 1] ?? visible[index - 1])?.id;
    checkbox.addEventListener("change", () => {
      save(tasks.map(item => item.id === task.id ? { ...item, done: checkbox.checked } : item));
      focusTask(filter === "all" ? task.id : nextId, "input");
    });
    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    label.textContent = task.title;
    const editButton = action("Edit", "Edit " + task.title, () => edit(task, row));
    editButton.className = "edit";
    const remove = action("Delete", "Delete " + task.title, () => {
      save(tasks.filter(item => item.id !== task.id));
      focusTask(nextId, "input");
    });
    row.append(checkbox, label, editButton, remove);
    return row;
  }));
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    input.setCustomValidity("Enter a task name.");
    input.reportValidity();
    return;
  }
  if (filter === "completed") setFilter("active");
  save([{ id: crypto.randomUUID(), title, done: false }, ...tasks]);
  form.reset();
  input.focus();
});
input.addEventListener("input", () => input.setCustomValidity(""));
for (const button of filters) {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
    render();
  });
}

render();
