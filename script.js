/* CareerTrack – vanilla JS job application tracker. All data lives in LocalStorage. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];
const KEYS = { apps: 'ct_apps', act: 'ct_activity', theme: 'ct_theme', seeded: 'ct_seeded' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const fmtDate = s => { const d = new Date(s + 'T00:00:00'); return isNaN(d) ? '–' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
const fmtTime = s => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const badge = s => `<span class="badge b-${s}">${s}</span>`;

/* ---------- storage (safe against missing / corrupt data) ---------- */
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) ? (Array.isArray(v) ? v : d) : (v ?? d); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Could not save data. Storage may be full or blocked.', true); } };
let idSeq = 0;
const newId = () => `${Date.now().toString(36)}${(idSeq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const sane = a => a && typeof a === 'object' && a.company && STATUSES.includes(a.status);
let apps = load(KEYS.apps, []).filter(sane);
let activity = load(KEYS.act, []);
// Ensure unique IDs
{ const seen = new Set(); apps.forEach(a => { if (!a.id || seen.has(a.id)) a.id = newId(); seen.add(a.id); }); }
const persist = () => { save(KEYS.apps, apps); save(KEYS.act, activity); };

function log(text, company) {
  activity.unshift({ id: newId(), text, company: company || '', at: new Date().toISOString() });
  activity = activity.slice(0, 200);
}
function seedDemo() {
  if (localStorage.getItem(KEYS.seeded)) return;
  const d = (company, role, location, type, ago, salary, status, notes) => ({ id: newId(), company, role, location, type, date: daysAgo(ago), salary, link: '', status, notes, demo: true, createdAt: new Date().toISOString() });
  apps = [d('Northwind Labs', 'Frontend Developer', 'Bengaluru', 'Full-time', 2, '₹14 LPA', 'Applied', 'Referred by a former colleague.'),
    d('Brightwave', 'UI Engineer', 'Remote', 'Remote', 9, '$70k', 'Interview', 'Technical round on Friday.'),
    d('Kestrel Systems', 'Web Developer Intern', 'Chennai', 'Internship', 20, '₹25k/month', 'Selected', 'Offer letter received.'),
    d('Orbit Analytics', 'JavaScript Developer', 'Hyderabad', 'Full-time', 35, '₹10 LPA', 'Rejected', 'Position was filled internally.'),
    d('Lumen Studio', 'React Developer', 'Mumbai', 'Part-time', 50, '₹6 LPA', 'Interview', '')];
  log('Demo applications loaded'); persist(); save(KEYS.seeded, true);
}

/* ---------- UI helpers ---------- */
function toast(msg, isErr) {
  const t = document.createElement('div'); t.className = 'toast' + (isErr ? ' error' : ''); t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 3200);
}
function confirmBox(title, msg, yes) {
  $('#cTitle').textContent = title; $('#cMsg').textContent = msg;
  const dlg = $('#confirmDlg'); dlg.showModal();
  $('#cYes').onclick = () => { dlg.close(); yes(); };
  $('#cNo').onclick = () => dlg.close();
}
const emptyState = (title, msg) => `<div class="empty"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-brief"/></svg><h3>${title}</h3><p>${msg}</p></div>`;
function animateNumber(el, to) {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (reduce || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  (function step(t) { const p = Math.min(1, (t - t0) / 600); el.textContent = Math.round(from + (to - from) * p); if (p < 1) requestAnimationFrame(step); })(t0);
}
const countBy = () => { const c = { Applied: 0, Interview: 0, Selected: 0, Rejected: 0 }; apps.forEach(a => c[a.status]++); return c; };
const pct = (n, t) => t ? Math.round(n / t * 1000) / 10 : 0;
function growBars(root = document) { requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]', root).forEach(e => { e.style.width = e.dataset.w + '%'; }))); $$('[data-h]', root).forEach(e => requestAnimationFrame(() => requestAnimationFrame(() => { e.style.height = e.dataset.h + '%'; }))); }

/* ---------- navigation ---------- */
let currentView = 'dashboard';
function showView(v) {
  currentView = v;
  $$('.view').forEach(s => { s.hidden = s.id !== 'view-' + v; });
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  window.scrollTo(0, 0); render();
}

/* ---------- renderers ---------- */
function renderDashboard() {
  $('#today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const c = countBy();
  const cards = [['Total Applications', apps.length, 'i-brief', 'var(--surface2)', 'var(--accent)'], ['Applied', c.Applied, 'i-send', 'var(--applied-bg)', 'var(--applied)'], ['Interview', c.Interview, 'i-users', 'var(--interview-bg)', 'var(--interview)'], ['Selected', c.Selected, 'i-check', 'var(--selected-bg)', 'var(--selected)'], ['Rejected', c.Rejected, 'i-x', 'var(--rejected-bg)', 'var(--rejected)']];
  const box = $('#stats');
  if (!box.children.length) box.innerHTML = cards.map(([l, , i, bg, fg]) => `<div class="card stat"><div class="ico" style="background:${bg};color:${fg}"><svg class="ic"><use href="#${i}"/></svg></div><strong>0</strong><span>${l}</span></div>`).join('');
  $$('.stat strong', box).forEach((el, i) => animateNumber(el, cards[i][1]));

  const recent = [...apps].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  $('#recentApps').innerHTML = recent.length ? recent.map(a => `<div class="mini"><div><strong>${esc(a.company)}</strong><small>${esc(a.role)} · ${fmtDate(a.date)}</small></div>${badge(a.status)}</div>`).join('')
    : emptyState('No applications yet', 'Add your first application to start tracking.');
  $('#overview').innerHTML = apps.length
    ? `<div class="stack">${STATUSES.map(s => `<i class="c-${s}" data-w="${pct(c[s], apps.length)}"></i>`).join('')}</div><div class="legend">${STATUSES.map(s => `<div><span class="dot c-${s}"></span>${s}<b>${c[s]} (${pct(c[s], apps.length)}%)</b></div>`).join('')}</div>`
    : emptyState('Nothing to chart', 'Your status breakdown will appear here.');
  $('#recentActivity').innerHTML = activityHtml(5); growBars($('#view-dashboard'));
}
function activityHtml(limit) {
  const list = activity.slice(0, limit);
  return list.length ? list.map(a => `<div class="mini"><div><strong>${esc(a.text)}</strong>${a.company ? `<small>${esc(a.company)}</small>` : ''}</div><small>${fmtTime(a.at)}</small></div>`).join('')
    : emptyState('No activity yet', 'Actions you take will be listed here.');
}
function filteredApps() {
  const q = $('#q').value.trim().toLowerCase(), st = $('#fStatus').value, ty = $('#fType').value, dr = +$('#fDate').value, so = $('#fSort').value;
  const cutoff = dr ? daysAgo(dr) : '';
  const list = apps.filter(a => (!q || [a.company, a.role, a.location].some(x => (x || '').toLowerCase().includes(q))) && (!st || a.status === st) && (!ty || a.type === ty) && (!cutoff || a.date >= cutoff));
  const cmp = { new: (a, b) => b.date.localeCompare(a.date), old: (a, b) => a.date.localeCompare(b.date), az: (a, b) => a.company.localeCompare(b.company), za: (a, b) => b.company.localeCompare(a.company) }[so];
  return list.sort(cmp);
}
function renderApplications() {
  const list = filteredApps(), box = $('#appList');
  if (!apps.length) { box.innerHTML = `<div class="card">${emptyState('No applications yet', 'Click “Add Application” to log your first job.')}</div>`; return; }
  if (!list.length) { box.innerHTML = `<div class="card">${emptyState('No matching applications', 'Try changing your search, filters or sorting.')}</div>`; return; }
  box.innerHTML = `<div class="card tw"><table><thead><tr><th>Company</th><th>Position</th><th>Location</th><th>Date</th><th>Type</th><th>Salary</th><th>Status</th><th>Actions</th></tr></thead><tbody>${list.map(a => `<tr>
    <td data-label="Company"><strong>${esc(a.company)}</strong></td><td data-label="Position">${esc(a.role)}</td><td data-label="Location">${esc(a.location)}</td>
    <td data-label="Date">${fmtDate(a.date)}</td><td data-label="Type">${esc(a.type)}</td><td data-label="Salary">${esc(a.salary) || '–'}</td>
    <td data-label="Status"><select class="badge b-${a.status}" data-status="${a.id}" aria-label="Change status for ${esc(a.company)}">${STATUSES.map(s => `<option ${s === a.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
    <td class="acts"><button class="ghost sm" data-act="view" data-id="${a.id}">View</button><button class="ghost sm" data-act="edit" data-id="${a.id}">Edit</button><button class="ghost sm danger" data-act="del" data-id="${a.id}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
}
function renderAnalytics() {
  const box = $('#analytics'), n = apps.length;
  if (!n) { box.innerHTML = `<div class="card">${emptyState('No data to analyse', 'Add applications and your analytics will be calculated automatically.')}</div>`; return; }
  const c = countBy();
  const progressed = c.Interview + c.Selected; // applications that reached the interview stage or beyond
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push({ key: iso(d).slice(0, 7), label: d.toLocaleDateString(undefined, { month: 'short' }), n: 0 }); }
  apps.forEach(a => { const m = months.find(x => x.key === a.date.slice(0, 7)); if (m) m.n++; });
  const max = Math.max(1, ...months.map(m => m.n));
  box.innerHTML = `<div class="kpis">
    <div class="card"><span class="muted">Total applications</span><strong>${n}</strong></div>
    <div class="card"><span class="muted">Interview conversion</span><strong>${pct(progressed, n)}%</strong></div>
    <div class="card"><span class="muted">Selection rate</span><strong>${pct(c.Selected, n)}%</strong></div>
    <div class="card"><span class="muted">Rejection rate</span><strong>${pct(c.Rejected, n)}%</strong></div></div>
    <div class="two-col"><div class="card"><h2>Status distribution</h2>${STATUSES.map(s => `<div class="bar-row"><span>${s}</span><div class="track"><i class="c-${s}" data-w="${pct(c[s], n)}"></i></div><b>${c[s]} · ${pct(c[s], n)}%</b></div>`).join('')}</div>
    <div class="card"><h2>Applications over the last 6 months</h2><div class="cols">${months.map(m => `<div class="col" title="${m.n}"><small>${m.n}</small><i data-h="${m.n ? Math.max(6, m.n / max * 80) : 0}"></i><small>${m.label}</small></div>`).join('')}</div></div></div>
    <p class="muted" style="margin-top:12px">Interview conversion counts applications currently at Interview or Selected.</p>`;
  growBars(box);
}
function render() {
  $('#clearDemoBtn').hidden = !apps.some(a => a.demo);
  ({ dashboard: renderDashboard, applications: renderApplications, analytics: renderAnalytics, activity: () => { $('#fullActivity').innerHTML = activityHtml(200); } })[currentView]();
}

/* ---------- add / edit ---------- */
const F = { company: '#fCompany', role: '#fRole', location: '#fLocation', type: '#fJobType', date: '#fAppDate', salary: '#fSalary', link: '#fLink', status: '#fStat', notes: '#fNotes' };
function openForm(id) {
  const a = apps.find(x => x.id === id);
  $('#appForm').reset(); $$('.err').forEach(e => { e.textContent = ''; }); $$('input.bad').forEach(i => i.classList.remove('bad'));
  $('#formTitle').textContent = a ? 'Edit Application' : 'Add Application';
  $('#fId').value = a ? a.id : '';
  for (const k in F) $(F[k]).value = a ? (a[k] ?? '') : (k === 'date' ? iso(new Date()) : $(F[k]).value);
  $('#formDlg').showModal(); $('#fCompany').focus();
}
function validUrl(v) { try { const u = new URL(v); return /^https?:$/.test(u.protocol); } catch { return false; } }
function validate() {
  const rules = [['company', v => v.trim() ? '' : 'Company name is required.'], ['role', v => v.trim() ? '' : 'Job role is required.'], ['location', v => v.trim() ? '' : 'Location is required.'],
    ['date', v => v ? '' : 'Application date is required.'], ['link', v => !v.trim() || validUrl(v.trim()) ? '' : 'Enter a full link starting with http:// or https://']];
  let ok = true, first = null;
  rules.forEach(([k, fn]) => { const el = $(F[k]), msg = fn(el.value); el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', !!msg); el.parentElement.querySelector('.err').textContent = msg; if (msg) { ok = false; first = first || el; } });
  if (first) first.focus(); return ok;
}
$('#appForm').addEventListener('submit', e => {
  e.preventDefault(); if (!validate()) return;
  const data = {}; for (const k in F) data[k] = $(F[k]).value.trim();
  const id = $('#fId').value, existing = apps.find(a => a.id === id);
  if (existing) {
    const oldStatus = existing.status; Object.assign(existing, data); existing.demo = false;
    log(oldStatus !== data.status ? `Status changed from ${oldStatus} to ${data.status}` : 'Application updated', data.company); toast('Application updated.');
  } else { apps.push({ id: newId(), ...data, createdAt: new Date().toISOString() }); log('New application added', data.company); toast('Application added successfully.'); }
  persist(); $('#formDlg').close(); render();
});

/* ---------- details, status, delete ---------- */
function openDetails(id) {
  const a = apps.find(x => x.id === id); if (!a) return;
  $('#detailBody').innerHTML = `<div class="between"><h2 id="dTitle">${esc(a.company)}</h2><button class="icon-btn" data-close aria-label="Close">✕</button></div>
    <p class="muted">${esc(a.role)}</p>
    <dl class="dl"><div><dt>Location</dt><dd>${esc(a.location)}</dd></div><div><dt>Job type</dt><dd>${esc(a.type)}</dd></div><div><dt>Salary</dt><dd>${esc(a.salary) || '–'}</dd></div><div><dt>Application date</dt><dd>${fmtDate(a.date)}</dd></div>
    <div><dt>Status</dt><dd><select class="badge b-${a.status}" data-status="${a.id}" aria-label="Change status">${STATUSES.map(s => `<option ${s === a.status ? 'selected' : ''}>${s}</option>`).join('')}</select></dd></div>
    <div><dt>Job link</dt><dd>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.link)}</a>` : '–'}</dd></div>
    <div class="full"><dt>Notes</dt><dd>${esc(a.notes) || 'No notes added.'}</dd></div></dl>
    <div class="row end"><button class="ghost" data-act="edit" data-id="${a.id}">Edit</button><button class="primary danger-bg" data-act="del" data-id="${a.id}">Delete</button></div>`;
  $('#detailDlg').showModal();
}
function changeStatus(id, status) {
  const a = apps.find(x => x.id === id); if (!a || a.status === status || !STATUSES.includes(status)) return;
  log(`Status changed from ${a.status} to ${status}`, a.company); a.status = status; persist(); render(); toast(`Status updated to ${status}.`);
}
function deleteApp(id) {
  const a = apps.find(x => x.id === id); if (!a) return;
  confirmBox('Delete application?', `This will permanently remove ${a.company} – ${a.role}.`, () => {
    apps = apps.filter(x => x.id !== id); log('Application deleted', a.company); persist(); $('#detailDlg').close(); render(); toast('Application deleted.');
  });
}

/* ---------- export / reset / theme ---------- */
function exportCsv() {
  if (!apps.length) return toast('There is nothing to export yet.', true);
  const cols = [['Company', 'company'], ['Role', 'role'], ['Location', 'location'], ['Job Type', 'type'], ['Application Date', 'date'], ['Salary', 'salary'], ['Status', 'status'], ['Link', 'link'], ['Notes', 'notes']];
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.map(c => cell(c[0])).join(','), ...apps.map(a => cols.map(c => cell(a[c[1]])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const l = Object.assign(document.createElement('a'), { href: url, download: `careertrack-${iso(new Date())}.csv` });
  document.body.append(l); l.click(); l.remove(); URL.revokeObjectURL(url); toast('CSV exported.');
}
function setTheme(t) {
  document.documentElement.dataset.theme = t; save(KEYS.theme, t);
  $('#themeBtn').setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.view) return showView(t.dataset.view);
  if (t.hasAttribute('data-close')) return t.closest('dialog').close();
  const { act, id } = t.dataset;
  if (act === 'view') openDetails(id);
  else if (act === 'edit') { $('#detailDlg').close(); openForm(id); }
  else if (act === 'del') deleteApp(id);
});
document.addEventListener('change', e => { if (e.target.dataset.status) changeStatus(e.target.dataset.status, e.target.value); });
['q', 'fStatus', 'fType', 'fDate', 'fSort'].forEach(id => $('#' + id).addEventListener(id === 'q' ? 'input' : 'change', renderApplications));
$('#addBtn').onclick = () => openForm();
$('#exportBtn').onclick = exportCsv;
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#clearDemoBtn').onclick = () => confirmBox('Clear demo data?', 'Only the sample applications will be removed. Your own entries stay.', () => { apps = apps.filter(a => !a.demo); log('Demo applications cleared'); persist(); render(); toast('Demo data cleared.'); });
$('#resetBtn').onclick = () => confirmBox('Reset all data?', 'This deletes every application and all activity. This cannot be undone.', () => { apps = []; activity = []; persist(); save(KEYS.seeded, true); render(); toast('All data has been reset.'); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- init ---------- */
setTheme(load(KEYS.theme, null) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
seedDemo(); render();
})();
