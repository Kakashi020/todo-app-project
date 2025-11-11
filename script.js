// public/script.js
document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const taskForm = document.getElementById('add-task-form');
    const taskInput = document.getElementById('task-input');
    const categoryInput = document.getElementById('category-input');
    const categoryColorInput = document.getElementById('category-color-input');
    const dueDateInput = document.getElementById('due-date-input');
    const priorityInput = document.getElementById('priority-input');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const dateTimeContainer = document.getElementById('date-time-container');
    const themeToggle = document.getElementById('theme-toggle');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const sortSelect = document.getElementById('sort-select');

    // Edit Modal Elements
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-task-form');
    const editTaskId = document.getElementById('edit-task-id');
    const editTaskTitle = document.getElementById('edit-task-title');
    const editCategory = document.getElementById('edit-category');
    const editCategoryColor = document.getElementById('edit-category-color');
    const editDueDate = document.getElementById('edit-due-date');
    const editPriority = document.getElementById('edit-priority');
    const cancelEditBtn = document.getElementById('cancel-edit');

    // Confirm Modal Elements
    const confirmModal = document.getElementById('confirm-modal');
    const confirmBtn = document.getElementById('confirm-modal-confirm-btn');
    const cancelConfirmBtn = document.getElementById('confirm-modal-cancel-btn');

    const API_BASE_URL = 'https://todo-app-project-gbfi.onrender.com/api/tasks';
    let taskToDeleteId = null;
    let activeTimers = []; // Holds all active countdown timers

    // --- State for Filters and Sorting ---
    let state = {
        filter: 'all', // 'all', 'active', 'completed'
        sortBy: 'createdAt', // 'createdAt', 'dueDate', 'priority'
    };

    // --- Core Functions ---
    const fetchTasks = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}?status=${state.filter}&sortBy=${state.sortBy}`);
            const tasks = await response.json();
            renderTasks(tasks);
        } catch (error) {
            console.error('Error fetching tasks:', error);
        }
    };

    const renderTasks = (tasks) => {
        taskList.innerHTML = '';
        emptyState.classList.toggle('hidden', tasks.length > 0);
        activeTimers = []; // Clear active timers before re-rendering

        tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.status}`; // e.g., 'task-item completed', 'task-item overdue'
            li.style.setProperty('--task-category-color', task.categoryColor);
            li.dataset.id = task._id;

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'complete-checkbox';
            checkbox.checked = task.status === 'completed';
            checkbox.addEventListener('change', () => {
                const newStatus = task.status === 'active' ? 'completed' : 'active';
                toggleTaskStatus(task._id, newStatus);
            });
            if (task.status === 'overdue') {
                checkbox.disabled = true;
            }

            const contentDiv = document.createElement('div');
            contentDiv.className = 'task-content';

            const headerDiv = document.createElement('div');
            headerDiv.className = 'task-header';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'task-title';
            titleSpan.textContent = task.title;

            const categorySpan = document.createElement('span');
            categorySpan.className = 'task-category';
            categorySpan.textContent = task.category || 'General';

            headerDiv.appendChild(titleSpan);
            headerDiv.appendChild(categorySpan);
            contentDiv.appendChild(headerDiv);

            if (task.dueDate) {
                const dueDateSpan = document.createElement('div');
                dueDateSpan.className = 'task-due-date';

                if (task.status === 'overdue') {
                    dueDateSpan.textContent = `Overdue: ${new Date(task.dueDate).toLocaleDateString()}`;
                } else if (task.status === 'completed') {
                    dueDateSpan.textContent = `Completed: ${new Date(task.dueDate).toLocaleDateString()}`;
                } else if (task.status === 'active') {
                    const dueDate = new Date(task.dueDate);
                    dueDateSpan.textContent = `Due: ${dueDate.toLocaleDateString()}`;

                    const countdownSpan = document.createElement('span');
                    countdownSpan.className = 'task-countdown';
                    countdownSpan.style.marginLeft = '10px';
                    dueDateSpan.appendChild(countdownSpan);

                    activeTimers.push({
                        element: countdownSpan,
                        dueDate: dueDate,
                        taskId: task._id
                    });
                }
                contentDiv.appendChild(dueDateSpan);
            }

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'task-actions';

            const editButton = document.createElement('button');
            editButton.className = 'action-btn edit-btn';
            editButton.innerHTML = '<i class="fas fa-pencil-alt"></i>';
            editButton.addEventListener('click', () => openEditModal(task));

            const deleteButton = document.createElement('button');
            deleteButton.className = 'action-btn delete-btn';
            deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
            deleteButton.addEventListener('click', () => openConfirmModal(task._id));

            actionsDiv.appendChild(editButton);
            actionsDiv.appendChild(deleteButton);

            li.appendChild(checkbox);
            li.appendChild(contentDiv);
            li.appendChild(actionsDiv);
            taskList.appendChild(li);
        });

        updateCountdownTimers(); // Initial call to update timers
    };

    // --- Countdown Timer Function ---
    const updateCountdownTimers = () => {
        const now = new Date().getTime();
        let needsRefetch = false;

        activeTimers.forEach(timer => {
            const distance = timer.dueDate.getTime() - now;

            if (distance < 0) {
                timer.element.textContent = "Overdue!";
                timer.element.style.color = 'var(--danger-color)';
                needsRefetch = true;
            } else {
                const days = Math.floor(distance / (1000 * 60 * 60 * 24));
                const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((distance % (1000 * 60)) / 1000);

                let output = "(";
                if (days > 0) output += `${days}d `;
                if (hours > 0 || days > 0) output += `${hours}h `;
                output += `${minutes}m ${seconds}s`;
                output += ")";

                timer.element.textContent = output;
                timer.element.style.color = 'var(--subtle-text)';
            }
        });

        if (needsRefetch) {
            activeTimers = activeTimers.filter(timer => (timer.dueDate.getTime() - now) > 0);
            fetchTasks(); // Refetch to update UI with "overdue" status
        }
    };

    // --- API Calls ---
    const addTask = async (e) => {
        e.preventDefault();
        const title = taskInput.value.trim();
        if (!title) return;

        const newTask = {
            title,
            category: categoryInput.value.trim() || 'General',
            categoryColor: categoryColorInput.value,
            dueDate: dueDateInput.value || null,
            priority: priorityInput.value,
        };
        await apiCall(API_BASE_URL, 'POST', newTask);
        taskForm.reset();
        categoryColorInput.value = '#6c757d';
        priorityInput.value = 'Medium';
    };

    const editTask = async (e) => {
        e.preventDefault();
        const id = editTaskId.value;
        const updatedTask = {
            title: editTaskTitle.value.trim(),
            category: editCategory.value.trim(),
            categoryColor: editCategoryColor.value,
            dueDate: editDueDate.value || null,
            priority: editPriority.value,
        };
        await apiCall(`${API_BASE_URL}/${id}`, 'PUT', updatedTask);
        closeEditModal();
    };

    const toggleTaskStatus = async (id, status) => {
        await apiCall(`${API_BASE_URL}/${id}`, 'PUT', { status });
    };

    const deleteTask = async (id) => {
        await apiCall(`${API_BASE_URL}/${id}`, 'DELETE');
    };

    // Generic API call helper
    async function apiCall(url, method, body = null) {
        try {
            const options = {
                method,
                headers: body ? { 'Content-Type': 'application/json' } : {},
            };
            if (body) {
                options.body = JSON.stringify(body);
            }
            await fetch(url, options);
            fetchTasks(); // Refetch all tasks to update UI
        } catch (error) {
            console.error(`Error with ${method} request:`, error);
        }
    }

    // --- Modal Logic ---
    const openEditModal = (task) => {
        editTaskId.value = task._id;
        editTaskTitle.value = task.title;
        editCategory.value = task.category;
        editCategoryColor.value = task.categoryColor;
        editDueDate.value = task.dueDate ? task.dueDate.split('T')[0] : '';
        editPriority.value = task.priority;
        editModal.classList.remove('hidden');
    };
    const closeEditModal = () => editModal.classList.add('hidden');

    const openConfirmModal = (id) => {
        taskToDeleteId = id;
        confirmModal.classList.remove('hidden');
    };
    const closeConfirmModal = () => {
        taskToDeleteId = null;
        confirmModal.classList.add('hidden');
    };

    const handleConfirmDelete = () => {
        if (taskToDeleteId) {
            deleteTask(taskToDeleteId);
            closeConfirmModal();
        }
    };

    // --- Theme Management ---
    const applyTheme = (theme) => {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            themeToggle.checked = true;
        } else {
            document.body.classList.remove('dark-theme');
            themeToggle.checked = false;
        }
    };

    const toggleTheme = () => {
        const newTheme = document.body.classList.contains('dark-theme') ? 'light' : 'dark';
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
    };

    // --- Event Listeners and Initializers ---
    taskForm.addEventListener('submit', addTask);
    editForm.addEventListener('submit', editTask);
    cancelEditBtn.addEventListener('click', closeEditModal);

    confirmBtn.addEventListener('click', handleConfirmDelete);
    cancelConfirmBtn.addEventListener('click', closeConfirmModal);

    themeToggle.addEventListener('change', toggleTheme);

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            state.filter = button.dataset.filter;
            fetchTasks();
        });
    });

    sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        fetchTasks();
    });

    const updateDateTime = () => {
        const now = new Date();
        const options = { weekday: 'long', month: 'long', day: 'numeric' };
        dateTimeContainer.textContent = `${now.toLocaleDateString('en-US', options)} | ${now.toLocaleTimeString('en-US')}`;
    };

    // --- Initial Setup ---
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);

    updateDateTime();
    setInterval(updateDateTime, 1000); // Updates the clock
    setInterval(updateCountdownTimers, 1000); // Updates the countdowns

    fetchTasks(); // Initial fetch on page load

});
