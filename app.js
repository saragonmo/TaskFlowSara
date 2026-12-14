// ==========================================================================
// DEFINICIÓN DE TIPOS JSDOC
// ==========================================================================

/**
 * Representa una tarea dentro de la aplicación TaskFlow.
 * @typedef {Object} Task
 * @property {string} id - Identificador único de la tarea.
 * @property {string} title - Descripción normalizada de la tarea.
 * @property {string} category - Categoría asignada a la tarea.
 * @property {boolean} completed - Indica si la tarea está completada.
 */

/**
 * Resultado de validar los datos de entrada de una tarea.
 * @typedef {Object} ValidationResult
 * @property {boolean} valid - Indica si todos los datos superaron la validación.
 * @property {string} normalizedTitle - Título limpio sin espacios sobrantes.
 * @property {string} category - Categoría evaluada.
 * @property {string|null} error - Mensaje descriptivo del error o null si es válida.
 */

/**
 * Resumen numérico del estado actual de las tareas.
 * @typedef {Object} TaskStats
 * @property {number} total - Número total de tareas registradas.
 * @property {number} pending - Número de tareas pendientes de completar.
 * @property {number} completed - Número de tareas completadas.
 */

// ==========================================================================
// 1. CONSTANTES DE CONFIGURACIÓN
// ==========================================================================

/** Clave utilizada para persistir las tareas en localStorage. */
const STORAGE_KEY = 'tasks';

/** Lista inmutable de categorías permitidas para las tareas. */
const VALID_CATEGORIES = Object.freeze([
  'General',
  'Estudios',
  'Trabajo',
  'Personal'
]);

/** Lista inmutable de filtros de estado permitidos. */
const VALID_FILTERS = Object.freeze(['all', 'pending', 'completed']);

/** Longitud mínima permitida para la descripción de una tarea. */
const TITLE_MIN_LENGTH = 3;

/** Longitud máxima permitida para la descripción de una tarea. */
const TITLE_MAX_LENGTH = 120;

// ==========================================================================
// 2. ESTADO DE LA APLICACIÓN Y REFERENCIAS AL DOM
// ==========================================================================

/** @type {Task[]} */
const tasks = [];

/** @type {'all'|'pending'|'completed'} */
let currentFilter = 'all';

/** @type {string} */
let currentSearchQuery = '';

/** @type {string} */
let currentCategoryFilter = 'all';

/** @type {string|null} */
let editingTaskId = null;

const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCategorySelect = document.getElementById('task-category');
const taskList = document.getElementById('task-list');
const taskTemplate = document.getElementById('task-item-template');
const filterSelect = document.getElementById('filter-select');
const searchInput = document.getElementById('search-input');
const filterCategorySelect = document.getElementById('filter-category');
const clearFiltersBtn = document.getElementById('clear-filters-btn');
const filterResultsStatus = document.getElementById('filter-results-status');

const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');
const pendingCounter = document.getElementById('pending-counter');

// ==========================================================================
// 3. CAPA DE VALIDACIÓN Y DOMINIO (FUNCIONES PURAS)
// ==========================================================================

/**
 * Elimina espacios al inicio y al final y colapsa múltiples espacios internos en uno solo.
 * @param {string} title - Texto original introducido para el título.
 * @returns {string} Título normalizado.
 */
function normalizeTitle(title) {
  if (typeof title !== 'string') {
    return '';
  }
  return title.trim().replace(/\s+/g, ' ');
}

/**
 * Genera un identificador único usando crypto.randomUUID() con respaldo seguro.
 * @returns {string} Identificador único generado para la tarea.
 */
function generateTaskId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, byte =>
      byte.toString(16).padStart(2, '0')
    ).join('');
    return `task-${hex}`;
  }

  return `task-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

/**
 * Valida el título, la categoría y la ausencia de duplicados respecto a las tareas existentes.
 * @param {string} title - Descripción de la tarea a validar.
 * @param {string} category - Categoría seleccionada.
 * @param {Task[]} [existingTasks=[]] - Lista actual de tareas para comprobar duplicados.
 * @returns {ValidationResult} Resultado detallado de la validación.
 */
function validateTaskInput(title, category, existingTasks = []) {
  const normalizedTitle = normalizeTitle(title);
  const safeCategory = typeof category === 'string' ? category.trim() : '';

  if (normalizedTitle.length === 0) {
    return {
      valid: false,
      normalizedTitle,
      category: safeCategory,
      error: 'La descripción de la tarea no puede estar vacía.'
    };
  }

  if (normalizedTitle.length < TITLE_MIN_LENGTH) {
    return {
      valid: false,
      normalizedTitle,
      category: safeCategory,
      error: `La descripción debe tener al menos ${TITLE_MIN_LENGTH} caracteres.`
    };
  }

  if (normalizedTitle.length > TITLE_MAX_LENGTH) {
    return {
      valid: false,
      normalizedTitle,
      category: safeCategory,
      error: `La descripción no puede superar los ${TITLE_MAX_LENGTH} caracteres.`
    };
  }

  if (!VALID_CATEGORIES.includes(safeCategory)) {
    return {
      valid: false,
      normalizedTitle,
      category: safeCategory,
      error: `La categoría debe ser una de las siguientes: ${VALID_CATEGORIES.join(', ')}.`
    };
  }

  const normalizedKey = normalizedTitle.toLowerCase();
  const isDuplicate =
    Array.isArray(existingTasks) &&
    existingTasks.some(
      task =>
        normalizeTitle(task.title).toLowerCase() === normalizedKey &&
        task.category === safeCategory
    );

  if (isDuplicate) {
    return {
      valid: false,
      normalizedTitle,
      category: safeCategory,
      error: 'Ya existe una tarea con esa misma descripción y categoría.'
    };
  }

  return {
    valid: true,
    normalizedTitle,
    category: safeCategory,
    error: null
  };
}

/**
 * Crea un nuevo objeto Task validado y normalizado.
 * @param {string} title - Descripción de la tarea.
 * @param {string} category - Categoría válida de la tarea.
 * @returns {Task} Nuevo objeto de tarea listo para almacenar.
 * @throws {Error} Si el título o la categoría no cumplen las reglas de dominio.
 */
function createTaskObject(title, category) {
  const normalizedTitle = normalizeTitle(title);
  const safeCategory = typeof category === 'string' ? category.trim() : '';

  if (
    normalizedTitle.length < TITLE_MIN_LENGTH ||
    normalizedTitle.length > TITLE_MAX_LENGTH
  ) {
    throw new Error(
      `Título inválido: debe tener entre ${TITLE_MIN_LENGTH} y ${TITLE_MAX_LENGTH} caracteres.`
    );
  }

  if (!VALID_CATEGORIES.includes(safeCategory)) {
    throw new Error(`Categoría inválida: "${safeCategory}".`);
  }

  return {
    id: generateTaskId(),
    title: normalizedTitle,
    category: safeCategory,
    completed: false
  };
}

/**
 * Filtra una lista de tareas según el filtro de estado indicado sin mutar el array original.
 * @param {Task[]} tasksList - Colección completa de tareas.
 * @param {string} filter - Filtro de estado ('all', 'pending' o 'completed').
 * @returns {Task[]} Nuevo arreglo con las tareas que cumplen el filtro.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function filterTasks(tasksList, filter) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError('Se esperaba un arreglo de tareas para filtrar.');
  }

  const activeFilter = VALID_FILTERS.includes(filter) ? filter : 'all';

  if (activeFilter === 'pending') {
    return tasksList.filter(task => !task.completed);
  }

  if (activeFilter === 'completed') {
    return tasksList.filter(task => task.completed);
  }

  return [...tasksList];
}

/**
 * Filtra las tareas de forma compuesta por búsqueda de texto, estado y categoría sin mutar el array original.
 * @param {Task[]} tasksList - Lista completa de tareas.
 * @param {Object} [criteria={}] - Criterios de filtrado compuesto.
 * @param {string} [criteria.searchQuery=''] - Texto de búsqueda para coincidencia parcial sobre el título.
 * @param {'all'|'pending'|'completed'} [criteria.status='all'] - Estado de completado seleccionado.
 * @param {'all'|'General'|'Estudios'|'Trabajo'|'Personal'} [criteria.category='all'] - Categoría seleccionada.
 * @returns {Task[]} Subconjunto filtrado sin mutar el array original.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function filterTasksAdvanced(
  tasksList,
  { searchQuery = '', status = 'all', category = 'all' } = {}
) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError('Se esperaba un arreglo de tareas para filtrar.');
  }

  const normalizedQuery =
    typeof searchQuery === 'string'
      ? searchQuery.trim().replace(/\s+/g, ' ').toLowerCase()
      : '';

  const activeStatus = VALID_FILTERS.includes(status) ? status : 'all';

  const safeCategory = typeof category === 'string' ? category.trim() : 'all';
  const activeCategory = VALID_CATEGORIES.includes(safeCategory)
    ? safeCategory
    : 'all';

  if (
    normalizedQuery === '' &&
    activeStatus === 'all' &&
    activeCategory === 'all'
  ) {
    return [...tasksList];
  }

  return tasksList.filter(task => {
    if (activeStatus === 'pending' && task.completed) {
      return false;
    }

    if (activeStatus === 'completed' && !task.completed) {
      return false;
    }

    if (activeCategory !== 'all' && task.category !== activeCategory) {
      return false;
    }

    if (normalizedQuery !== '') {
      const normalizedTaskTitle = normalizeTitle(task.title).toLowerCase();
      if (!normalizedTaskTitle.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}


/** Orden de prioridad establecido para ordenar las categorías de mayor a menor importancia. */
const PRIORIDAD_CATEGORIA = Object.freeze([
  'Trabajo',
  'Estudios',
  'Personal',
  'General'
]);

/**
 * Ordena una lista de tareas sin mutar el arreglo original aplicando tres criterios:
 * 1. Tareas pendientes antes que completadas.
 * 2. Prioridad de categoría según PRIORIDAD_CATEGORIA (las categorías no reconocidas van al final).
 * 3. Orden alfabético por título en español ignorando mayúsculas y tildes.
 * @param {Task[]} tasksList - Colección de tareas a ordenar.
 * @returns {Task[]} Nuevo arreglo con las tareas ordenadas.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function ordenarTareas(tasksList) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError('Se esperaba un arreglo de tareas para ordenar.');
  }

  return [...tasksList].sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    const indexA = PRIORIDAD_CATEGORIA.indexOf(a.category);
    const indexB = PRIORIDAD_CATEGORIA.indexOf(b.category);
    const prioA = indexA === -1 ? PRIORIDAD_CATEGORIA.length : indexA;
    const prioB = indexB === -1 ? PRIORIDAD_CATEGORIA.length : indexB;

    if (prioA !== prioB) {
      return prioA - prioB;
    }

    return a.title.localeCompare(b.title, 'es', { sensitivity: 'base' });
  });
}


/**
 * Actualiza el título y la categoría de una tarea existente tras validar las reglas de dominio.
 * @param {Task[]} tasksList - Lista actual de tareas.
 * @param {string} taskId - Identificador único de la tarea.
 * @param {Object} updates - Nuevos valores propuestos para la tarea.
 * @param {string} [updates.title] - Nuevo título propuesto.
 * @param {string} [updates.category] - Nueva categoría propuesta.
 * @returns {{ tasks: Task[], updated: boolean, error: string|null }} Resultado de la operación.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function editTask(tasksList, taskId, { title, category } = {}) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError('Se esperaba un arreglo de tareas para editar.');
  }

  const safeTaskId = typeof taskId === 'string' ? taskId.trim() : '';
  if (!safeTaskId) {
    return {
      tasks: tasksList,
      updated: false,
      error: 'Identificador de tarea inválido.'
    };
  }

  const existingTask = tasksList.find(task => task.id === safeTaskId);
  if (!existingTask) {
    return {
      tasks: tasksList,
      updated: false,
      error: 'No se encontró la tarea que intentas editar.'
    };
  }

  const rawTitle = title !== undefined ? title : existingTask.title;
  const cleanTitle = normalizeTitle(rawTitle);

  if (cleanTitle.length === 0) {
    return {
      tasks: tasksList,
      updated: false,
      error: 'La descripción de la tarea no puede estar vacía.'
    };
  }

  if (cleanTitle.length < TITLE_MIN_LENGTH) {
    return {
      tasks: tasksList,
      updated: false,
      error: `La descripción debe tener al menos ${TITLE_MIN_LENGTH} caracteres.`
    };
  }

  if (cleanTitle.length > TITLE_MAX_LENGTH) {
    return {
      tasks: tasksList,
      updated: false,
      error: `La descripción no puede superar los ${TITLE_MAX_LENGTH} caracteres.`
    };
  }

  const rawCategory =
    category !== undefined ? category : existingTask.category;
  const cleanCategory = typeof rawCategory === 'string' ? rawCategory.trim() : '';

  if (!VALID_CATEGORIES.includes(cleanCategory)) {
    return {
      tasks: tasksList,
      updated: false,
      error: `La categoría debe ser una de las siguientes: ${VALID_CATEGORIES.join(', ')}.`
    };
  }

  const normalizedKey = cleanTitle.toLowerCase();
  const isDuplicate = tasksList.some(task => {
    if (task.id === safeTaskId) {
      return false;
    }
    return (
      normalizeTitle(task.title).toLowerCase() === normalizedKey &&
      task.category === cleanCategory
    );
  });

  if (isDuplicate) {
    return {
      tasks: tasksList,
      updated: false,
      error: 'Ya existe otra tarea con esa misma descripción y categoría.'
    };
  }

  const updatedList = tasksList.map(task =>
    task.id === safeTaskId
      ? { ...task, title: cleanTitle, category: cleanCategory }
      : task
  );

  return {
    tasks: updatedList,
    updated: true,
    error: null
  };
}

/**
 * Calcula las estadísticas agregadas de la lista de tareas.
 * @param {Task[]} tasksList - Colección de tareas a contabilizar.
 * @returns {TaskStats} Contadores de tareas totales, pendientes y completadas.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function calculateStats(tasksList) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError(
      'Se esperaba un arreglo de tareas para calcular estadísticas.'
    );
  }

  const total = tasksList.length;
  const completed = tasksList.filter(task => task.completed).length;
  const pending = total - completed;

  return {
    total,
    pending,
    completed
  };
}

// ==========================================================================
// 4. CAPA DE PERSISTENCIA SEGURA
// ==========================================================================

/**
 * Verifica que un registro recuperado del almacenamiento cumpla el esquema esperado de Task.
 * @param {unknown} item - Elemento deserializado desde JSON.
 * @returns {boolean} True si el elemento cumple con el esquema válido.
 */
function isValidTaskSchema(item) {
  if (typeof item !== 'object' || item === null) {
    return false;
  }

  const hasValidId = typeof item.id === 'string' && item.id.trim().length > 0;
  const normalizedTitle = normalizeTitle(item.title);
  const hasValidTitle =
    typeof item.title === 'string' &&
    normalizedTitle.length >= TITLE_MIN_LENGTH &&
    normalizedTitle.length <= TITLE_MAX_LENGTH;
  const hasValidCategory =
    typeof item.category === 'string' &&
    VALID_CATEGORIES.includes(item.category);
  const hasValidCompleted = typeof item.completed === 'boolean';

  return hasValidId && hasValidTitle && hasValidCategory && hasValidCompleted;
}

/**
 * Carga y valida las tareas almacenadas en localStorage de forma segura.
 * @returns {Task[]} Arreglo de tareas válidas recuperadas o arreglo vacío si no existen o hay error.
 */
function loadTasksFromStorage() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) {
      return [];
    }

    const parsedData = JSON.parse(rawData);
    if (!Array.isArray(parsedData)) {
      console.warn(
        'Formato inesperado en localStorage: se esperaba una lista de tareas.'
      );
      return [];
    }

    return parsedData
      .filter(isValidTaskSchema)
      .map(item => ({
        id: item.id.trim(),
        title: normalizeTitle(item.title),
        category: item.category,
        completed: item.completed
      }));
  } catch (error) {
    console.error(
      'Error al leer o analizar las tareas almacenadas en localStorage:',
      error
    );
    return [];
  }
}

/**
 * Guarda la lista completa de tareas en localStorage con control de errores.
 * @param {Task[]} tasksList - Arreglo de tareas a persistir.
 * @returns {boolean} True si la operación se completó correctamente; false en caso de error.
 * @throws {TypeError} Si tasksList no es un arreglo.
 */
function saveTasksToStorage(tasksList) {
  if (!Array.isArray(tasksList)) {
    throw new TypeError('Se esperaba un arreglo de tareas para guardar.');
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasksList));
    return true;
  } catch (error) {
    console.error(
      'No se pudieron guardar las tareas: la cuota de localStorage está llena o el almacenamiento no está disponible.',
      error
    );
    return false;
  }
}

// ==========================================================================
// 5. CAPA DE RENDERIZADO DOM Y FEEDBACK ACCESIBLE
// ==========================================================================

/**
 * Obtiene o crea el contenedor accesible para mostrar errores de validación en el formulario.
 * @returns {HTMLParagraphElement|null} Elemento de mensaje de error o null si el input no existe.
 */
function getOrCreateFormErrorElement() {
  if (!taskTitleInput) {
    return null;
  }

  let errorElement = document.getElementById('task-form-error');
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = 'task-form-error';
    errorElement.setAttribute('role', 'alert');
    errorElement.setAttribute('aria-live', 'polite');
    errorElement.className = 'text-sm text-red-600 mt-1 hidden';
    taskTitleInput.insertAdjacentElement('afterend', errorElement);
  }

  return errorElement;
}

/**
 * Muestra un mensaje de error accesible en el formulario y devuelve el foco a #task-title.
 * @param {string} message - Mensaje de error a mostrar al usuario.
 * @returns {void}
 */
function showFormError(message) {
  const errorElement = getOrCreateFormErrorElement();
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
  }

  if (taskTitleInput) {
    taskTitleInput.setAttribute('aria-invalid', 'true');
    taskTitleInput.setAttribute('aria-describedby', 'task-form-error');
    taskTitleInput.classList.remove('border-gray-300', 'focus:ring-indigo-500');
    taskTitleInput.classList.add('border-red-500', 'focus:ring-red-500');
    taskTitleInput.focus();
  }
}

/**
 * Limpia el mensaje de error visual y los atributos de invalidez del formulario.
 * @returns {void}
 */
function clearFormError() {
  const errorElement = document.getElementById('task-form-error');
  if (errorElement) {
    errorElement.textContent = '';
    errorElement.classList.add('hidden');
  }

  if (taskTitleInput) {
    taskTitleInput.setAttribute('aria-invalid', 'false');
    taskTitleInput.removeAttribute('aria-describedby');
    taskTitleInput.classList.remove('border-red-500', 'focus:ring-red-500');
    taskTitleInput.classList.add('border-gray-300', 'focus:ring-indigo-500');
  }
}

/**
 * Construye el formulario inline accesible para editar el título y la categoría de una tarea.
 * @param {Task} task - Tarea actualmente en modo edición.
 * @returns {HTMLFormElement} Formulario inline listo para insertar dentro del elemento <li>.
 */
function createInlineEditForm(task) {
  const form = document.createElement('form');
  form.className = 'task-edit-form flex flex-col gap-2 w-full';
  form.noValidate = true;

  const controlsRow = document.createElement('div');
  controlsRow.className = 'flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.name = 'title';
  titleInput.value = task.title;
  titleInput.required = true;
  titleInput.className =
    'task-edit-title flex-1 p-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition';
  titleInput.setAttribute('aria-label', `Editar descripción de la tarea: ${task.title}`);
  titleInput.setAttribute('aria-invalid', 'false');

  const categorySelect = document.createElement('select');
  categorySelect.name = 'category';
  categorySelect.className =
    'task-edit-category p-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition';
  categorySelect.setAttribute('aria-label', `Editar categoría de la tarea: ${task.title}`);

  VALID_CATEGORIES.forEach(category => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    option.selected = category === task.category;
    categorySelect.appendChild(option);
  });

  const actionsGroup = document.createElement('div');
  actionsGroup.className = 'flex items-center gap-2 shrink-0';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.textContent = 'Guardar';
  saveBtn.className =
    'btn-save bg-indigo-600 text-white text-sm font-medium px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.className =
    'btn-cancel text-gray-600 hover:text-gray-800 text-sm font-medium px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors';

  actionsGroup.append(saveBtn, cancelBtn);
  controlsRow.append(titleInput, categorySelect, actionsGroup);

  const errorMessage = document.createElement('p');
  errorMessage.id = `task-edit-error-${task.id}`;
  errorMessage.className = 'task-edit-error text-sm text-red-600 hidden';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.setAttribute('aria-live', 'polite');

  form.append(controlsRow, errorMessage);
  return form;
}

/**
 * Muestra un mensaje de error accesible dentro del formulario de edición inline.
 * @param {HTMLElement} taskItem - Elemento <li> que contiene el formulario inline.
 * @param {string} message - Mensaje de error a mostrar.
 * @returns {void}
 */
function showInlineEditError(taskItem, message) {
  const titleInput = taskItem.querySelector('.task-edit-title');
  const errorElement = taskItem.querySelector('.task-edit-error');

  if (errorElement) {
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
  }

  if (titleInput instanceof HTMLInputElement) {
    titleInput.setAttribute('aria-invalid', 'true');
    if (errorElement && errorElement.id) {
      titleInput.setAttribute('aria-describedby', errorElement.id);
    }
    titleInput.classList.remove('border-gray-300', 'focus:ring-indigo-500');
    titleInput.classList.add('border-red-500', 'focus:ring-red-500');
    titleInput.focus();
  }
}

/**
 * Limpia el error visual y de accesibilidad en el formulario de edición inline.
 * @param {HTMLElement} taskItem - Elemento <li> que contiene el formulario inline.
 * @returns {void}
 */
function clearInlineEditError(taskItem) {
  const titleInput = taskItem.querySelector('.task-edit-title');
  const errorElement = taskItem.querySelector('.task-edit-error');

  if (errorElement) {
    errorElement.textContent = '';
    errorElement.classList.add('hidden');
  }

  if (titleInput instanceof HTMLInputElement) {
    titleInput.setAttribute('aria-invalid', 'false');
    titleInput.removeAttribute('aria-describedby');
    titleInput.classList.remove('border-red-500', 'focus:ring-red-500');
    titleInput.classList.add('border-gray-300', 'focus:ring-indigo-500');
  }
}

/**
 * Construye un nodo DOM de tarea clonando la plantilla HTML #task-item-template.
 * @param {Task} task - Tarea que se desea representar en el DOM.
 * @returns {DocumentFragment} Fragmento DOM listo para insertar en la lista.
 * @throws {Error} Si la plantilla o alguno de sus elementos internos requeridos no existe.
 */
function renderTaskNode(task) {
  if (!taskTemplate || !taskTemplate.content) {
    throw new Error('No se encontró la plantilla #task-item-template en el DOM.');
  }

  const clone = taskTemplate.content.cloneNode(true);
  const li = clone.querySelector('li');
  const checkbox = clone.querySelector('.task-checkbox');
  const label = clone.querySelector('.task-text');
  const badge = clone.querySelector('.task-badge');
  const btnEdit = clone.querySelector('.btn-edit');
  const btnDelete = clone.querySelector('.btn-delete');

  if (!li || !checkbox || !label || !badge || !btnEdit || !btnDelete) {
    throw new Error(
      'La plantilla #task-item-template no contiene todos los selectores esperados.'
    );
  }

  li.dataset.id = task.id;

  if (editingTaskId === task.id) {
    li.replaceChildren(createInlineEditForm(task));
    return clone;
  }

  const checkboxId = `task-${task.id}`;
  checkbox.id = checkboxId;
  checkbox.checked = task.completed;

  label.textContent = task.title;
  label.setAttribute('for', checkboxId);

  badge.textContent = task.category;
  btnEdit.setAttribute('aria-label', `Editar tarea: ${task.title}`);
  btnDelete.setAttribute('aria-label', `Eliminar tarea: ${task.title}`);

  if (task.completed) {
    label.classList.add('line-through', 'text-gray-400');
  }

  return clone;
}

/**
 * Devuelve el objeto de criterios de filtrado compuesto activos en la aplicación.
 * @returns {{ searchQuery: string, status: 'all'|'pending'|'completed', category: string }} Criterios actuales.
 */
function getActiveFilterCriteria() {
  return {
    searchQuery: currentSearchQuery,
    status: currentFilter,
    category: currentCategoryFilter
  };
}

/**
 * Indica si existe algún filtro de búsqueda, estado o categoría activo.
 * @param {{ searchQuery: string, status: string, category: string }} criteria - Criterios a evaluar.
 * @returns {boolean} True si hay al menos un filtro aplicado.
 */
function hasActiveFilters(criteria) {
  return (
    normalizeTitle(criteria.searchQuery) !== '' ||
    criteria.status !== 'all' ||
    criteria.category !== 'all'
  );
}

/**
 * Actualiza el contador accesible de resultados filtrados y el estado del botón de limpiar filtros.
 * @param {number} filteredCount - Cantidad de tareas visibles tras el filtrado.
 * @param {number} totalCount - Cantidad total de tareas registradas.
 * @param {{ searchQuery: string, status: string, category: string }} criteria - Criterios activos.
 * @returns {void}
 */
function renderFilterResultsStatus(filteredCount, totalCount, criteria) {
  const filtersApplied = hasActiveFilters(criteria);

  if (clearFiltersBtn) {
    clearFiltersBtn.disabled = !filtersApplied;
  }

  if (!filterResultsStatus) {
    return;
  }

  if (totalCount === 0) {
    filterResultsStatus.textContent = 'No hay tareas registradas.';
    return;
  }

  const taskNoun = totalCount === 1 ? 'tarea' : 'tareas';
  if (filtersApplied) {
    filterResultsStatus.textContent = `Mostrando ${filteredCount} de ${totalCount} ${taskNoun}.`;
  } else {
    filterResultsStatus.textContent = `Mostrando ${totalCount} ${taskNoun}.`;
  }
}

/**
 * Renderiza la lista de tareas filtradas usando DocumentFragment o un estado vacío descriptivo.
 * @param {Task[]} tasksList - Colección completa de tareas.
 * @param {string|{ searchQuery?: string, status?: 'all'|'pending'|'completed', category?: string }} [filterOrCriteria=getActiveFilterCriteria()] - Filtro simple o criterios compuestos.
 * @returns {void}
 */
function renderTaskList(
  tasksList,
  filterOrCriteria = getActiveFilterCriteria()
) {
  if (!taskList) {
    return;
  }

  const criteria =
    typeof filterOrCriteria === 'string'
      ? { searchQuery: '', status: filterOrCriteria, category: 'all' }
      : {
          searchQuery: filterOrCriteria.searchQuery ?? '',
          status: filterOrCriteria.status ?? 'all',
          category: filterOrCriteria.category ?? 'all'
        };

  const filteredTasks = ordenarTareas (filterTasksAdvanced(tasksList, criteria));
  renderFilterResultsStatus(filteredTasks.length, tasksList.length, criteria);
  taskList.replaceChildren();

  if (filteredTasks.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'py-6 text-center text-sm text-gray-500';

    if (tasksList.length === 0) {
      emptyItem.textContent =
        'No hay tareas todavía. Añade tu primera tarea desde el formulario.';
    } else if (hasActiveFilters(criteria)) {
      emptyItem.textContent =
        'No se encontraron tareas que coincidan con los filtros seleccionados.';
    } else {
      emptyItem.textContent = 'No se encontraron tareas para este filtro.';
    }

    taskList.appendChild(emptyItem);
    return;
  }

  const fragment = document.createDocumentFragment();
  filteredTasks.forEach(task => {
    fragment.appendChild(renderTaskNode(task));
  });

  taskList.appendChild(fragment);
}

/**
 * Actualiza los contadores del panel de estadísticas y el contador #pending-counter en el DOM.
 * @param {TaskStats} stats - Estadísticas calculadas de las tareas.
 * @returns {void}
 */
function renderStats(stats) {
  if (statTotal) statTotal.textContent = String(stats.total);
  if (statPending) statPending.textContent = String(stats.pending);
  if (statCompleted) statCompleted.textContent = String(stats.completed);
  if (pendingCounter) pendingCounter.textContent = String(stats.pending);
}

// ==========================================================================
// 6. COORDINACIÓN Y MANEJADORES DE EVENTOS
// ==========================================================================

/**
 * Centraliza la persistencia del estado y la actualización completa de la interfaz.
 * @param {boolean} [persist=true] - Indica si debe guardarse el estado en localStorage.
 * @returns {void}
 */
function syncAppState(persist = true) {
  if (persist) {
    saveTasksToStorage(tasks);
  }
  renderTaskList(tasks, getActiveFilterCriteria());
  renderStats(calculateStats(tasks));
}

/**
 * Sitúa el foco en el campo de texto de edición inline de la tarea indicada.
 * @param {string} taskId - Identificador de la tarea en edición.
 * @returns {void}
 */
function focusInlineEditInput(taskId) {
  if (!taskList) {
    return;
  }

  const targetInput = taskList.querySelector(
    `li[data-id="${CSS.escape(taskId)}"] .task-edit-title`
  );
  if (targetInput instanceof HTMLInputElement) {
    targetInput.focus();
    const length = targetInput.value.length;
    targetInput.setSelectionRange(length, length);
  }
}

/**
 * Devuelve el foco al botón Editar de la tarea indicada si sigue visible en el DOM.
 * @param {string} taskId - Identificador de la tarea.
 * @returns {void}
 */
function focusTaskEditButton(taskId) {
  if (!taskList) {
    return;
  }

  const editButton = taskList.querySelector(
    `li[data-id="${CSS.escape(taskId)}"] .btn-edit`
  );
  if (editButton instanceof HTMLButtonElement) {
    editButton.focus();
  }
}

/**
 * Maneja el envío del formulario validando los datos y creando una nueva tarea.
 * @param {SubmitEvent} event - Evento submit del formulario #task-form.
 * @returns {void}
 */
function handleFormSubmit(event) {
  event.preventDefault();

  if (!taskTitleInput || !taskCategorySelect) {
    return;
  }

  const validation = validateTaskInput(
    taskTitleInput.value,
    taskCategorySelect.value,
    tasks
  );

  if (!validation.valid) {
    showFormError(validation.error);
    return;
  }

  clearFormError();
  const newTask = createTaskObject(
    validation.normalizedTitle,
    validation.category
  );
  tasks.push(newTask);

  syncAppState();

  if (taskForm) {
    taskForm.reset();
  }
  taskTitleInput.focus();
}

/**
 * Maneja los clics delegados en la lista para editar, cancelar edición o eliminar tareas.
 * @param {MouseEvent} event - Evento click sobre #task-list.
 * @returns {void}
 */
function handleTaskListClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const taskItem = target.closest('li');
  const taskId = taskItem ? taskItem.dataset.id : null;
  if (!taskId) {
    return;
  }

  if (target.classList.contains('btn-edit')) {
    editingTaskId = taskId;
    renderTaskList(tasks, getActiveFilterCriteria());
    focusInlineEditInput(taskId);
    return;
  }

  if (target.classList.contains('btn-cancel')) {
    editingTaskId = null;
    renderTaskList(tasks, getActiveFilterCriteria());
    focusTaskEditButton(taskId);
    return;
  }

  if (!target.classList.contains('btn-delete')) {
    return;
  }

  const index = tasks.findIndex(task => task.id === taskId);
  if (index === -1) {
    return;
  }

  if (editingTaskId === taskId) {
    editingTaskId = null;
  }

  tasks.splice(index, 1);
  syncAppState();
}

/**
 * Maneja el envío del formulario de edición inline aplicando validación mediante editTask.
 * @param {SubmitEvent} event - Evento submit delegado sobre #task-list.
 * @returns {void}
 */
function handleTaskListSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.classList.contains('task-edit-form')) {
    return;
  }

  event.preventDefault();

  const taskItem = form.closest('li');
  const taskId = taskItem ? taskItem.dataset.id : null;
  if (!taskItem || !taskId) {
    return;
  }

  const titleInput = form.querySelector('.task-edit-title');
  const categorySelect = form.querySelector('.task-edit-category');

  if (
    !(titleInput instanceof HTMLInputElement) ||
    !(categorySelect instanceof HTMLSelectElement)
  ) {
    return;
  }

  const result = editTask(tasks, taskId, {
    title: titleInput.value,
    category: categorySelect.value
  });

  if (!result.updated) {
    showInlineEditError(taskItem, result.error);
    return;
  }

  tasks.splice(0, tasks.length, ...result.tasks);
  editingTaskId = null;
  syncAppState();
  focusTaskEditButton(taskId);
}

/**
 * Permite cancelar la edición inline pulsando Escape dentro del formulario de tarea.
 * @param {KeyboardEvent} event - Evento keydown delegado sobre #task-list.
 * @returns {void}
 */
function handleTaskListKeydown(event) {
  if (event.key !== 'Escape') {
    return;
  }

  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const editForm = target.closest('.task-edit-form');
  if (!editForm) {
    return;
  }

  const taskItem = editForm.closest('li');
  const taskId = taskItem ? taskItem.dataset.id : null;

  event.preventDefault();
  editingTaskId = null;
  renderTaskList(tasks, getActiveFilterCriteria());

  if (taskId) {
    focusTaskEditButton(taskId);
  }
}

/**
 * Limpia el error de edición inline cuando el usuario modifica el título o la categoría.
 * @param {Event} event - Evento input delegado sobre #task-list.
 * @returns {void}
 */
function handleTaskListInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (
    !target.classList.contains('task-edit-title') &&
    !target.classList.contains('task-edit-category')
  ) {
    return;
  }

  const taskItem = target.closest('li');
  if (taskItem) {
    clearInlineEditError(taskItem);
  }
}

/**
 * Maneja los cambios delegados en los checkboxes de la lista para marcar tareas como completadas.
 * @param {Event} event - Evento change sobre #task-list.
 * @returns {void}
 */
function handleTaskListChange(event) {
  const target = event.target;
  if (
    target instanceof HTMLSelectElement &&
    target.classList.contains('task-edit-category')
  ) {
    const taskItem = target.closest('li');
    if (taskItem) {
      clearInlineEditError(taskItem);
    }
    return;
  }

  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  if (!target.classList.contains('task-checkbox')) {
    return;
  }

  const taskItem = target.closest('li');
  const taskId = taskItem ? taskItem.dataset.id : null;
  if (!taskId) {
    return;
  }

  const task = tasks.find(t => t.id === taskId);
  if (!task) {
    return;
  }

  task.completed = target.checked;
  syncAppState();
}

/**
 * Maneja el cambio de filtro de estado y vuelve a renderizar la lista filtrada.
 * @param {Event} event - Evento change sobre #filter-select.
 * @returns {void}
 */
function handleFilterChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }

  currentFilter = VALID_FILTERS.includes(target.value) ? target.value : 'all';
  editingTaskId = null;
  renderTaskList(tasks, getActiveFilterCriteria());
}

/**
 * Maneja la búsqueda de texto en tiempo real y vuelve a renderizar la lista filtrada.
 * @param {Event} event - Evento input sobre #search-input.
 * @returns {void}
 */
function handleSearchInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  currentSearchQuery = target.value;
  editingTaskId = null;
  renderTaskList(tasks, getActiveFilterCriteria());
}

/**
 * Maneja el cambio de categoría en la barra de filtros y actualiza la lista visible.
 * @param {Event} event - Evento change sobre #filter-category.
 * @returns {void}
 */
function handleCategoryFilterChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }

  currentCategoryFilter = VALID_CATEGORIES.includes(target.value)
    ? target.value
    : 'all';
  editingTaskId = null;
  renderTaskList(tasks, getActiveFilterCriteria());
}

/**
 * Restablece todos los filtros activos (búsqueda, estado y categoría) a sus valores por defecto.
 * @returns {void}
 */
function handleClearFiltersClick() {
  currentSearchQuery = '';
  currentFilter = 'all';
  currentCategoryFilter = 'all';
  editingTaskId = null;

  if (searchInput) searchInput.value = '';
  if (filterSelect) filterSelect.value = 'all';
  if (filterCategorySelect) filterCategorySelect.value = 'all';

  renderTaskList(tasks, getActiveFilterCriteria());
  if (searchInput) {
    searchInput.focus();
  }
}

/**
 * Inicializa la aplicación cargando datos persistidos y registrando los escuchadores de eventos.
 * @returns {void}
 */
function initApp() {
  if (taskForm) {
    taskForm.noValidate = true;
    taskForm.addEventListener('submit', handleFormSubmit);
  }

  if (taskTitleInput) {
    taskTitleInput.addEventListener('input', clearFormError);
  }

  if (taskCategorySelect) {
    taskCategorySelect.addEventListener('change', clearFormError);
  }

  if (taskList) {
    taskList.addEventListener('click', handleTaskListClick);
    taskList.addEventListener('change', handleTaskListChange);
    taskList.addEventListener('submit', handleTaskListSubmit);
    taskList.addEventListener('keydown', handleTaskListKeydown);
    taskList.addEventListener('input', handleTaskListInput);
  }

  if (filterSelect) {
    if (VALID_FILTERS.includes(filterSelect.value)) {
      currentFilter = filterSelect.value;
    }
    filterSelect.addEventListener('change', handleFilterChange);
  }

  if (searchInput) {
    currentSearchQuery = searchInput.value;
    searchInput.addEventListener('input', handleSearchInput);
  }

  if (filterCategorySelect) {
    currentCategoryFilter = VALID_CATEGORIES.includes(filterCategorySelect.value)
      ? filterCategorySelect.value
      : 'all';
    filterCategorySelect.addEventListener('change', handleCategoryFilterChange);
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', handleClearFiltersClick);
  }

  const storedTasks = loadTasksFromStorage();
  tasks.splice(0, tasks.length, ...storedTasks);
  syncAppState(false);
}

document.addEventListener('DOMContentLoaded', initApp);


