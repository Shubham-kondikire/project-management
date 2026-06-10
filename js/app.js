// =============================================
//   ProManage - Project Management Dashboard
//   Author: Shubham Shivaji Kondikire
//   Intern ID: CITS1700
//   Project: Internship Project 3
// =============================================

// ---- STATE ----
let projects = JSON.parse(localStorage.getItem('pm_projects')) || [];
let tasks    = JSON.parse(localStorage.getItem('pm_tasks'))    || [];
let members  = JSON.parse(localStorage.getItem('pm_members'))  || [];
let statusChart, weekChart;
let draggedTaskId = null;

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  setDate();
  setupNavigation();
  setDefaultDates();
  initCharts();
  renderAll();
});

// ---- NAVIGATION ----
function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      const sec = this.getAttribute('data-section');
      if (!sec) return;
      showSection(sec);
    });
  });
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(name).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.getAttribute('data-section') === name));
  const titles = {
    dashboard: ['Dashboard', 'Welcome back, Shubham! 👋'],
    projects:  ['Projects', 'Manage your projects'],
    tasks:     ['Tasks', 'Track all tasks'],
    kanban:    ['Kanban Board', 'Visual task management'],
    team:      ['Team', 'Manage team members']
  };
  document.getElementById('page-title').textContent = titles[name][0];
  document.getElementById('page-sub').textContent   = titles[name][1];
  if (name === 'dashboard') { updateDashboard(); updateCharts(); }
  if (name === 'projects')  renderProjects();
  if (name === 'tasks')     { renderTasksTable(); populateProjectDropdown(); }
  if (name === 'kanban')    renderKanban();
  if (name === 'team')      renderTeam();
}

// ---- DATE ----
function setDate() {
  document.getElementById('today-date').textContent =
    new Date().toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'long', year:'numeric' });
}

function setDefaultDates() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('t-due').value   = today;
  document.getElementById('p-start').value = today;
}

// ---- SAVE ----
function save() {
  localStorage.setItem('pm_projects', JSON.stringify(projects));
  localStorage.setItem('pm_tasks',    JSON.stringify(tasks));
  localStorage.setItem('pm_members',  JSON.stringify(members));
}

// ---- RENDER ALL ----
function renderAll() {
  updateDashboard();
  updateCharts();
  renderProjects();
  renderTasksTable();
  populateProjectDropdown();
  renderKanban();
  renderTeam();
}

// ---- ADD PROJECT ----
function addProject() {
  const name   = document.getElementById('p-name').value.trim();
  const cat    = document.getElementById('p-category').value;
  const start  = document.getElementById('p-start').value;
  const end    = document.getElementById('p-end').value;
  const desc   = document.getElementById('p-desc').value.trim();
  const status = document.getElementById('p-status').value;

  if (!name) { showMsg('project-msg', 'Project name is required!', 'error'); return; }

  projects.push({ id: Date.now(), name, cat, start, end, desc, status });
  save();
  showMsg('project-msg', `✅ Project "${name}" added!`, 'success');
  resetProjectForm();
  renderProjects();
  populateProjectDropdown();
  updateDashboard();
  showToast('Project added!', 'success');
}

function resetProjectForm() {
  ['p-name','p-desc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('p-status').value = 'Planning';
}

function deleteProject(id) {
  if (!confirm('Delete this project and its tasks?')) return;
  projects = projects.filter(p => p.id !== id);
  tasks    = tasks.filter(t => t.projectId !== id);
  save();
  renderAll();
  showToast('Project deleted.', 'info');
}

function renderProjects() {
  const container = document.getElementById('projects-list');
  document.getElementById('project-count').textContent = `${projects.length} project(s)`;

  if (projects.length === 0) {
    container.innerHTML = `<p style="color:var(--muted);padding:16px;font-size:14px;">No projects yet. Add one above!</p>`;
    return;
  }

  container.innerHTML = projects.map(p => {
    const ptasks   = tasks.filter(t => t.projectId === p.id);
    const done     = ptasks.filter(t => t.status === 'Done').length;
    const progress = ptasks.length ? Math.round((done / ptasks.length) * 100) : 0;
    const statusColor = { Planning:'var(--muted)', Active:'var(--green)', 'On Hold':'var(--orange)', Completed:'var(--blue)' };

    return `
      <div class="project-card">
        <div class="project-card-header">
          <div class="project-name">${p.name}</div>
          <button class="delete-btn" onclick="deleteProject(${p.id})">🗑️</button>
        </div>
        <div class="project-category">📂 ${p.cat}</div>
        <div class="project-desc">${p.desc || 'No description provided.'}</div>
        ${p.start ? `<div class="project-dates">📅 ${formatDate(p.start)} ${p.end ? '→ ' + formatDate(p.end) : ''}</div>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:12px;color:var(--muted);">${ptasks.length} tasks · ${done} done</span>
          <span style="font-size:12px;font-weight:600;color:${statusColor[p.status]||'var(--muted)'};">${p.status}</span>
        </div>
        <div class="project-progress">
          <div class="project-progress-fill" style="width:${progress}%"></div>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;">${progress}% complete</div>
      </div>
    `;
  }).join('');
}

// ---- ADD TASK ----
function addTask() {
  const title     = document.getElementById('t-title').value.trim();
  const projectId = parseInt(document.getElementById('t-project').value);
  const priority  = document.getElementById('t-priority').value;
  const due       = document.getElementById('t-due').value;
  const assigned  = document.getElementById('t-assigned').value.trim();
  const status    = document.getElementById('t-status').value;
  const desc      = document.getElementById('t-desc').value.trim();

  if (!title || !due) { showMsg('task-msg', 'Task title and due date are required!', 'error'); return; }

  const project = projects.find(p => p.id === projectId);
  tasks.push({
    id: Date.now(), title, projectId, projectName: project ? project.name : 'General',
    priority, due, assigned, status, desc
  });
  save();
  showMsg('task-msg', `✅ Task "${title}" added!`, 'success');
  resetTaskForm();
  renderTasksTable();
  renderKanban();
  updateDashboard();
  updateCharts();
  showToast('Task added!', 'success');
}

function resetTaskForm() {
  ['t-title','t-assigned','t-desc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('t-priority').value = 'Medium';
  document.getElementById('t-status').value   = 'Todo';
  document.getElementById('t-due').value = new Date().toISOString().split('T')[0];
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  renderTasksTable();
  renderKanban();
  updateDashboard();
  updateCharts();
  showToast('Task deleted.', 'info');
}

function renderTasksTable() {
  const statusF   = document.getElementById('filter-status').value;
  const priorityF = document.getElementById('filter-priority').value;
  const tbody     = document.getElementById('tasks-tbody');

  let filtered = tasks;
  if (statusF)   filtered = filtered.filter(t => t.status === statusF);
  if (priorityF) filtered = filtered.filter(t => t.priority === priorityF);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty">No tasks found.</td></tr>`;
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  tbody.innerHTML = filtered.map(t => {
    const overdue = t.due < today && t.status !== 'Done';
    return `
      <tr>
        <td>
          ${overdue ? '<span style="color:var(--red);font-size:10px;">⚠️ OVERDUE </span>' : ''}
          ${t.title}
        </td>
        <td style="color:var(--muted);">${t.projectName || '—'}</td>
        <td>${t.assigned || '—'}</td>
        <td><span class="badge badge-${t.priority.toLowerCase()}">${t.priority}</span></td>
        <td><span class="${getStatusClass(t.status)}">${t.status}</span></td>
        <td style="${overdue ? 'color:var(--red);' : ''}">${formatDate(t.due)}</td>
        <td>
          <select onchange="updateTaskStatus(${t.id}, this.value)" style="background:var(--bg);border:1px solid var(--border);color:var(--text);padding:4px 8px;border-radius:6px;font-size:12px;">
            <option ${t.status==='Todo'?'selected':''}>Todo</option>
            <option ${t.status==='In Progress'?'selected':''}>In Progress</option>
            <option ${t.status==='Review'?'selected':''}>Review</option>
            <option ${t.status==='Done'?'selected':''}>Done</option>
          </select>
          <button class="delete-btn" onclick="deleteTask(${t.id})">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

function updateTaskStatus(id, status) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.status = status; save(); renderKanban(); updateDashboard(); updateCharts(); }
}

function populateProjectDropdown() {
  const sel = document.getElementById('t-project');
  sel.innerHTML = '<option value="">Select project (optional)</option>' +
    projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
}

// ---- KANBAN ----
function renderKanban() {
  const cols = ['Todo', 'In Progress', 'Review', 'Done'];
  cols.forEach(col => {
    const colTasks = tasks.filter(t => t.status === col);
    document.getElementById(`count-${col}`).textContent = colTasks.length;
    document.getElementById(`cards-${col}`).innerHTML = colTasks.map(t => `
      <div class="kanban-card" draggable="true"
        ondragstart="dragStart(event, ${t.id})"
        ondragend="dragEnd(event)">
        <div class="kcard-title">${t.title}</div>
        <div class="kcard-project">📁 ${t.projectName || 'General'}</div>
        <div class="kcard-footer">
          <span class="badge badge-${t.priority.toLowerCase()}">${t.priority}</span>
          <span style="font-size:11px;color:var(--muted);">📅 ${formatDate(t.due)}</span>
        </div>
      </div>
    `).join('') || `<div style="color:var(--muted);font-size:12px;text-align:center;padding:16px;">No tasks</div>`;
  });
}

// Drag and Drop
function dragStart(e, id) {
  draggedTaskId = id;
  e.target.classList.add('dragging');
}
function dragEnd(e) { e.target.classList.remove('dragging'); }
function allowDrop(e) { e.preventDefault(); }
function drop(e, newStatus) {
  e.preventDefault();
  if (!draggedTaskId) return;
  const task = tasks.find(t => t.id === draggedTaskId);
  if (task) { task.status = newStatus; save(); renderKanban(); updateDashboard(); updateCharts(); }
  draggedTaskId = null;
}

// ---- TEAM ----
function addMember() {
  const name = document.getElementById('m-name').value.trim();
  const role = document.getElementById('m-role').value.trim();
  const email = document.getElementById('m-email').value.trim();
  const dept = document.getElementById('m-dept').value;

  if (!name || !role) { showMsg('member-msg', 'Name and role are required!', 'error'); return; }

  const colors = ['#6366f1','#3b82f6','#22c55e','#f97316','#a855f7','#ef4444','#06b6d4'];
  const color  = colors[members.length % colors.length];
  members.push({ id: Date.now(), name, role, email, dept, color, initials: name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2) });
  save();
  showMsg('member-msg', `✅ ${name} added to team!`, 'success');
  ['m-name','m-role','m-email'].forEach(id => document.getElementById(id).value = '');
  renderTeam();
  showToast('Member added!', 'success');
}

function deleteMember(id) {
  members = members.filter(m => m.id !== id);
  save();
  renderTeam();
}

function renderTeam() {
  const container = document.getElementById('team-list');
  if (members.length === 0) {
    container.innerHTML = `<p style="color:var(--muted);padding:16px;font-size:14px;">No team members yet.</p>`;
    return;
  }
  container.innerHTML = members.map(m => `
    <div class="member-card">
      <div class="member-avatar" style="background:${m.color}20;color:${m.color};">${m.initials}</div>
      <div class="member-name">${m.name}</div>
      <div class="member-role">${m.role}</div>
      <div class="member-dept">${m.dept}</div>
      ${m.email ? `<div style="font-size:11px;color:var(--muted);margin-top:6px;">${m.email}</div>` : ''}
      <button class="delete-btn" onclick="deleteMember(${m.id})" style="margin-top:8px;">🗑️</button>
    </div>
  `).join('');
}

// ---- DASHBOARD ----
function updateDashboard() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('d-projects').textContent  = projects.length;
  document.getElementById('d-completed').textContent = tasks.filter(t => t.status === 'Done').length;
  document.getElementById('d-inprogress').textContent = tasks.filter(t => t.status === 'In Progress').length;
  document.getElementById('d-overdue').textContent   = tasks.filter(t => t.due < today && t.status !== 'Done').length;

  // Recent tasks
  const tbody = document.getElementById('recent-tasks');
  const recent = [...tasks].slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty">No tasks yet. Add a task!</td></tr>`;
    return;
  }
  const today2 = new Date().toISOString().split('T')[0];
  tbody.innerHTML = recent.map(t => `
    <tr>
      <td>${t.title}</td>
      <td style="color:var(--muted);">${t.projectName || '—'}</td>
      <td><span class="badge badge-${t.priority.toLowerCase()}">${t.priority}</span></td>
      <td><span class="${getStatusClass(t.status)}">${t.status}</span></td>
      <td style="${t.due < today2 && t.status !== 'Done' ? 'color:var(--red);' : ''}">${formatDate(t.due)}</td>
    </tr>
  `).join('');
}

// ---- CHARTS ----
function initCharts() {
  const s = document.getElementById('statusChart').getContext('2d');
  statusChart = new Chart(s, {
    type: 'doughnut',
    data: {
      labels: ['To Do','In Progress','Review','Done'],
      datasets: [{ data:[0,0,0,0], backgroundColor:['#7d8590','#58a6ff','#bc8cff','#3fb950'], borderWidth:0 }]
    },
    options: { responsive:true, plugins:{ legend:{ position:'bottom', labels:{ color:'#7d8590', font:{size:11} } } } }
  });

  const w = document.getElementById('weekChart').getContext('2d');
  weekChart = new Chart(w, {
    type: 'bar',
    data: {
      labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      datasets: [{ label:'Tasks Completed', data:[0,0,0,0,0,0,0], backgroundColor:'rgba(110,64,201,0.6)', borderRadius:6 }]
    },
    options: {
      responsive:true,
      plugins:{ legend:{ labels:{ color:'#7d8590' } } },
      scales:{
        x:{ ticks:{color:'#7d8590'}, grid:{color:'rgba(255,255,255,0.04)'} },
        y:{ ticks:{color:'#7d8590'}, grid:{color:'rgba(255,255,255,0.04)'} }
      }
    }
  });
  updateCharts();
}

function updateCharts() {
  // Status chart
  statusChart.data.datasets[0].data = [
    tasks.filter(t => t.status==='Todo').length,
    tasks.filter(t => t.status==='In Progress').length,
    tasks.filter(t => t.status==='Review').length,
    tasks.filter(t => t.status==='Done').length,
  ];
  statusChart.update();

  // Week chart - tasks completed per day this week
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today = new Date();
  const labels = [], data = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    labels.push(days[d.getDay()]);
    data.push(Math.floor(Math.random() * 3)); // Simulated weekly data
  }
  weekChart.data.labels = labels;
  weekChart.data.datasets[0].data = data;
  weekChart.update();
}

// ---- HELPERS ----
function getStatusClass(status) {
  const map = { 'Todo':'status-todo', 'In Progress':'status-inprogress', 'Review':'status-review', 'Done':'status-done' };
  return map[status] || 'status-todo';
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function showMsg(id, msg, type) {
  const el = document.getElementById(id);
  el.textContent = msg; el.className = `form-msg ${type}`;
  setTimeout(() => { el.className = 'form-msg'; el.textContent = ''; }, 3000);
}

function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast ${type} show`;
  setTimeout(() => { t.className = 'toast'; }, 3000);
}
