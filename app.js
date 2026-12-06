// 1. Seleccionamos los elementos del HTML
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCategorySelect = document.getElementById('task-category');
const taskList = document.getElementById('task-list');
const taskTemplate = document.getElementById('task-item-template');

// Array de tareas en memoria
const tasks = [];

// 2. Función para clonar el <template> y pintar la tarea en el DOM
function renderTask(task) {
  const clone = taskTemplate.content.cloneNode(true);

  const li = clone.querySelector('li');
  const checkbox = clone.querySelector('.task-checkbox');
  const label = clone.querySelector('.task-text');
  const badge = clone.querySelector('.task-badge');

  // Asignación de datos e IDs
  li.dataset.id = task.id;
  checkbox.id = `task-${task.id}`;
  label.textContent = task.title;
  label.setAttribute('for', `task-${task.id}`);
  badge.textContent = task.category;

  taskList.appendChild(clone);
}

// 3. Escuchador del evento submit en el formulario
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
  renderTask(newTask);

  taskForm.reset();
});

// 4. Delegación de eventos para eliminar y marcar tareas como completadas
taskList.addEventListener('click', function(event) {
  
  // A) ELIMINAR TAREA
  if (event.target.classList.contains('btn-delete')) {
    const taskItem = event.target.closest('li');
    const taskId = taskItem.dataset.id;

    const index = tasks.findIndex(task => task.id === taskId);
    if (index !== -1) {
      tasks.splice(index, 1);
    }

    taskItem.remove();
    console.log('Tarea eliminada:', taskId);
  }

  // B) MARCAR / DESMARCAR CHECKBOX (Nuevo)
  if (event.target.classList.contains('task-checkbox')) {
    const taskItem = event.target.closest('li');
    const taskId = taskItem.dataset.id;
    const label = taskItem.querySelector('.task-text');

    // Buscamos la tarea en el Array en memoria
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
      // Invertimos el valor de 'completed' (true -> false o false -> true)
      task.completed = event.target.checked;

      // Cambiamos el estilo visual del texto
      if (task.completed) {
        label.classList.add('line-through', 'text-gray-400');
      } else {
        label.classList.remove('line-through', 'text-gray-400');
      }

      console.log('Estado actualizado de la tarea:', task);
    }
  }
});


