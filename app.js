// 1. Seleccionamos los elementos del HTML
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCategorySelect = document.getElementById('task-category');
const taskList = document.getElementById('task-list');
const taskTemplate = document.getElementById('task-item-template');
const filterSelect = document.getElementById('filter-select');

// Seleccionamos los 3 contadores del panel de estadísticas <--
const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');

// Estado global de la aplicación
const tasks = [];
let currentFilter = 'all';

// 2. Funciones de ayuda y localStorage
function saveTasksToLocalStorage() {
  try {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  } catch (error) {
    console.error(
      'No se pudieron guardar las tareas: la cuota de localStorage está llena o el almacenamiento no está disponible.',
      error
    );
  }
}

// Función actualizada para calcular y pintar las 3 estadísticas <--
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;

  if (statTotal) statTotal.textContent = total;
  if (statPending) statPending.textContent = pending;
  if (statCompleted) statCompleted.textContent = completed;
}

function renderFilteredTasks() {
  // Limpiamos la lista <ul> antes de volver a pintar
  taskList.innerHTML = '';

  // Filtramos el array según el filtro activo
  const filteredTasks = tasks.filter(task => {
    if (currentFilter === 'pending') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true; // 'all'
  });

  // Pintamos únicamente las tareas filtradas
  filteredTasks.forEach(task => renderTask(task));
}

function loadTasksFromLocalStorage() {
  const storedTasks = localStorage.getItem('tasks');
  if (storedTasks) {
    const parsedTasks = JSON.parse(storedTasks);
    tasks.length = 0;
    tasks.push(...parsedTasks);
  }
  renderFilteredTasks();
  updateStats(); // <--
}

// 3. Renderizar una tarea con la plantilla <template>
function renderTask(task) {
  const clone = taskTemplate.content.cloneNode(true);

  const li = clone.querySelector('li');
  const checkbox = clone.querySelector('.task-checkbox');
  const label = clone.querySelector('.task-text');
  const badge = clone.querySelector('.task-badge');
  const btnDelete = clone.querySelector('.btn-delete');

  li.dataset.id = task.id;
  checkbox.id = `task-${task.id}`;
  checkbox.checked = task.completed;

  label.textContent = task.title;
  label.setAttribute('for', `task-${task.id}`);
  badge.textContent = task.category;
  btnDelete.setAttribute('aria-label', `Eliminar tarea: ${task.title}`);

  if (task.completed) {
    label.classList.add('line-through', 'text-gray-400');
  }

  taskList.appendChild(clone);
}

// 4. Crear tarea (Formulario submit)
taskForm.addEventListener('submit', function(event) {
  event.preventDefault();

  const titleText = taskTitleInput.value.trim();
  const categoryValue = taskCategorySelect.value || 'General';

  if (titleText === '') return;

  const newTask = {
    id: Date.now().toString(),
    title: titleText,
    category: categoryValue,
    completed: false
  };

  tasks.push(newTask);
  saveTasksToLocalStorage();
  renderFilteredTasks();
  updateStats(); // <--

  taskForm.reset();
});

// 5. Delegación de eventos en la lista (Eliminar y Completar)
taskList.addEventListener('click', function(event) {
  // Eliminar
  if (event.target.classList.contains('btn-delete')) {
    const taskItem = event.target.closest('li');
    const taskId = taskItem.dataset.id;

    const index = tasks.findIndex(task => task.id === taskId);
    if (index !== -1) {
      tasks.splice(index, 1);
    }

    saveTasksToLocalStorage();
    renderFilteredTasks();
    updateStats(); // <--
  }

  // Completar / Desmarcar
  if (event.target.classList.contains('task-checkbox')) {
    const taskItem = event.target.closest('li');
    const taskId = taskItem.dataset.id;

    const task = tasks.find(t => t.id === taskId);

    if (task) {
      task.completed = event.target.checked;
      saveTasksToLocalStorage();
      renderFilteredTasks();
      updateStats(); // <--
    }
  }
});

// 6. Escuchador del evento 'change' en el select de filtro
if (filterSelect) {
  filterSelect.addEventListener('change', function(event) {
    currentFilter = event.target.value;
    renderFilteredTasks();
  });
}

// 7. Carga inicial
document.addEventListener('DOMContentLoaded', loadTasksFromLocalStorage);