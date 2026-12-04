'use strict';

/* =========================================================
   HOMEHUB - APARTMENT MANAGEMENT
   Vanilla JavaScript + LocalStorage
   ========================================================= */

const STORAGE_KEY = 'homehub_apartment_management_v1';
const AUTH_STORAGE_KEY = 'homehub_auth_session_v1';
const MS_PER_DAY = 86_400_000;

const AUTH_USERS = [
  { username: 'admin', password: 'admin123', role: 'admin', name: 'Luca Ngo' },
  { username: 'staff', password: 'staff123', role: 'staff', name: 'Minh Trần' },
  { username: 'viewer', password: 'viewer123', role: 'viewer', name: 'Thảo Lê', tenantId: 'ten-03' }
];

const roleLabels = {
  admin: 'Quản trị viên',
  staff: 'Nhân viên',
  viewer: 'Người xem'
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toISODate(date) {
  const d = new Date(date);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function addDays(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function addMonths(months) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setMonth(date.getMonth() + months);
  return toISODate(date);
}

function currentPeriod(offset = 0) {
  const date = new Date();
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function parseDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

function daysBetween(from, to) {
  const first = parseDate(from);
  const second = parseDate(to);
  if (!first || !second) return 0;
  return Math.ceil((second - first) / MS_PER_DAY);
}

function formatDate(value) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date) : '—';
}

function formatShortDate(value) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short' }).format(date) : '—';
}

function formatPeriod(value) {
  if (!value) return '—';
  const [year, month] = value.split('-');
  return `Tháng ${Number(month)}/${year}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function compactCurrency(value) {
  const number = Number(value) || 0;
  if (number >= 1_000_000_000) return `${(number / 1_000_000_000).toFixed(number % 1_000_000_000 ? 1 : 0)} tỷ ₫`;
  if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(number % 1_000_000 ? 1 : 0)} tr ₫`;
  return formatCurrency(number);
}

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase();
}

function normalize(value = '') {
  return String(value).toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

class ApartmentManager {
  constructor() {
    this.data = this.load();
  }

  seed() {
    return {
      apartments: [
        { id: 'apt-a101', unitNumber: 'A101', building: 'Tòa Aurora', type: '2 phòng ngủ', area: 72, rent: 12500000, baseStatus: 'vacant' },
        { id: 'apt-a102', unitNumber: 'A102', building: 'Tòa Aurora', type: 'Studio', area: 42, rent: 7800000, baseStatus: 'vacant' },
        { id: 'apt-a203', unitNumber: 'A203', building: 'Tòa Aurora', type: '3 phòng ngủ', area: 98, rent: 17800000, baseStatus: 'vacant' },
        { id: 'apt-b201', unitNumber: 'B201', building: 'Tòa Bloom', type: '2 phòng ngủ', area: 76, rent: 13200000, baseStatus: 'vacant' },
        { id: 'apt-b305', unitNumber: 'B305', building: 'Tòa Bloom', type: '1 phòng ngủ', area: 55, rent: 9600000, baseStatus: 'vacant' },
        { id: 'apt-c110', unitNumber: 'C110', building: 'Tòa Central', type: 'Studio', area: 40, rent: 7200000, baseStatus: 'vacant' },
        { id: 'apt-c408', unitNumber: 'C408', building: 'Tòa Central', type: '2 phòng ngủ', area: 79, rent: 14100000, baseStatus: 'maintenance' },
        { id: 'apt-d502', unitNumber: 'D502', building: 'Tòa Diamond', type: 'Penthouse', area: 145, rent: 32000000, baseStatus: 'vacant' }
      ],
      tenants: [
        { id: 'ten-01', name: 'Nguyễn Minh Anh', email: 'minhanh@example.com', phone: '0901 234 567', idNumber: '079201001234', address: 'Quận 3, TP. Hồ Chí Minh', moveIn: addMonths(-9) },
        { id: 'ten-02', name: 'Trần Hoàng Nam', email: 'hoangnam@example.com', phone: '0912 345 678', idNumber: '079199009876', address: 'Thủ Đức, TP. Hồ Chí Minh', moveIn: addMonths(-5) },
        { id: 'ten-03', name: 'Lê Thảo Vy', email: 'thaovy@example.com', phone: '0987 654 321', idNumber: '001302004567', address: 'Cầu Giấy, Hà Nội', moveIn: addMonths(-3) },
        { id: 'ten-04', name: 'Phạm Quốc Bảo', email: 'quocbao@example.com', phone: '0938 111 222', idNumber: '079198008888', address: 'Quận 7, TP. Hồ Chí Minh', moveIn: addMonths(-7) },
        { id: 'ten-05', name: 'Đỗ Ngọc Linh', email: 'ngoclinh@example.com', phone: '0909 555 666', idNumber: '048300007777', address: 'Hải Châu, Đà Nẵng', moveIn: addMonths(-1) }
      ],
      leases: [
        { id: 'HD-1001', apartmentId: 'apt-a101', tenantId: 'ten-01', startDate: addMonths(-9), endDate: addDays(42), rent: 12500000, deposit: 25000000, notes: '' },
        { id: 'HD-1002', apartmentId: 'apt-a102', tenantId: 'ten-02', startDate: addMonths(-5), endDate: addMonths(7), rent: 7800000, deposit: 15600000, notes: '' },
        { id: 'HD-1003', apartmentId: 'apt-b201', tenantId: 'ten-03', startDate: addMonths(-3), endDate: addMonths(9), rent: 13200000, deposit: 26400000, notes: '' },
        { id: 'HD-1004', apartmentId: 'apt-b305', tenantId: 'ten-04', startDate: addMonths(-7), endDate: addDays(18), rent: 9600000, deposit: 19200000, notes: '' },
        { id: 'HD-1005', apartmentId: 'apt-d502', tenantId: 'ten-05', startDate: addMonths(-1), endDate: addMonths(11), rent: 32000000, deposit: 64000000, notes: '' }
      ],
      payments: [
        { id: 'GD-2001', leaseId: 'HD-1001', period: currentPeriod(), dueDate: addDays(-3), amount: 12500000, paidDate: addDays(-5), status: 'paid' },
        { id: 'GD-2002', leaseId: 'HD-1002', period: currentPeriod(), dueDate: addDays(-2), amount: 7800000, paidDate: addDays(-2), status: 'paid' },
        { id: 'GD-2003', leaseId: 'HD-1003', period: currentPeriod(), dueDate: addDays(2), amount: 13200000, paidDate: '', status: 'unpaid' },
        { id: 'GD-2004', leaseId: 'HD-1004', period: currentPeriod(), dueDate: addDays(-6), amount: 9600000, paidDate: '', status: 'unpaid' },
        { id: 'GD-2005', leaseId: 'HD-1005', period: currentPeriod(), dueDate: addDays(4), amount: 32000000, paidDate: addDays(-1), status: 'paid' },
        { id: 'GD-1999', leaseId: 'HD-1001', period: currentPeriod(-1), dueDate: addDays(-33), amount: 12500000, paidDate: addDays(-35), status: 'paid' }
      ]
    };
  }

  load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.apartments && parsed.tenants && parsed.leases && parsed.payments) return parsed;
      }
    } catch (error) {
      console.warn('Không thể đọc LocalStorage:', error);
    }
    const initial = this.seed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  reset() {
    this.data = this.seed();
    this.save();
  }

  get apartments() { return this.data.apartments; }
  get tenants() { return this.data.tenants; }
  get leases() { return this.data.leases; }
  get payments() { return this.data.payments; }

  apartment(id) { return this.apartments.find(item => item.id === id); }
  tenant(id) { return this.tenants.find(item => item.id === id); }
  lease(id) { return this.leases.find(item => item.id === id); }

  leaseStatus(lease) {
    const today = toISODate(new Date());
    if (lease.endDate < today) return 'expired';
    if (lease.startDate > today) return 'upcoming';
    return daysBetween(today, lease.endDate) <= 60 ? 'expiring' : 'active';
  }

  activeLeaseForApartment(apartmentId, ignoreId = '') {
    return this.leases.find(lease => lease.apartmentId === apartmentId && lease.id !== ignoreId && ['active', 'expiring', 'upcoming'].includes(this.leaseStatus(lease)));
  }

  activeLeaseForTenant(tenantId, ignoreId = '') {
    return this.leases.find(lease => lease.tenantId === tenantId && lease.id !== ignoreId && ['active', 'expiring', 'upcoming'].includes(this.leaseStatus(lease)));
  }

  apartmentStatus(apartment) {
    if (apartment.baseStatus === 'maintenance') return 'maintenance';
    return this.activeLeaseForApartment(apartment.id) ? 'occupied' : 'vacant';
  }

  paymentStatus(payment) {
    if (payment.status === 'paid') return 'paid';
    return payment.dueDate < toISODate(new Date()) ? 'overdue' : 'unpaid';
  }

  upsert(collection, item) {
    const index = this.data[collection].findIndex(record => record.id === item.id);
    if (index >= 0) this.data[collection][index] = item;
    else this.data[collection].push(item);
    this.save();
  }

  remove(collection, id) {
    this.data[collection] = this.data[collection].filter(item => item.id !== id);
    this.save();
  }
}

const manager = new ApartmentManager();

const state = {
  currentView: 'dashboard',
  appEventsBound: false,
  searches: { apartments: '', tenants: '', leases: '', payments: '' },
  apartmentFilter: 'all',
  leaseFilter: 'all',
  paymentFilter: 'all',
  modal: { type: '', id: '' },
  confirmAction: null
};

const labels = {
  dashboard: 'Tổng quan', apartments: 'Căn hộ', tenants: 'Khách thuê', leases: 'Hợp đồng', payments: 'Thanh toán'
};

function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null');
    return AUTH_USERS.find(user => user.username === session?.username) || null;
  } catch {
    return null;
  }
}

function canCreateEdit(type = '', id = '') {
  const role = getSession()?.role;
  if (role === 'admin') return true;
  if (role === 'staff') return !id && ['lease', 'payment'].includes(type);
  return false;
}

function canDelete() {
  return getSession()?.role === 'admin';
}

function canReset() {
  return getSession()?.role === 'admin';
}

function allowedViews(role = getSession()?.role) {
  if (role === 'admin') return ['dashboard', 'apartments', 'tenants', 'leases', 'payments'];
  if (role === 'staff') return ['apartments', 'leases', 'payments'];
  if (role === 'viewer') return ['apartments', 'leases'];
  return [];
}

function isStaff() {
  return getSession()?.role === 'staff';
}

function isViewer() {
  return getSession()?.role === 'viewer';
}

function viewerTenantId() {
  return getSession()?.tenantId || '';
}

function actionButtons(type, id) {
  const edit = canCreateEdit(type, id)
    ? `<button class="action-btn" type="button" data-edit="${type}" data-id="${id}" title="Chỉnh sửa">✎</button>`
    : '';
  const remove = canDelete()
    ? `<button class="action-btn delete" type="button" data-delete="${type}" data-id="${id}" title="Xóa">⌫</button>`
    : '';
  return edit || remove ? `<div class="actions">${edit}${remove}</div>` : '';
}

function applyPermissions() {
  const session = getSession();
  if (!session) return;
  const roleLabel = roleLabels[session.role];
  const avatar = initials(session.name);
  document.body.dataset.role = session.role;

  $('#currentUserAvatar').textContent = avatar;
  $('#currentUserName').textContent = session.name;
  $('#currentUserRole').textContent = roleLabel;
  $('#accountMenuName').textContent = session.name;
  $('#accountMenuRole').textContent = roleLabel;
  $('#welcomeName').textContent = `Chào mừng trở lại, ${session.name.split(/\s+/)[0]}!`;

  $$('[data-action]').forEach(button => {
    const type = button.dataset.action.replace('add-', '').replace('book-', '');
    button.hidden = !canCreateEdit(type);
  });
  $('#resetDataBtn').hidden = !canReset();

  $$('.nav-item').forEach(button => {
    button.hidden = !allowedViews(session.role).includes(button.dataset.view);
  });
  $$('.view[data-view-panel]').forEach(panel => {
    panel.hidden = !allowedViews(session.role).includes(panel.dataset.viewPanel);
  });
}

const statusLabels = {
  occupied: 'Đang thuê', vacant: 'Còn trống', maintenance: 'Bảo trì',
  active: 'Đang hiệu lực', expiring: 'Sắp hết hạn', expired: 'Đã hết hạn', upcoming: 'Sắp bắt đầu',
  paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán', overdue: 'Quá hạn'
};

function statusBadge(status) {
  const cssStatus = status === 'upcoming' ? 'unpaid' : status;
  return `<span class="status-badge ${cssStatus}">${statusLabels[status] || status}</span>`;
}

function emptyRow(colspan, message) {
  return `<tr><td class="empty-state" colspan="${colspan}"><span>⌕</span>${escapeHTML(message)}</td></tr>`;
}

function renderAll() {
  renderDashboard();
  renderApartments();
  renderTenants();
  renderLeases();
  renderPayments();
  $('#apartmentNavCount').textContent = manager.apartments.length;
  $('#tenantNavCount').textContent = manager.tenants.length;
}

function renderDashboard() {
  const apartments = manager.apartments;
  const occupied = apartments.filter(item => manager.apartmentStatus(item) === 'occupied').length;
  const vacant = apartments.filter(item => manager.apartmentStatus(item) === 'vacant').length;
  const activeLeases = manager.leases.filter(item => ['active', 'expiring'].includes(manager.leaseStatus(item)));
  const revenue = activeLeases.reduce((sum, item) => sum + Number(item.rent), 0);
  const rate = apartments.length ? Math.round((occupied / apartments.length) * 100) : 0;

  $('#statTotalApartments').textContent = apartments.length;
  $('#statTotalHint').textContent = `${apartments.length} căn hộ đang quản lý`;
  $('#statOccupied').textContent = occupied;
  $('#statOccupiedHint').textContent = `${occupied} căn hộ đã thuê`;
  $('#statVacant').textContent = vacant;
  $('#statVacantHint').textContent = `${vacant} căn hộ có thể cho thuê`;
  $('#statRevenue').textContent = compactCurrency(revenue);
  $('#occupancyRate').textContent = `${rate}%`;
  $('#occupancyBig').textContent = `${rate}%`;
  $('#occupancyBar').style.width = `${rate}%`;
  $('#occupiedLabel').textContent = occupied;
  $('#vacantLabel').textContent = vacant;

  const payments = manager.payments;
  const paid = payments.filter(item => manager.paymentStatus(item) === 'paid').reduce((sum, item) => sum + Number(item.amount), 0);
  const unpaid = payments.filter(item => manager.paymentStatus(item) === 'unpaid').reduce((sum, item) => sum + Number(item.amount), 0);
  const overdue = payments.filter(item => manager.paymentStatus(item) === 'overdue').reduce((sum, item) => sum + Number(item.amount), 0);
  const total = paid + unpaid + overdue;
  const collectionRate = total ? Math.round((paid / total) * 100) : 0;
  $('#paidAmount').textContent = compactCurrency(paid);
  $('#unpaidAmount').textContent = compactCurrency(unpaid);
  $('#overdueAmount').textContent = compactCurrency(overdue);
  $('#collectionRate').textContent = `${collectionRate}%`;
  $('#paymentDonut').style.background = `conic-gradient(var(--primary) ${collectionRate}%, #e9eef6 ${collectionRate}% 100%)`;

  const recent = [...payments].sort((a, b) => (b.paidDate || b.dueDate).localeCompare(a.paidDate || a.dueDate)).slice(0, 5);
  $('#recentPaymentsBody').innerHTML = recent.length ? recent.map(payment => {
    const lease = manager.lease(payment.leaseId);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    return `<tr>
      <td><div class="entity-cell"><span class="entity-avatar">${escapeHTML(initials(tenant?.name || '?'))}</span><div><strong>${escapeHTML(tenant?.name || 'Không xác định')}</strong><small>${escapeHTML(payment.id)}</small></div></div></td>
      <td>${escapeHTML(apartment?.unitNumber || '—')}</td><td>${formatPeriod(payment.period)}</td>
      <td><strong>${formatCurrency(payment.amount)}</strong></td><td>${statusBadge(manager.paymentStatus(payment))}</td>
    </tr>`;
  }).join('') : emptyRow(5, 'Chưa có giao dịch.');

  const today = toISODate(new Date());
  const expiring = manager.leases
    .filter(item => {
      const days = daysBetween(today, item.endDate);
      return days >= 0 && days <= 60;
    })
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  $('#expiringLeaseList').innerHTML = expiring.length ? expiring.map(lease => {
    const tenant = manager.tenant(lease.tenantId);
    const apartment = manager.apartment(lease.apartmentId);
    const date = parseDate(lease.endDate);
    const days = daysBetween(today, lease.endDate);
    return `<div class="expiring-item">
      <div class="expiring-date"><strong>${date.getDate()}</strong><span>Th${date.getMonth() + 1}</span></div>
      <div class="expiring-copy"><strong>${escapeHTML(tenant?.name || 'Không xác định')}</strong><span>${escapeHTML(apartment?.unitNumber || '—')} · ${formatCurrency(lease.rent)}</span></div>
      <span class="days-left">Còn ${days} ngày</span>
    </div>`;
  }).join('') : '<div class="empty-mini">Không có hợp đồng hết hạn trong 60 ngày tới.</div>';
}

function renderApartments() {
  const query = normalize(state.searches.apartments);
  const items = manager.apartments.filter(apartment => {
    const lease = manager.activeLeaseForApartment(apartment.id);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const status = manager.apartmentStatus(apartment);
    if (isViewer() && (lease?.tenantId !== viewerTenantId() || !['active', 'expiring'].includes(manager.leaseStatus(lease)))) return false;
    const matchesQuery = normalize(`${apartment.unitNumber} ${apartment.building} ${apartment.type} ${tenant?.name || ''}`).includes(query);
    const matchesStatus = state.apartmentFilter === 'all' || status === state.apartmentFilter;
    return matchesQuery && matchesStatus;
  }).sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, 'vi'));

  $('#apartmentCountLabel').textContent = `${items.length} căn hộ`;
  $('#apartmentsTableBody').innerHTML = items.length ? items.map(apartment => {
    const lease = manager.activeLeaseForApartment(apartment.id);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const status = manager.apartmentStatus(apartment);
    return `<tr>
      <td><div class="entity-cell"><span class="entity-avatar apartment">${escapeHTML(apartment.unitNumber.slice(0, 2))}</span><div><strong>${escapeHTML(apartment.unitNumber)}</strong><small>ID: ${escapeHTML(apartment.id)}</small></div></div></td>
      <td>${escapeHTML(apartment.building)}</td><td>${escapeHTML(apartment.type)}</td><td>${Number(apartment.area)} m²</td>
      <td><strong>${formatCurrency(apartment.rent)}</strong></td>
      <td>${isStaff() ? '—' : tenant ? escapeHTML(tenant.name) : '<span style="color:#9aa3b1">Chưa có</span>'}</td>
      <td>${statusBadge(status)}</td>
      <td>${actionButtons('apartment', apartment.id)}</td>
    </tr>`;
  }).join('') : emptyRow(8, 'Không tìm thấy căn hộ phù hợp.');
}

function renderTenants() {
  const query = normalize(state.searches.tenants);
  const items = manager.tenants.filter(tenant => {
    const lease = manager.activeLeaseForTenant(tenant.id);
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    return normalize(`${tenant.name} ${tenant.email} ${tenant.phone} ${tenant.idNumber} ${apartment?.unitNumber || ''}`).includes(query);
  }).sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  $('#tenantCountLabel').textContent = `${items.length} khách thuê`;
  $('#tenantsTableBody').innerHTML = items.length ? items.map(tenant => {
    const lease = manager.activeLeaseForTenant(tenant.id);
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    return `<tr>
      <td><div class="entity-cell"><span class="entity-avatar">${escapeHTML(initials(tenant.name))}</span><div><strong>${escapeHTML(tenant.name)}</strong><small>CCCD: ${escapeHTML(tenant.idNumber || '—')}</small></div></div></td>
      <td><div class="entity-cell"><div><strong>${escapeHTML(tenant.phone)}</strong><small>${escapeHTML(tenant.email)}</small></div></div></td>
      <td>${apartment ? `<strong>${escapeHTML(apartment.unitNumber)}</strong><br><small>${escapeHTML(apartment.building)}</small>` : '<span style="color:#9aa3b1">Chưa thuê</span>'}</td>
      <td>${formatDate(tenant.moveIn)}</td><td>${lease ? statusBadge(manager.leaseStatus(lease)) : '<span style="color:#9aa3b1">Không có</span>'}</td>
      <td>${actionButtons('tenant', tenant.id)}</td>
    </tr>`;
  }).join('') : emptyRow(6, 'Không tìm thấy khách thuê phù hợp.');
}

function renderLeases() {
  const query = normalize(state.searches.leases);
  const items = manager.leases.filter(lease => {
    const tenant = manager.tenant(lease.tenantId);
    const apartment = manager.apartment(lease.apartmentId);
    const status = manager.leaseStatus(lease);
    const normalizedStatus = status === 'upcoming' ? 'active' : status;
    if (isViewer() && (lease.tenantId !== viewerTenantId() || !['active', 'expiring'].includes(status))) return false;
    return normalize(`${lease.id} ${tenant?.name || ''} ${apartment?.unitNumber || ''} ${apartment?.building || ''}`).includes(query)
      && (state.leaseFilter === 'all' || normalizedStatus === state.leaseFilter);
  }).sort((a, b) => b.startDate.localeCompare(a.startDate));

  $('#leaseCountLabel').textContent = `${items.length} hợp đồng`;
  $('#leasesTableBody').innerHTML = items.length ? items.map(lease => {
    const tenant = manager.tenant(lease.tenantId);
    const apartment = manager.apartment(lease.apartmentId);
    const status = manager.leaseStatus(lease);
    return `<tr>
      <td><strong>${escapeHTML(lease.id)}</strong></td>
      <td><div class="entity-cell"><span class="entity-avatar">${escapeHTML(initials(tenant?.name || '?'))}</span><div><strong>${escapeHTML(tenant?.name || 'Không xác định')}</strong><small>${escapeHTML(tenant?.phone || '')}</small></div></div></td>
      <td><strong>${escapeHTML(apartment?.unitNumber || '—')}</strong><br><small>${escapeHTML(apartment?.building || '')}</small></td>
      <td>${formatDate(lease.startDate)} → ${formatDate(lease.endDate)}</td><td><strong>${formatCurrency(lease.rent)}</strong></td><td>${statusBadge(status)}</td>
      <td>${actionButtons('lease', lease.id)}</td>
    </tr>`;
  }).join('') : emptyRow(7, 'Không tìm thấy hợp đồng phù hợp.');
}

function renderPayments() {
  const query = normalize(state.searches.payments);
  const items = manager.payments.filter(payment => {
    const lease = manager.lease(payment.leaseId);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    const status = manager.paymentStatus(payment);
    if (isViewer() && lease?.tenantId !== viewerTenantId()) return false;
    return normalize(`${payment.id} ${payment.period} ${tenant?.name || ''} ${apartment?.unitNumber || ''}`).includes(query)
      && (state.paymentFilter === 'all' || status === state.paymentFilter);
  }).sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  const totalDue = manager.payments.reduce((sum, item) => sum + Number(item.amount), 0);
  const totalPaid = manager.payments.filter(item => manager.paymentStatus(item) === 'paid').reduce((sum, item) => sum + Number(item.amount), 0);
  $('#paymentTotalDue').textContent = formatCurrency(totalDue);
  $('#paymentTotalPaid').textContent = formatCurrency(totalPaid);
  $('#paymentTotalOutstanding').textContent = formatCurrency(totalDue - totalPaid);
  $('#paymentCountLabel').textContent = `${items.length} giao dịch`;

  $('#paymentsTableBody').innerHTML = items.length ? items.map(payment => {
    const lease = manager.lease(payment.leaseId);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    const status = manager.paymentStatus(payment);
    return `<tr>
      <td><strong>${escapeHTML(payment.id)}</strong></td>
      <td><div class="entity-cell"><span class="entity-avatar">${escapeHTML(initials(tenant?.name || '?'))}</span><div><strong>${escapeHTML(tenant?.name || 'Không xác định')}</strong><small>${escapeHTML(tenant?.phone || '')}</small></div></div></td>
      <td><strong>${escapeHTML(apartment?.unitNumber || '—')}</strong></td><td>${formatPeriod(payment.period)}</td><td>${formatDate(payment.dueDate)}</td>
      <td><strong>${formatCurrency(payment.amount)}</strong>${payment.paidDate ? `<br><small>Thu ngày ${formatDate(payment.paidDate)}</small>` : ''}</td><td>${statusBadge(status)}</td>
      <td>${actionButtons('payment', payment.id)}</td>
    </tr>`;
  }).join('') : emptyRow(8, 'Không tìm thấy giao dịch phù hợp.');
}

function switchView(view, updateHash = true) {
  if (!labels[view]) view = 'dashboard';
  const role = getSession()?.role;
  if (role && !allowedViews(role).includes(view)) view = role === 'admin' ? 'dashboard' : 'apartments';
  state.currentView = view;
  $$('.view').forEach(panel => panel.classList.toggle('active', panel.dataset.viewPanel === view));
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  $('#pageTitle').textContent = labels[view];
  $('#globalSearch').value = view === 'dashboard' ? '' : state.searches[view] || '';
  if (updateHash) history.replaceState(null, '', `#${view}`);
  closeSidebar();
}

function formGroup(name, label, type = 'text', value = '', options = {}) {
  const required = options.required === false ? '' : 'required';
  const full = options.full ? ' full' : '';
  const min = options.min !== undefined ? `min="${options.min}"` : '';
  const placeholder = options.placeholder ? `placeholder="${escapeHTML(options.placeholder)}"` : '';
  const hint = options.hint ? `<small class="form-hint">${escapeHTML(options.hint)}</small>` : '';
  return `<div class="form-group${full}"><label for="field-${name}">${escapeHTML(label)} ${required ? '<span class="required">*</span>' : ''}</label><input id="field-${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" ${required} ${min} ${placeholder}>${hint}</div>`;
}

function selectGroup(name, label, value, options, settings = {}) {
  const required = settings.required === false ? '' : 'required';
  const full = settings.full ? ' full' : '';
  return `<div class="form-group${full}"><label for="field-${name}">${escapeHTML(label)} ${required ? '<span class="required">*</span>' : ''}</label><select id="field-${name}" name="${name}" ${required}>${options.map(option => `<option value="${escapeHTML(option.value)}" ${String(option.value) === String(value) ? 'selected' : ''}>${escapeHTML(option.label)}</option>`).join('')}</select></div>`;
}

function openEntityModal(type, id = '') {
  if (!canCreateEdit(type, id)) {
    showToast('Không có quyền', 'Vai trò hiện tại không được thực hiện thao tác này.', 'error');
    return;
  }
  state.modal = { type, id };
  const editing = Boolean(id);
  const titleMap = { apartment: 'căn hộ', tenant: 'khách thuê', lease: getSession()?.role === 'staff' ? 'đặt chỗ' : 'hợp đồng', payment: getSession()?.role === 'staff' ? 'khoá cọc' : 'thanh toán' };
  $('#modalEyebrow').textContent = editing ? 'CHỈNH SỬA THÔNG TIN' : 'TẠO BẢN GHI MỚI';
  $('#modalTitle').textContent = `${editing ? 'Cập nhật' : 'Thêm'} ${titleMap[type]}`;
  $('#modalSubmit').textContent = editing ? 'Lưu thay đổi' : 'Tạo mới';

  if (type === 'apartment') buildApartmentForm(id);
  if (type === 'tenant') buildTenantForm(id);
  if (type === 'lease') buildLeaseForm(id);
  if (type === 'payment') buildPaymentForm(id);

  const modal = $('#formModal');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#modalFields input, #modalFields select')?.focus(), 50);
}

function buildApartmentForm(id) {
  const item = id ? manager.apartment(id) : { unitNumber: '', building: '', type: '1 phòng ngủ', area: '', rent: '', baseStatus: 'vacant' };
  $('#modalFields').innerHTML =
    formGroup('unitNumber', 'Mã căn hộ', 'text', item.unitNumber, { placeholder: 'Ví dụ: A101' }) +
    formGroup('building', 'Tòa nhà', 'text', item.building, { placeholder: 'Ví dụ: Tòa Aurora' }) +
    selectGroup('type', 'Loại căn hộ', item.type, ['Studio', '1 phòng ngủ', '2 phòng ngủ', '3 phòng ngủ', 'Penthouse'].map(value => ({ value, label: value }))) +
    formGroup('area', 'Diện tích (m²)', 'number', item.area, { min: 1 }) +
    formGroup('rent', 'Giá thuê mỗi tháng (VNĐ)', 'number', item.rent, { min: 0 }) +
    selectGroup('baseStatus', 'Trạng thái cơ sở', item.baseStatus, [{ value: 'vacant', label: 'Sẵn sàng cho thuê' }, { value: 'maintenance', label: 'Đang bảo trì' }], { }) +
    `<div class="form-group full"><label for="field-note">Ghi chú</label><textarea id="field-note" name="note" placeholder="Thông tin thêm về căn hộ...">${escapeHTML(item.note || '')}</textarea></div>`;
}

function buildTenantForm(id) {
  const item = id ? manager.tenant(id) : { name: '', email: '', phone: '', idNumber: '', address: '', moveIn: toISODate(new Date()) };
  $('#modalFields').innerHTML =
    formGroup('name', 'Họ và tên', 'text', item.name, { full: true, placeholder: 'Nguyễn Văn A' }) +
    formGroup('email', 'Email', 'email', item.email, { placeholder: 'name@example.com' }) +
    formGroup('phone', 'Số điện thoại', 'tel', item.phone, { placeholder: '09xx xxx xxx' }) +
    formGroup('idNumber', 'Số CCCD/Hộ chiếu', 'text', item.idNumber) +
    formGroup('moveIn', 'Ngày chuyển vào', 'date', item.moveIn) +
    formGroup('address', 'Địa chỉ thường trú', 'text', item.address, { full: true, required: false });
}

function buildLeaseForm(id) {
  const item = id ? manager.lease(id) : { apartmentId: '', tenantId: '', startDate: toISODate(new Date()), endDate: addMonths(12), rent: '', deposit: '', notes: '' };
  const tenant = item.tenantId ? manager.tenant(item.tenantId) : null;
  const availableApartments = manager.apartments.filter(apartment => {
    const otherLease = manager.activeLeaseForApartment(apartment.id, id);
    return (!otherLease && apartment.baseStatus !== 'maintenance') || apartment.id === item.apartmentId;
  });
  const apartmentOptions = [{ value: '', label: 'Chọn căn hộ' }, ...availableApartments.map(apartment => ({ value: apartment.id, label: `${apartment.unitNumber} — ${apartment.building}` }))];
  $('#modalFields').innerHTML =
    selectGroup('apartmentId', 'Căn hộ', item.apartmentId, apartmentOptions) +
    formGroup('tenantName', 'Tên khách thuê', 'text', tenant?.name || '', { placeholder: 'Người thuê tự nhập họ và tên' }) +
    formGroup('tenantEmail', 'Email khách thuê', 'email', tenant?.email || '', { required: false, placeholder: 'name@example.com' }) +
    formGroup('tenantPhone', 'Số điện thoại', 'tel', tenant?.phone || '', { required: false, placeholder: '09xx xxx xxx' }) +
    formGroup('startDate', 'Ngày bắt đầu', 'date', item.startDate) +
    formGroup('endDate', 'Ngày kết thúc', 'date', item.endDate) +
    formGroup('rent', 'Giá thuê/tháng (VNĐ)', 'number', item.rent, { min: 0 }) +
    formGroup('deposit', 'Tiền đặt cọc (VNĐ)', 'number', item.deposit, { min: 0 }) +
    `<div class="form-group full"><label for="field-notes">Điều khoản/Ghi chú</label><textarea id="field-notes" name="notes" placeholder="Ghi chú thêm...">${escapeHTML(item.notes || '')}</textarea></div>`;

  $('#field-apartmentId').addEventListener('change', event => {
    const apartment = manager.apartment(event.target.value);
    if (apartment && !$('#field-rent').value) {
      $('#field-rent').value = apartment.rent;
      $('#field-deposit').value = apartment.rent * 2;
    }
  });
}

function buildPaymentForm(id) {
  const item = id ? manager.payments.find(payment => payment.id === id) : { leaseId: '', period: currentPeriod(), dueDate: addDays(5), amount: '', paidDate: '', status: 'unpaid' };
  const leaseOptions = [{ value: '', label: 'Chọn hợp đồng' }, ...manager.leases.filter(lease => manager.leaseStatus(lease) !== 'expired' || lease.id === item.leaseId).map(lease => {
    const tenant = manager.tenant(lease.tenantId);
    const apartment = manager.apartment(lease.apartmentId);
    return { value: lease.id, label: `${lease.id} — ${apartment?.unitNumber || '—'} — ${tenant?.name || '—'}` };
  })];
  $('#modalFields').innerHTML =
    selectGroup('leaseId', 'Hợp đồng', item.leaseId, leaseOptions, { full: true }) +
    formGroup('period', 'Kỳ thanh toán', 'month', item.period) +
    formGroup('dueDate', 'Hạn thanh toán', 'date', item.dueDate) +
    formGroup('amount', 'Số tiền (VNĐ)', 'number', item.amount, { min: 0 }) +
    selectGroup('status', 'Trạng thái', item.status, [{ value: 'unpaid', label: 'Chưa thanh toán' }, { value: 'paid', label: 'Đã thanh toán' }]) +
    formGroup('paidDate', 'Ngày thanh toán', 'date', item.paidDate, { required: false, hint: 'Bắt buộc khi trạng thái là Đã thanh toán.' });

  $('#field-leaseId').addEventListener('change', event => {
    const lease = manager.lease(event.target.value);
    if (lease) $('#field-amount').value = lease.rent;
  });
  $('#field-status').addEventListener('change', event => {
    if (event.target.value === 'paid' && !$('#field-paidDate').value) $('#field-paidDate').value = toISODate(new Date());
  });
}

function closeFormModal() {
  $('#formModal').classList.remove('open');
  $('#formModal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  state.modal = { type: '', id: '' };
}

function getFormValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function submitEntityForm(event) {
  event.preventDefault();
  const { type, id } = state.modal;
  if (!canCreateEdit(type, id)) {
    closeFormModal();
    showToast('Không có quyền', 'Vai trò hiện tại không được thực hiện thao tác này.', 'error');
    return;
  }
  const values = getFormValues(event.currentTarget);
  try {
    if (type === 'apartment') saveApartment(values, id);
    if (type === 'tenant') saveTenant(values, id);
    if (type === 'lease') saveLease(values, id);
    if (type === 'payment') savePayment(values, id);
    closeFormModal();
    renderAll();
    showToast(id ? 'Đã cập nhật dữ liệu' : 'Đã thêm dữ liệu mới', 'Các thay đổi đã được lưu trên trình duyệt.');
  } catch (error) {
    showToast('Không thể lưu dữ liệu', error.message, 'error');
  }
}

function saveApartment(values, id) {
  const duplicate = manager.apartments.find(item => normalize(item.unitNumber) === normalize(values.unitNumber.trim()) && item.id !== id);
  if (duplicate) throw new Error('Mã căn hộ đã tồn tại.');
  if (values.baseStatus === 'maintenance' && id && manager.activeLeaseForApartment(id)) throw new Error('Không thể chuyển sang bảo trì khi căn hộ đang có hợp đồng hiệu lực.');
  const old = id ? manager.apartment(id) : null;
  manager.upsert('apartments', {
    id: id || uid('apt'),
    unitNumber: values.unitNumber.trim().toUpperCase(),
    building: values.building.trim(),
    type: values.type,
    area: Number(values.area),
    rent: Number(values.rent),
    baseStatus: values.baseStatus,
    note: values.note.trim(),
    ...(old?.createdAt ? { createdAt: old.createdAt } : { createdAt: new Date().toISOString() })
  });
}

function saveTenant(values, id) {
  const duplicateEmail = manager.tenants.find(item => normalize(item.email) === normalize(values.email.trim()) && item.id !== id);
  if (duplicateEmail) throw new Error('Email này đã được sử dụng bởi khách thuê khác.');
  manager.upsert('tenants', {
    id: id || uid('ten'), name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(),
    idNumber: values.idNumber.trim(), address: values.address.trim(), moveIn: values.moveIn
  });
}

function saveLease(values, id) {
  if (values.endDate <= values.startDate) throw new Error('Ngày kết thúc phải sau ngày bắt đầu.');
  const apartment = manager.apartment(values.apartmentId);
  if (!apartment) throw new Error('Vui lòng chọn căn hộ.');
  const tenantName = values.tenantName.trim();
  if (!tenantName) throw new Error('Vui lòng nhập tên khách thuê.');
  if (apartment.baseStatus === 'maintenance') throw new Error('Căn hộ đang bảo trì và chưa thể cho thuê.');
  if (manager.activeLeaseForApartment(values.apartmentId, id)) throw new Error('Căn hộ đã có hợp đồng hiệu lực.');

  const oldLease = id ? manager.lease(id) : null;
  const oldTenant = oldLease ? manager.tenant(oldLease.tenantId) : null;
  const email = values.tenantEmail.trim();
  const tenantWithEmail = email
    ? manager.tenants.find(item => normalize(item.email) === normalize(email))
    : null;
  let tenant = tenantWithEmail && tenantWithEmail.id !== oldTenant?.id
    ? tenantWithEmail
    : oldTenant || tenantWithEmail;
  if (tenant && manager.activeLeaseForTenant(tenant.id, id)) throw new Error('Khách thuê đã có một hợp đồng hiệu lực.');

  tenant = {
    ...(tenant || {}),
    id: tenant?.id || uid('ten'),
    name: tenantName,
    email: email || tenant?.email || '',
    phone: values.tenantPhone.trim() || tenant?.phone || '',
    idNumber: tenant?.idNumber || '',
    address: tenant?.address || '',
    moveIn: tenant?.moveIn || values.startDate
  };
  const generatedId = id || `HD-${String(Date.now()).slice(-6)}`;
  manager.upsert('tenants', tenant);
  manager.upsert('leases', {
    id: generatedId, apartmentId: values.apartmentId, tenantId: tenant.id,
    startDate: values.startDate, endDate: values.endDate, rent: Number(values.rent),
    deposit: Number(values.deposit), notes: values.notes.trim()
  });
}

function savePayment(values, id) {
  if (values.status === 'paid' && !values.paidDate) throw new Error('Vui lòng nhập ngày thanh toán.');
  const duplicate = manager.payments.find(item => item.leaseId === values.leaseId && item.period === values.period && item.id !== id);
  if (duplicate) throw new Error('Kỳ thanh toán này đã tồn tại cho hợp đồng đã chọn.');
  manager.upsert('payments', {
    id: id || `GD-${String(Date.now()).slice(-6)}`,
    leaseId: values.leaseId, period: values.period, dueDate: values.dueDate,
    amount: Number(values.amount), paidDate: values.status === 'paid' ? values.paidDate : '', status: values.status
  });
}

function requestDelete(type, id) {
  if (!canDelete()) {
    showToast('Không có quyền', 'Chỉ Quản trị viên được xóa dữ liệu.', 'error');
    return;
  }
  const configs = {
    apartment: { name: manager.apartment(id)?.unitNumber, message: 'Căn hộ sẽ bị xóa vĩnh viễn khỏi danh sách.' },
    tenant: { name: manager.tenant(id)?.name, message: 'Thông tin khách thuê sẽ bị xóa vĩnh viễn.' },
    lease: { name: id, message: 'Hợp đồng sẽ bị xóa. Các thanh toán liên quan cần được xóa trước.' },
    payment: { name: id, message: 'Giao dịch thanh toán sẽ bị xóa vĩnh viễn.' }
  };
  const config = configs[type];
  $('#confirmTitle').textContent = `Xóa ${config.name || 'bản ghi'}?`;
  $('#confirmMessage').textContent = config.message;
  state.confirmAction = () => deleteEntity(type, id);
  openConfirm();
}

function deleteEntity(type, id) {
  try {
    if (type === 'apartment' && manager.leases.some(item => item.apartmentId === id)) throw new Error('Không thể xóa căn hộ đã có hợp đồng.');
    if (type === 'tenant' && manager.leases.some(item => item.tenantId === id)) throw new Error('Không thể xóa khách thuê đã có hợp đồng.');
    if (type === 'lease' && manager.payments.some(item => item.leaseId === id)) throw new Error('Hãy xóa các thanh toán liên quan trước.');
    const collection = `${type}s`;
    manager.remove(collection, id);
    closeConfirm();
    renderAll();
    showToast('Đã xóa dữ liệu', 'Bản ghi đã được xóa khỏi hệ thống.');
  } catch (error) {
    closeConfirm();
    showToast('Không thể xóa', error.message, 'error');
  }
}

function openConfirm() {
  $('#confirmModal').classList.add('open');
  $('#confirmModal').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeConfirm() {
  $('#confirmModal').classList.remove('open');
  $('#confirmModal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  state.confirmAction = null;
}

function showToast(title, message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${type === 'error' ? '!' : '✓'}</span><div><strong>${escapeHTML(title)}</strong><span>${escapeHTML(message)}</span></div><button class="toast-close" type="button" aria-label="Đóng">×</button>`;
  $('#toastContainer').appendChild(toast);
  const remove = () => toast.remove();
  $('.toast-close', toast).addEventListener('click', remove);
  setTimeout(remove, 4200);
}

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebarOverlay').classList.remove('open');
}

function showLogin() {
  $('#loginScreen').classList.remove('hidden');
  $('#loginScreen').setAttribute('aria-hidden', 'false');
  document.body.classList.add('logged-out');
  $('#loginUsername').value = '';
  $('#loginPassword').value = '';
  $('#loginError').textContent = '';
  setTimeout(() => $('#loginUsername').focus(), 50);
}

function showApplication() {
  $('#loginScreen').classList.add('hidden');
  $('#loginScreen').setAttribute('aria-hidden', 'true');
  document.body.classList.remove('logged-out');
  applyPermissions();
  renderAll();
  switchView(location.hash.slice(1) || 'dashboard', false);
}

function login(username, password) {
  const user = AUTH_USERS.find(item => item.username === username.trim() && item.password === password);
  if (!user) {
    $('#loginError').textContent = 'Tên đăng nhập hoặc mật khẩu không đúng.';
    $('#loginPassword').select();
    return false;
  }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ username: user.username }));
  $('#loginError').textContent = '';
  if (!state.appEventsBound) {
    bindEvents();
  }
  showApplication();
  showToast(`Xin chào, ${user.name}`, `Bạn đang đăng nhập với vai trò ${roleLabels[user.role]}.`);
  return true;
}

function bindAuthEvents() {
  $('#loginForm').addEventListener('submit', event => {
    event.preventDefault();
    const values = getFormValues(event.currentTarget);
    login(values.username, values.password);
  });

  $$('#loginScreen [data-demo-user]').forEach(button => {
    button.addEventListener('click', () => {
      const user = AUTH_USERS.find(item => item.username === button.dataset.demoUser);
      if (!user) return;
      $('#loginUsername').value = user.username;
      $('#loginPassword').value = user.password;
      $('#loginError').textContent = '';
      login(user.username, user.password);
    });
  });

  $('#togglePassword').addEventListener('click', () => {
    const input = $('#loginPassword');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    $('#togglePassword').textContent = show ? '🙈' : '👁';
  });

  $('#userCard').addEventListener('click', () => {
    const menu = $('#accountMenu');
    const open = menu.classList.toggle('open');
    menu.setAttribute('aria-hidden', String(!open));
    $('#userCard').setAttribute('aria-expanded', String(open));
  });

  $('#logoutBtn').addEventListener('click', () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    $('#accountMenu').classList.remove('open');
    $('#accountMenu').setAttribute('aria-hidden', 'true');
    $('#userCard').setAttribute('aria-expanded', 'false');
    showLogin();
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('.account-wrap')) {
      $('#accountMenu').classList.remove('open');
      $('#accountMenu').setAttribute('aria-hidden', 'true');
      $('#userCard').setAttribute('aria-expanded', 'false');
    }
  });
}

function bindEvents() {
  state.appEventsBound = true;
  $$('.nav-item').forEach(item => item.addEventListener('click', () => switchView(item.dataset.view)));
  $$('[data-go-view]').forEach(item => item.addEventListener('click', () => switchView(item.dataset.goView)));
  $$('[data-action]').forEach(item => item.addEventListener('click', () => {
    const type = item.dataset.action.replace('add-', '');
    openEntityModal(type);
  }));
  $$('[data-close-modal]').forEach(item => item.addEventListener('click', closeFormModal));
  $('#entityForm').addEventListener('submit', submitEntityForm);

  document.addEventListener('click', event => {
    const editButton = event.target.closest('[data-edit]');
    const deleteButton = event.target.closest('[data-delete]');
    if (editButton) openEntityModal(editButton.dataset.edit, editButton.dataset.id);
    if (deleteButton) requestDelete(deleteButton.dataset.delete, deleteButton.dataset.id);
  });

  $$('.view-search').forEach(input => input.addEventListener('input', event => {
    state.searches[event.target.dataset.target] = event.target.value;
    renderCurrentList(event.target.dataset.target);
  }));
  $('#apartmentStatusFilter').addEventListener('change', event => { state.apartmentFilter = event.target.value; renderApartments(); });
  $('#leaseStatusFilter').addEventListener('change', event => { state.leaseFilter = event.target.value; renderLeases(); });
  $('#paymentStatusFilter').addEventListener('change', event => { state.paymentFilter = event.target.value; renderPayments(); });

  $('#globalSearch').addEventListener('input', event => {
    if (state.currentView === 'dashboard') return;
    state.searches[state.currentView] = event.target.value;
    const localSearch = $(`.view-search[data-target="${state.currentView}"]`);
    if (localSearch) localSearch.value = event.target.value;
    renderCurrentList(state.currentView);
  });

  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      $('#globalSearch').focus();
    }
    if (event.key === 'Escape') {
      if ($('#formModal').classList.contains('open')) closeFormModal();
      if ($('#confirmModal').classList.contains('open')) closeConfirm();
      closeSidebar();
    }
  });

  $('#menuToggle').addEventListener('click', () => {
    $('#sidebar').classList.toggle('open');
    $('#sidebarOverlay').classList.toggle('open');
  });
  $('#sidebarOverlay').addEventListener('click', closeSidebar);
  $('#confirmCancel').addEventListener('click', closeConfirm);
  $('#confirmAccept').addEventListener('click', () => state.confirmAction?.());
  $('#formModal').addEventListener('mousedown', event => { if (event.target === event.currentTarget) closeFormModal(); });
  $('#confirmModal').addEventListener('mousedown', event => { if (event.target === event.currentTarget) closeConfirm(); });

  $('#resetDataBtn').addEventListener('click', () => {
    if (!canReset()) {
      showToast('Không có quyền', 'Chỉ Quản trị viên được khôi phục dữ liệu.', 'error');
      return;
    }
    $('#confirmTitle').textContent = 'Khôi phục dữ liệu mẫu?';
    $('#confirmMessage').textContent = 'Toàn bộ thay đổi hiện tại sẽ bị thay thế bằng dữ liệu ban đầu.';
    state.confirmAction = () => {
      manager.reset();
      closeConfirm();
      renderAll();
      showToast('Đã khôi phục dữ liệu', 'Ứng dụng đã trở về trạng thái mẫu ban đầu.');
    };
    openConfirm();
  });

  window.addEventListener('hashchange', () => switchView(location.hash.slice(1) || 'dashboard', false));
}

function renderCurrentList(view) {
  if (view === 'apartments') renderApartments();
  if (view === 'tenants') renderTenants();
  if (view === 'leases') renderLeases();
  if (view === 'payments') renderPayments();
}

function initialize() {
  const now = new Date();
  $('#todayLabel').textContent = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(now);
  bindAuthEvents();
  if (getSession()) {
    bindEvents();
    showApplication();
  } else {
    showLogin();
  }
}

document.addEventListener('DOMContentLoaded', initialize);
