const STORAGE_USERS        = 'dental_users';
const STORAGE_CURRENT      = 'dental_current_user';
const STORAGE_APPOINTMENTS = 'dental_appointments';

const services = [
    { id: 1, name: "Tooth Extraction", minPrice: 1000, description: "Safe and painless tooth extraction.", price: "₱1,000 - ₱15,000", icon: "fas fa-tooth" },
    { id: 2, name: "Root Canal Treatment", minPrice: 5000, description: "Advanced endodontic treatment.", price: "₱5,000 - ₱8,000", icon: "fas fa-tree" },
    { id: 3, name: "Teeth Whitening", minPrice: 10000, description: "Professional teeth whitening service.", price: "₱10,000 - ₱25,000", icon: "fas fa-star" },
    { id: 4, name: "Crown and Bridges", minPrice: 3000, description: "Custom-made crowns and bridges.", price: "₱3,000 - ₱25,000", icon: "fas fa-crown" },
    { id: 5, name: "Complete Denture", minPrice: 12000, description: "High-quality custom-fitted dentures.", price: "₱12,000 - ₱60,000", icon: "fas fa-teeth-open" },
    { id: 6, name: "Veneers", minPrice: 4000, description: "Thin shells for a perfect smile.", price: "₱4,000 - ₱20,000", icon: "fas fa-gem" },
    { id: 7, name: "Braces", minPrice: 5000, description: "Orthodontic treatment.", price: "₱5,000 - ₱10,000", icon: "fas fa-cogs" },
    { id: 8, name: "Orthodontic Adjustment", minPrice: 750, description: "Regular adjustments for braces.", price: "₱750 - ₱1,350", icon: "fas fa-wrench" }
];

const SERVICE_PRICES = {};
services.forEach(s => SERVICE_PRICES[s.name] = s.minPrice);

function calculateTotal(selectedServiceNames) {
    if (!selectedServiceNames || !Array.isArray(selectedServiceNames)) return 0;
    return selectedServiceNames.reduce((sum, name) => sum + (SERVICE_PRICES[name] || 0), 0);
}

function getCurrentUser()    { return JSON.parse(localStorage.getItem(STORAGE_CURRENT)) || null; }
function getAppointments()   { return JSON.parse(localStorage.getItem(STORAGE_APPOINTMENTS)) || []; }
function saveAppointments(a) { localStorage.setItem(STORAGE_APPOINTMENTS, JSON.stringify(a)); }
function getSavedUsers()     { return JSON.parse(localStorage.getItem(STORAGE_USERS)) || []; }

function showToast(msg, type) {
    let t = document.getElementById('toastMsg');
    if (!t) { t = document.createElement('div'); t.id = 'toastMsg'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast-msg show' + (type === 'error' ? ' toast-error' : '');
    setTimeout(() => t.className = 'toast-msg', 3000);
}

function parseSlotDateTime(dateStr, timeStr) {
    const base = new Date(dateStr + 'T00:00:00');
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return base;
    let h = parseInt(match[1]);
    const m = parseInt(match[2]);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    base.setHours(h, m, 0, 0);
    return base;
}

function autoMarkDone() {
    const appointments = getAppointments();
    const now = new Date();
    let changed = false;
    appointments.forEach(a => {
        // Only confirmed appointments become done automatically
        if (a.status === 'confirmed') {
            const slotEnd = parseSlotDateTime(a.date, a.time);
            slotEnd.setMinutes(slotEnd.getMinutes() + 30);
            if (now > slotEnd) { a.status = 'done'; changed = true; }
        }
    });
    if (changed) saveAppointments(appointments);
}

document.addEventListener('DOMContentLoaded', function() {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') { window.location.href = 'index.html'; return; }
    autoMarkDone();
    initAdminPage();
    // sidebar toggle
    document.getElementById('sidebarToggle')?.addEventListener('click', () => {
        document.body.classList.toggle('collapsed');
        // adjust layout immediately
        setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 120);
    });
    // tooth icon toggle (click the tooth to collapse/expand sidebar)
    document.getElementById('toothToggleBtn')?.addEventListener('click', () => {
        document.body.classList.toggle('collapsed');
        setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 120);
    });
    document.getElementById('adminLogoutBtn')?.addEventListener('click', () => {
        localStorage.removeItem(STORAGE_CURRENT);
        window.location.href = 'index.html';
    });
    document.getElementById('filterStatus')?.addEventListener('change', renderAppointments);
    document.getElementById('filterDate')?.addEventListener('input', renderAppointments);
    document.getElementById('searchPatient')?.addEventListener('input', renderAppointments);
});

function initAdminPage() { renderStats(); renderAppointments(); renderPatients(); }

function renderStats() {
    const all = getAppointments();
    const pending = all.filter(a => a.status === 'pending').length;
    const confirmed = all.filter(a => a.status === 'confirmed').length;
    const done = all.filter(a => a.status === 'done').length;
    const cancelled = all.filter(a => a.status === 'cancelled').length;
    setText('statTotal', all.length); setText('statPending', pending); setText('statConfirmed', confirmed); setText('statDone', done); setText('statCancelled', cancelled);
    const today = new Date().toISOString().split('T')[0];
    setText('statToday', all.filter(a => a.date === today && a.status !== 'cancelled').length);
    setText('tabCountAppts', all.length); setText('tabCountPatients', countUniquePatients(all));
}

function countUniquePatients(appointments) {
    const keys = new Set();
    appointments.forEach(a => keys.add((a.patientName + '_' + (a.patientPhone || '')).toLowerCase().trim()));
    return keys.size;
}

function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

function renderAppointments() {
    const tbody = document.getElementById('appointmentsTableBody');
    const emptyState = document.getElementById('appointmentsEmpty');
    if (!tbody) return;
    
    let appointments = getAppointments();
    const statusFilter = document.getElementById('filterStatus')?.value || '';
    const dateFilter   = document.getElementById('filterDate')?.value   || '';
    const searchFilter = (document.getElementById('searchPatient')?.value || '').toLowerCase();
    
    if (statusFilter) appointments = appointments.filter(a => a.status === statusFilter);
    if (dateFilter) appointments = appointments.filter(a => a.date === dateFilter);
    if (searchFilter) appointments = appointments.filter(a => a.patientName.toLowerCase().includes(searchFilter) || (a.patientPhone || '').includes(searchFilter));
    
    appointments.sort((a, b) => parseSlotDateTime(a.date, a.time) - parseSlotDateTime(b.date, b.time));
    
    tbody.innerHTML = '';
    if (appointments.length === 0) { if (emptyState) emptyState.style.display = 'block'; return; }
    if (emptyState) emptyState.style.display = 'none';
    
    const now = new Date();
    appointments.forEach(appt => {
        // FIXED: Kinukuha ang 'total' mula sa data, kung wala, k-calculate ito (backward compatibility)
      
        
        const dateObj = new Date(appt.date + 'T00:00:00');
        const formatted = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const bookedDate = new Date(appt.bookedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const statusClass = { pending: 'badge-pending', confirmed: 'badge-confirmed', done: 'badge-done', cancelled: 'badge-cancelled' }[appt.status] || '';
        const slotEnd = parseSlotDateTime(appt.date, appt.time);
        slotEnd.setMinutes(slotEnd.getMinutes() + 30);
      const isLocked = false; 
        const cleanTime = appt.time.replace(/Open|Taken/gi, '').trim();

        // build services cell: single badge or a select with optgroup when multiple
        let servicesHtml = '';
        if (!appt.services || appt.services.length === 0) {
            servicesHtml = '<div style="color:#8a9ab8">—</div>';
        } else if (appt.services.length === 1) {
            servicesHtml = `<div style="margin-bottom:6px;padding:6px 10px;background:#f0f7ff;border-radius:8px;border-left:3px solid #4490bc;display:inline-block;">${escHtml(appt.services[0])}</div>`;
        } else {
            // view-only dropdown: looks like a select but is not selectable; clicking opens modal
            const data = escHtml(JSON.stringify(appt.services));
            const first = escHtml(appt.services[0]);
            const more = appt.services.length > 1 ? ` +${appt.services.length - 1} more` : '';
            servicesHtml = `<div class="service-view" role="button" tabindex="0" data-services='${data}' aria-label="View services">${first}${more} <i class="fas fa-caret-down" style="margin-left:10px;color:#64748b"></i></div>`;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
    <td><strong>${escHtml(appt.patientName)}</strong></td>

    <td>${servicesHtml}</td>

    <td>${formatted}</td>

    <td>
        <span style="font-weight:600">
            ${escHtml(cleanTime)}
        </span>
    </td>

    <td>
        <span class="status-badge ${statusClass}">
            ${capitalize(appt.status)}
        </span>
    </td>

    <td>
        <small style="color:#8a9ab8">
            ${bookedDate}
        </small>
    </td>

  <td class="action-cell">

    ${appt.status === 'done' ? `
        <span style="color:#8a9ab8;font-size:0.85rem;font-style:italic">No actions</span>
    ` : `
        <select class="status-select"
    data-id="${appt.id}"
    onchange="changeStatus(${appt.id}, this.value)">
    <option value="" disabled selected>Change Status</option>
    
    ${appt.status === 'pending' ? `<option value="confirmed">Confirm</option>` : ''}
    
    ${appt.status === 'pending' ? `<option value="cancelled">Cancel</option>` : ''}
</select>
    `}

    <button class="del-btn"
        onclick="deleteAppointment(${appt.id})"
        title="Delete">
        <i class="fas fa-trash"></i>
    </button>

`;
        tbody.appendChild(tr);
    });

    // Attach click/keyboard handlers to service-view elements to show modal with full list
    document.querySelectorAll('.service-view').forEach(el => {
        const open = () => {
            const raw = el.getAttribute('data-services') || '[]';
            let list = [];
            try { list = JSON.parse(raw); } catch (err) { list = []; }
            showServicesModal(list, 'Services for this appointment');
        };
        el.addEventListener('click', (e) => { e.preventDefault(); open(); });
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
}
function changeStatus(id, newStatus) {
    const appointments = getAppointments();
    const idx = appointments.findIndex(a => a.id === id);
    if (idx === -1) return;
    const appt = appointments[idx];
    if (appt.status === 'done') {
        showToast('This appointment is already done.', 'error');
        renderAppointments(); 
        return;
    }
    
    if (appt.status === 'cancelled') {
        showToast('Cancelled appointments cannot be changed.', 'error');
        renderAppointments();
        return;
    }
    
    if (appt.status === 'confirmed' && newStatus === 'cancelled') {
        showToast('Cannot cancel a confirmed appointment.', 'error');
        renderAppointments(); 
        return;
    }
    

    if (newStatus === 'confirmed' && appt.status !== 'pending') {
        showToast('Only pending appointments can be confirmed.', 'error');
        renderAppointments();
        return;
    }

    if (!confirm(`Are you sure you want to change the status to ${newStatus.toUpperCase()}?`)) {
        renderAppointments(); // I-reset ang dropdown kapag kinancel
        return;
    }

   
    appt.status = newStatus;
    saveAppointments(appointments);

    
    const labels = { confirmed: 'Confirmed', cancelled: 'Cancelled', done: 'Done' };
    showToast('Appointment ' + (labels[newStatus] || newStatus) + ' successfully!', 'success');
    
    renderStats();
    renderAppointments();
}

function deleteAppointment(id) {
    if (!confirm('Delete this appointment record? This cannot be undone.')) return;
    saveAppointments(getAppointments().filter(a => a.id !== id));
    showToast('Appointment deleted.');
    renderStats(); renderAppointments(); renderPatients();
}

function renderPatients() {
    const tbody = document.getElementById('patientsTableBody');
    const emptyState = document.getElementById('patientsEmpty');
    if (!tbody) return;
    const appointments = getAppointments();
    const patientMap = {};
    appointments.forEach(a => {
        // GROUP BY EMAIL (account) kung available, otherwise by name+phone
        // Para same account = same patient kahit iba-iba ang phone per booking
        const key = (a.patientEmail && a.patientEmail !== 'patient@dental.clinic' && a.patientEmail !== 'booked-by-admin')
            ? a.patientEmail.toLowerCase().trim()
            : (a.patientName + '_' + (a.patientPhone || '')).toLowerCase().trim();
        if (!patientMap[key]) {
            patientMap[key] = { name: a.patientName, phone: a.patientPhone || '—', appointments: [], firstVisit: a.date, lastVisit: a.date };
        }
        patientMap[key].appointments.push(a);
        if (a.date < patientMap[key].firstVisit) patientMap[key].firstVisit = a.date;
        if (a.date > patientMap[key].lastVisit) patientMap[key].lastVisit = a.date;
    
    });
    tbody.innerHTML = '';
    Object.values(patientMap).forEach(p => {
        const services = [...new Set(p.appointments.flatMap(a => a.services))];
        const tr = document.createElement('tr');
        // If multiple distinct services across patient's appts, show interactive select
        let servicesCell = '';
        if (!services || services.length === 0) servicesCell = '<div style="color:#8a9ab8">—</div>';
        else if (services.length === 1) servicesCell = `<div style="margin-bottom:6px;padding:6px 10px;background:#f0f7ff;border-radius:8px;border-left:3px solid #4490bc;display:inline-block;">${escHtml(services[0])}</div>`;
        else {
            const data = escHtml(JSON.stringify(services));
            const first = escHtml(services[0]);
            const more = services.length > 1 ? ` +${services.length - 1} more` : '';
            servicesCell = `<div class="service-view" role="button" tabindex="0" data-services='${data}' aria-label="View services">${first}${more} <i class="fas fa-caret-down" style="margin-left:10px;color:#64748b"></i></div>`;
        }

        tr.innerHTML = `<td><strong>${escHtml(p.name)}</strong></td><td>${escHtml(p.phone)}</td><td><strong>${p.appointments.length}</strong></td><td>${formatDate(p.firstVisit)}</td><td>${formatDate(p.lastVisit)}</td><td>${servicesCell}</td>`;
        tbody.appendChild(tr);
    });
    // attach click/keyboard handlers to patient service-view elements
    document.querySelectorAll('#patientsTableBody .service-view').forEach(el=>{
        const open = ()=>{
            const raw = el.getAttribute('data-services')||'[]';
            let list=[]; try{ list = JSON.parse(raw);}catch(e){list=[]}
            showServicesModal(list, 'Services for this patient');
        };
        el.addEventListener('click', (e)=>{ e.preventDefault(); open(); });
        el.addEventListener('keydown', (e)=>{ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
}

function switchTab(tab) {
    document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.toggle('active', c.id === tab + 'Tab'));
}

function escHtml(str) { return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
function formatDate(d) { if (!d) return '—'; return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }

/* SERVICES MODAL */
function showServicesModal(list, title) {
    let modal = document.getElementById('servicesModal');
    if (!modal) {
        modal = document.createElement('div'); modal.id = 'servicesModal'; modal.className = 'services-modal';
        modal.innerHTML = `
            <div class="services-modal-box">
                <div class="services-modal-header"><strong id="servicesModalTitle"></strong><button id="servicesModalClose" class="del-btn" style="background:#eef2ff;color:#1a2340;border:none;padding:6px 10px;border-radius:8px;">Close</button></div>
                <div class="services-modal-body" id="servicesModalBody"></div>
            </div>`;
        document.body.appendChild(modal);
        document.getElementById('servicesModalClose').addEventListener('click', ()=>{ modal.classList.remove('show'); });
        modal.addEventListener('click', (ev)=>{ if (ev.target === modal) modal.classList.remove('show'); });
    }
    document.getElementById('servicesModalTitle').textContent = title || 'Services';
    const body = document.getElementById('servicesModalBody'); body.innerHTML = '';
    if (!list || list.length === 0) body.innerHTML = '<div style="padding:12px;color:#64748b">No services</div>';
    else {
        const ul = document.createElement('ul'); ul.style.padding='12px 18px'; ul.style.listStyle='none'; ul.style.margin='0'; ul.style.display='grid'; ul.style.gap='8px';
        list.forEach(s => { const li = document.createElement('li'); li.style.padding='10px 12px'; li.style.border='1px solid rgba(68,144,188,0.08)'; li.style.borderRadius='8px'; li.style.background='white'; li.textContent = s; ul.appendChild(li); });
        body.appendChild(ul);
    }
    modal.classList.add('show');
}