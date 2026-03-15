'use strict';

// ── State ──────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'claude_todos';
const THEME_KEY   = 'claude_todo_theme';

let todos  = load(STORAGE_KEY, []);
let filter = 'all';
let editingId = null;

// ── Persistence ────────────────────────────────────────────────────────────
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ── Model helpers ──────────────────────────────────────────────────────────
function createTodo(text, priority = 'normal') {
  return { id: Date.now(), text, priority, completed: false, createdAt: Date.now() };
}

function addTodo(text, priority) {
  if (!text.trim()) return;
  todos.unshift(createTodo(text.trim(), priority));
  save(STORAGE_KEY, todos);
  render();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) { todo.completed = !todo.completed; }
  save(STORAGE_KEY, todos);
  render();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  if (editingId === id) editingId = null;
  save(STORAGE_KEY, todos);
  render();
}

function updateTodo(id, text) {
  const todo = todos.find(t => t.id === id);
  if (todo && text.trim()) todo.text = text.trim();
  editingId = null;
  save(STORAGE_KEY, todos);
  render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  save(STORAGE_KEY, todos);
  render();
}

// ── Filtered view ──────────────────────────────────────────────────────────
function filteredTodos() {
  if (filter === 'active')    return todos.filter(t => !t.completed);
  if (filter === 'completed') return todos.filter(t => t.completed);
  return todos;
}

// ── Render ─────────────────────────────────────────────────────────────────
const list       = document.getElementById('todoList');
const emptyState = document.getElementById('emptyState');
const footer     = document.getElementById('footer');
const countEl    = document.getElementById('todoCount');

function render() {
  const items = filteredTodos();

  // empty state
  emptyState.hidden = items.length > 0;

  // footer
  const active    = todos.filter(t => !t.completed).length;
  const completed = todos.filter(t =>  t.completed).length;
  footer.hidden = todos.length === 0;
  countEl.textContent = `残り ${active} 件`;
  document.getElementById('clearCompleted').style.visibility =
    completed > 0 ? 'visible' : 'hidden';

  // list
  list.innerHTML = '';
  items.forEach(todo => list.appendChild(createItem(todo)));
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '');
  li.dataset.id = todo.id;

  // checkbox
  const check = document.createElement('input');
  check.type      = 'checkbox';
  check.className = 'todo-check';
  check.checked   = todo.completed;
  check.setAttribute('aria-label', '完了切替');
  check.addEventListener('change', () => toggleTodo(todo.id));

  // priority dot
  const dot = document.createElement('span');
  dot.className = `priority-dot ${todo.priority}`;
  dot.title = { high: '高優先度', normal: '通常', low: '低優先度' }[todo.priority];

  // text or edit input
  let textNode;
  if (editingId === todo.id) {
    textNode = document.createElement('input');
    textNode.type      = 'text';
    textNode.className = 'todo-edit-input';
    textNode.value     = todo.text;
    textNode.maxLength = 200;
    textNode.addEventListener('keydown', e => {
      if (e.key === 'Enter')  { e.preventDefault(); updateTodo(todo.id, textNode.value); }
      if (e.key === 'Escape') { editingId = null; render(); }
    });
    textNode.addEventListener('blur', () => updateTodo(todo.id, textNode.value));
    // focus after render
    setTimeout(() => { textNode.focus(); textNode.select(); }, 0);
  } else {
    textNode = document.createElement('span');
    textNode.className = 'todo-text';
    textNode.textContent = todo.text;
    textNode.addEventListener('dblclick', () => { editingId = todo.id; render(); });
    textNode.title = 'ダブルクリックで編集';
  }

  // actions
  const actions = document.createElement('div');
  actions.className = 'todo-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'icon-btn edit-btn';
  editBtn.innerHTML = '✏️';
  editBtn.title     = '編集';
  editBtn.setAttribute('aria-label', '編集');
  editBtn.addEventListener('click', () => {
    editingId = editingId === todo.id ? null : todo.id;
    render();
  });

  const delBtn = document.createElement('button');
  delBtn.className = 'icon-btn delete-btn';
  delBtn.innerHTML = '🗑';
  delBtn.title     = '削除';
  delBtn.setAttribute('aria-label', '削除');
  delBtn.addEventListener('click', () => {
    li.style.animation = 'none';
    li.style.transition = 'opacity .15s, transform .15s';
    li.style.opacity = '0';
    li.style.transform = 'translateX(16px)';
    setTimeout(() => deleteTodo(todo.id), 150);
  });

  actions.append(editBtn, delBtn);
  li.append(check, dot, textNode, actions);
  return li;
}

// ── Events ─────────────────────────────────────────────────────────────────
document.getElementById('inputForm').addEventListener('submit', e => {
  e.preventDefault();
  const input    = document.getElementById('todoInput');
  const priority = document.getElementById('prioritySelect').value;
  addTodo(input.value, priority);
  input.value = '';
  input.focus();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    editingId = null;
    render();
  });
});

document.getElementById('clearCompleted').addEventListener('click', clearCompleted);

// ── Theme ──────────────────────────────────────────────────────────────────
const themeToggle = document.getElementById('themeToggle');
let darkMode = load(THEME_KEY, false);

function applyTheme() {
  document.documentElement.dataset.theme = darkMode ? 'dark' : '';
  themeToggle.textContent = darkMode ? '🌙' : '☀️';
}

themeToggle.addEventListener('click', () => {
  darkMode = !darkMode;
  save(THEME_KEY, darkMode);
  applyTheme();
});

// ── Init ───────────────────────────────────────────────────────────────────
applyTheme();
render();
