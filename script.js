const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const message = document.getElementById("message");

let tasks = [];

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Could not load tasks");
        }

        tasks = await response.json();
        displayTasks();
    } catch (error) {
        taskList.innerHTML =
            '<p class="empty-message">Unable to load tasks. Please refresh.</p>';
    }
}

function displayTasks() {
    const searchValue = searchInput.value.toLowerCase().trim();

    const filteredTasks = tasks.filter(task =>
        task.title.toLowerCase().includes(searchValue)
    );

    const completed = tasks.filter(task => task.completed === 1).length;
    const pending = tasks.length - completed;

    document.getElementById("totalTasks").textContent = tasks.length;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("taskCount").textContent =
        `${filteredTasks.length} tasks`;

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
        taskList.innerHTML =
            '<p class="empty-message">No tasks found. Add a new task!</p>';
        return;
    }

    filteredTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        if (task.completed === 1) {
            item.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed === 1;
        checkbox.setAttribute("aria-label", "Mark task as completed");

        checkbox.addEventListener("change", () => {
            updateTask(task.id, {
                completed: checkbox.checked ? 1 : 0
            });
        });

        const title = document.createElement("span");
        title.className = "task-title";
        title.textContent = task.title;

        const actions = document.createElement("div");
        actions.className = "actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editTask(task));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(editButton, deleteButton);
        item.append(checkbox, title, actions);
        taskList.appendChild(item);
    });
}

taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (!title) {
        showMessage("Please enter a task.", true);
        return;
    }

    try {
        const response = await fetch("/api/tasks", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ title: title })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not add task");
        }

        taskInput.value = "";
        showMessage("Task added successfully!");
        await loadTasks();

    } catch (error) {
        showMessage(error.message, true);
    }
});

async function updateTask(id, data) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not update task");
        }

        showMessage("Task updated successfully!");
        await loadTasks();

    } catch (error) {
        showMessage(error.message, true);
        await loadTasks();
    }
}

function editTask(task) {
    const newTitle = prompt("Edit your task:", task.title);

    if (newTitle === null) {
        return;
    }

    if (!newTitle.trim()) {
        showMessage("Task title cannot be empty.", true);
        return;
    }

    updateTask(task.id, { title: newTitle.trim() });
}

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not delete task");
        }

        showMessage("Task deleted successfully!");
        await loadTasks();

    } catch (error) {
        showMessage(error.message, true);
    }
}

searchInput.addEventListener("input", displayTasks);

function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#e05252" : "#278653";
}

loadTasks();