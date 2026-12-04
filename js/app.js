'use strict';

/* =========================================================
   HOMEHUB - APARTMENT MANAGEMENT
   Vanilla JavaScript + LocalStorage
   ========================================================= */

const STORAGE_KEY = 'homehub_apartment_management_v1';
const AUTH_STORAGE_KEY = 'homehub_auth_session_v1';
const MS_PER_DAY = 86_400_000;

const DEFAULT_AUTH_USERS = [
  { username: 'admin', password: 'admin123', role: 'admin', name: 'Luca Ngo' },
  { username: 'staff', password: 'staff123', role: 'staff', name: 'Minh Trần' },
  { username: 'customer', password: 'customer123', role: 'customer', name: 'Thảo Lê', tenantId: 'ten-03' },
  { username: 'viewer', password: 'viewer123', role: 'customer', name: 'Thảo Lê', tenantId: 'ten-03' }
];
const USERS_STORAGE_KEY = 'homehub_users_v1';

function loadAuthUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length && saved.some(user => user.role === 'admin') && saved.every(user =>
      user && typeof user.username === 'string' && typeof user.password === 'string'
      && typeof user.name === 'string' && ['admin', 'staff', 'customer'].includes(user.role)
    )) return saved;
  } catch (error) {
    console.warn('Không thể đọc danh sách tài khoản:', error);
  }
  const defaults = DEFAULT_AUTH_USERS.map(user => ({ ...user }));
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
  return defaults;
}

function saveAuthUsers() {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(AUTH_USERS));
}

const AUTH_USERS = loadAuthUsers();

const roleLabels = {
  admin: 'Quản trị viên',
  staff: 'Nhân viên',
  customer: 'Khách hàng'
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
        { id: 'ten-01', name: 'Nguyễn Minh Anh', email: 'minhanh@example.com', phone: '0901 234 567', idNumber: '079201001234', address: 'Quận 3, TP. Hồ Chí Minh', moveIn: addMonths(-9), agentId: 'staff' },
        { id: 'ten-02', name: 'Trần Hoàng Nam', email: 'hoangnam@example.com', phone: '0912 345 678', idNumber: '079199009876', address: 'Thủ Đức, TP. Hồ Chí Minh', moveIn: addMonths(-5), agentId: 'staff' },
        { id: 'ten-03', name: 'Lê Thảo Vy', email: 'thaovy@example.com', phone: '0987 654 321', idNumber: '001302004567', address: 'Cầu Giấy, Hà Nội', moveIn: addMonths(-3) },
        { id: 'ten-04', name: 'Phạm Quốc Bảo', email: 'quocbao@example.com', phone: '0938 111 222', idNumber: '079198008888', address: 'Quận 7, TP. Hồ Chí Minh', moveIn: addMonths(-7), agentId: 'staff' },
        { id: 'ten-05', name: 'Đỗ Ngọc Linh', email: 'ngoclinh@example.com', phone: '0909 555 666', idNumber: '048300007777', address: 'Hải Châu, Đà Nẵng', moveIn: addMonths(-1) }
      ],
      leases: [
        { id: 'HD-1001', apartmentId: 'apt-a101', tenantId: 'ten-01', agentId: 'staff', startDate: addMonths(-9), endDate: addDays(42), rent: 12500000, deposit: 25000000, commissionRate: 5, notes: '' },
        { id: 'HD-1002', apartmentId: 'apt-a102', tenantId: 'ten-02', agentId: 'staff', startDate: addMonths(-5), endDate: addMonths(7), rent: 7800000, deposit: 15600000, commissionRate: 5, notes: '' },
        { id: 'HD-1003', apartmentId: 'apt-b201', tenantId: 'ten-03', startDate: addMonths(-3), endDate: addMonths(9), rent: 13200000, deposit: 26400000, notes: '' },
        { id: 'HD-1004', apartmentId: 'apt-b305', tenantId: 'ten-04', agentId: 'staff', startDate: addMonths(-7), endDate: addDays(18), rent: 9600000, deposit: 19200000, commissionRate: 5, notes: '' },
        { id: 'HD-1005', apartmentId: 'apt-d502', tenantId: 'ten-05', startDate: addMonths(-1), endDate: addMonths(11), rent: 32000000, deposit: 64000000, notes: '' }
      ],
      payments: [
        { id: 'GD-2001', leaseId: 'HD-1001', period: currentPeriod(), dueDate: addDays(-3), amount: 12500000, paidDate: addDays(-5), status: 'paid' },
        { id: 'GD-2002', leaseId: 'HD-1002', period: currentPeriod(), dueDate: addDays(-2), amount: 7800000, paidDate: addDays(-2), status: 'paid' },
        { id: 'GD-2003', leaseId: 'HD-1003', period: currentPeriod(), dueDate: addDays(2), amount: 13200000, paidDate: '', status: 'unpaid' },
        { id: 'GD-2004', leaseId: 'HD-1004', period: currentPeriod(), dueDate: addDays(-6), amount: 9600000, paidDate: '', status: 'unpaid' },
        { id: 'GD-2005', leaseId: 'HD-1005', period: currentPeriod(), dueDate: addDays(4), amount: 32000000, paidDate: addDays(-1), status: 'paid' },
        { id: 'GD-1999', leaseId: 'HD-1001', period: currentPeriod(-1), dueDate: addDays(-33), amount: 12500000, paidDate: addDays(-35), status: 'paid' }
      ],
      apartmentLocks: [],
      contractRequests: [],
      supportRequests: [],
      schemaVersion: 2
    };
  }

  load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.apartments && parsed.tenants && parsed.leases && parsed.payments) {
          if (!parsed.schemaVersion) {
            const ownedTenantIds = new Set(['ten-01', 'ten-02', 'ten-04']);
            const ownedLeaseIds = new Set(['HD-1001', 'HD-1002', 'HD-1004']);
            parsed.tenants.forEach(tenant => {
              if (ownedTenantIds.has(tenant.id)) tenant.agentId ||= 'staff';
            });
            parsed.leases.forEach(lease => {
              if (ownedLeaseIds.has(lease.id)) lease.agentId ||= 'staff';
              lease.commissionRate ??= 5;
            });
            parsed.schemaVersion = 2;
          }
          parsed.apartmentLocks ||= [];
          parsed.contractRequests ||= [];
          parsed.supportRequests ||= [];
          return parsed;
        }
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
  get apartmentLocks() { return this.data.apartmentLocks; }
  get contractRequests() { return this.data.contractRequests; }
  get supportRequests() { return this.data.supportRequests; }

  apartment(id) { return this.apartments.find(item => item.id === id); }
  tenant(id) { return this.tenants.find(item => item.id === id); }
  lease(id) { return this.leases.find(item => item.id === id); }

  activeLockForApartment(apartmentId) {
    const now = Date.now();
    return this.apartmentLocks.find(lock => lock.apartmentId === apartmentId && lock.status === 'active' && lock.expiresAt > now);
  }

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
    if (this.activeLeaseForApartment(apartment.id)) return 'occupied';
    if (this.activeLockForApartment(apartment.id)) return 'reserved';
    return 'vacant';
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
  dashboard: 'Tổng quan', apartments: 'Căn hộ', tenants: 'Khách thuê', leases: 'Hợp đồng',
  payments: 'Thanh toán', requests: 'Yêu cầu hợp đồng', reports: 'Doanh thu & hoa hồng',
  support: 'Hỗ trợ & khiếu nại', users: 'Nhân viên & phân quyền'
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
  if (['support', 'complaint'].includes(type)) return role === 'customer' && !id;
  if (role === 'admin') return true;
  if (role === 'staff') {
    if (type === 'tenant' && id) return manager.tenant(id)?.agentId === getSession().username;
    return ['tenant', 'contractRequest'].includes(type) || (type === 'lock' && !id);
  }
  if (role === 'customer') return !id && ['support', 'complaint'].includes(type);
  return false;
}

function canDelete() {
  return getSession()?.role === 'admin';
}

function canReset() {
  return getSession()?.role === 'admin';
}

function allowedViews(role = getSession()?.role) {
  if (role === 'admin') return ['dashboard', 'apartments', 'tenants', 'leases', 'payments', 'requests', 'reports', 'support', 'users'];
  if (role === 'staff') return ['apartments', 'tenants', 'requests', 'reports'];
  if (role === 'customer') return ['apartments', 'leases', 'support'];
  return [];
}

function isStaff() {
  return getSession()?.role === 'staff';
}

function isCustomer() {
  return getSession()?.role === 'customer';
}

function customerTenantId() {
  return getSession()?.tenantId || '';
}

function salesEmployeeLabel(username) {
  const employee = AUTH_USERS.find(user => user.username === username && user.role === 'staff');
  return employee?.name || (username ? 'Nhân viên không còn hoạt động' : 'Chưa ghi nhận nhân viên sale');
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

function apartmentActionButtons(apartment) {
  const lock = manager.activeLockForApartment(apartment.id);
  const admin = getSession()?.role === 'admin';
  const staff = isStaff();
  const buttons = [];

  if (admin) {
    buttons.push(`<button class="action-btn" type="button" data-edit="apartment" data-id="${apartment.id}" title="Chỉnh sửa căn hộ">✎</button>`);
    buttons.push(`<button class="action-btn delete" type="button" data-delete="apartment" data-id="${apartment.id}" title="Xóa căn hộ">⌫</button>`);
  }
  if ((admin || staff) && ['vacant', 'reserved'].includes(manager.apartmentStatus(apartment))) {
    if (lock) {
      if (admin || lock.userId === getSession().username) {
        buttons.push(`<button class="action-btn delete" type="button" data-unlock-apartment="${apartment.id}" title="Mở khóa căn hộ">🔓</button>`);
      }
      if (staff && lock.userId === getSession().username) {
        buttons.push(`<button class="action-btn" type="button" data-new-contract-request="${apartment.id}" title="Gửi yêu cầu tạo hợp đồng">➜</button>`);
      }
    } else {
      buttons.push(`<button class="action-btn" type="button" data-lock-apartment="${apartment.id}" title="${staff ? 'Giữ căn trong 30 phút' : 'Giữ căn chờ cọc'}">🔒</button>`);
    }
  }
  return buttons.length ? `<div class="actions">${buttons.join('')}</div>` : '';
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
  occupied: 'Đang thuê', vacant: 'Còn trống', reserved: 'Đang giữ cọc', maintenance: 'Bảo trì',
  active: 'Đang hiệu lực', expiring: 'Sắp hết hạn', expired: 'Đã hết hạn', upcoming: 'Sắp bắt đầu',
  paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán', overdue: 'Quá hạn',
  pending: 'Chờ duyệt', rejected: 'Từ chối', resolved: 'Đã xử lý', open: 'Mới tiếp nhận', in_progress: 'Đang xử lý'
};

function statusBadge(status) {
  const cssStatus = status === 'upcoming' ? 'unpaid' : status;
  return `<span class="status-badge ${cssStatus}">${statusLabels[status] || status}</span>`;
}

function emptyRow(colspan, message) {
  return `<tr><td class="empty-state" colspan="${colspan}"><span>⌕</span>${escapeHTML(message)}</td></tr>`;
}

function renderAll() {
  const role = getSession()?.role;
  const views = allowedViews(role);
  if (views.includes('dashboard')) renderDashboard();
  if (views.includes('apartments')) renderApartments();
  if (views.includes('tenants')) renderTenants();
  if (views.includes('leases')) renderLeases();
  if (views.includes('payments')) renderPayments();
  if (views.includes('requests')) renderContractRequests();
  if (views.includes('reports')) renderReports();
  if (views.includes('support')) renderSupportRequests();
  if (views.includes('users')) renderUsers();

  const visibleTenantCount = isStaff()
    ? manager.tenants.filter(tenant => tenant.agentId === getSession().username).length
    : isCustomer() ? 0 : manager.tenants.length;
  const visibleApartmentCount = isCustomer()
    ? new Set(manager.leases.filter(lease => lease.tenantId === customerTenantId()).map(lease => lease.apartmentId)).size
    : manager.apartments.length;
  $('#apartmentNavCount').textContent = visibleApartmentCount;
  $('#tenantNavCount').textContent = visibleTenantCount;
  $('#contractRequestNavCount').textContent = manager.contractRequests.filter(item =>
    item.status === 'pending' && (role === 'admin' || item.agentId === getSession()?.username)
  ).length;
  $('#supportNavCount').textContent = manager.supportRequests.filter(item =>
    ['open', 'in_progress'].includes(item.status) && (role === 'admin' || item.tenantId === customerTenantId())
  ).length;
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
    if (isCustomer() && lease?.tenantId !== customerTenantId()) return false;
    const matchesQuery = normalize(`${apartment.unitNumber} ${apartment.building} ${apartment.type} ${tenant?.name || ''}`).includes(query);
    const matchesStatus = state.apartmentFilter === 'all' || status === state.apartmentFilter;
    return matchesQuery && matchesStatus;
  }).sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, 'vi'));

  $('#apartmentCountLabel').textContent = `${items.length} căn hộ`;
  $('#apartmentsTableBody').innerHTML = items.length ? items.map(apartment => {
    const lease = manager.activeLeaseForApartment(apartment.id);
    const lock = manager.activeLockForApartment(apartment.id);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const status = manager.apartmentStatus(apartment);
    return `<tr>
      <td><div class="entity-cell"><span class="entity-avatar apartment">${escapeHTML(apartment.unitNumber.slice(0, 2))}</span><div><strong>${escapeHTML(apartment.unitNumber)}</strong><small>ID: ${escapeHTML(apartment.id)}</small></div></div></td>
      <td>${escapeHTML(apartment.building)}</td><td>${escapeHTML(apartment.type)}</td><td>${Number(apartment.area)} m²</td>
      <td><strong>${formatCurrency(apartment.rent)}</strong></td>
      <td>${isStaff() ? '—' : tenant ? escapeHTML(tenant.name) : '<span style="color:#9aa3b1">Chưa có</span>'}</td>
      <td>${statusBadge(status)}${lock ? `<br><small>${escapeHTML(AUTH_USERS.find(user => user.username === lock.userId)?.name || lock.userId)} · đến ${new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(lock.expiresAt))}</small>` : ''}</td>
      <td>${apartmentActionButtons(apartment)}</td>
    </tr>`;
  }).join('') : emptyRow(8, 'Không tìm thấy căn hộ phù hợp.');
}

function renderTenants() {
  const query = normalize(state.searches.tenants);
  const items = manager.tenants.filter(tenant => {
    if (isStaff() && tenant.agentId !== getSession().username) return false;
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
    if (isCustomer() && lease.tenantId !== customerTenantId()) return false;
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
      <td>${formatDate(lease.startDate)} → ${formatDate(lease.endDate)}</td><td><strong>${formatCurrency(lease.rent)}</strong></td>
      <td>${escapeHTML(salesEmployeeLabel(lease.agentId))}</td><td>${statusBadge(status)}</td>
      <td>${actionButtons('lease', lease.id)}</td>
    </tr>`;
  }).join('') : emptyRow(8, 'Không tìm thấy hợp đồng phù hợp.');
}

function renderPayments() {
  const query = normalize(state.searches.payments);
  const items = manager.payments.filter(payment => {
    const lease = manager.lease(payment.leaseId);
    const tenant = lease ? manager.tenant(lease.tenantId) : null;
    const apartment = lease ? manager.apartment(lease.apartmentId) : null;
    const status = manager.paymentStatus(payment);
    if (isCustomer() && lease?.tenantId !== customerTenantId()) return false;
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
      <td>${escapeHTML(salesEmployeeLabel(lease?.agentId || payment.agentId))}</td>
      <td><strong>${formatCurrency(payment.amount)}</strong>${payment.paidDate ? `<br><small>Thu ngày ${formatDate(payment.paidDate)}</small>` : ''}</td><td>${statusBadge(status)}</td>
      <td>${paymentActionButtons(payment)}</td>
    </tr>`;
  }).join('') : emptyRow(9, 'Không tìm thấy giao dịch phù hợp.');
}

function paymentActionButtons(payment) {
  const actions = [];
  if (getSession()?.role === 'admin') {
    actions.push(`<button class="action-btn" type="button" data-invoice="${payment.id}" title="Xuất hóa đơn">▧</button>`);
  }
  const generic = actionButtons('payment', payment.id);
  if (generic) actions.push(generic.replace(/^<div class="actions">|<\/div>$/g, ''));
  return actions.length ? `<div class="actions">${actions.join('')}</div>` : '';
}

function renderContractRequests() {
  const session = getSession();
  const requests = manager.contractRequests
    .filter(item => session.role !== 'staff' || item.agentId === session.username)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $('#contractRequestsBody').innerHTML = requests.length ? requests.map(request => {
    const apartment = manager.apartment(request.apartmentId);
    const agent = AUTH_USERS.find(user => user.username === request.agentId);
    const actions = session.role === 'admin' && request.status === 'pending'
      ? `<div class="actions"><button class="action-btn" type="button" data-approve-contract="${request.id}" title="Duyệt và tạo hợp đồng">✓</button><button class="action-btn delete" type="button" data-reject-contract="${request.id}" title="Từ chối">×</button></div>`
      : '';
    return `<tr>
      <td><strong>${escapeHTML(request.id)}</strong></td>
      <td>${escapeHTML(request.tenantName)}<br><small>${escapeHTML(request.tenantPhone || request.tenantEmail || '')}</small></td>
      <td>${escapeHTML(apartment?.unitNumber || '—')}</td>
      <td>${formatDate(request.startDate)} → ${formatDate(request.endDate)}</td>
      <td>${formatCurrency(request.rent)} / ${formatCurrency(request.deposit)}</td>
      <td>${escapeHTML(agent?.name || request.agentId)}</td>
      <td>${statusBadge(request.status)}</td><td>${actions}</td>
    </tr>`;
  }).join('') : emptyRow(8, 'Chưa có yêu cầu hợp đồng.');
}

function renderReports() {
  const role = getSession()?.role;
  const staffUsers = AUTH_USERS.filter(user => user.role === 'staff');
  const reportUsers = role === 'staff' ? staffUsers.filter(user => user.username === getSession().username) : staffUsers;
  const rows = reportUsers.map(user => {
    const deals = manager.leases.filter(lease => lease.agentId === user.username);
    const revenue = deals.reduce((sum, lease) => sum + Number(lease.rent || 0), 0);
    const commission = deals.reduce((sum, lease) => sum + Number(lease.rent || 0) * (Number(lease.commissionRate ?? 5) / 100), 0);
    return { user, deals, revenue, commission };
  });
  const revenue = rows.reduce((sum, row) => sum + row.revenue, 0);
  const deals = rows.reduce((sum, row) => sum + row.deals.length, 0);
  const commission = rows.reduce((sum, row) => sum + row.commission, 0);

  if (role === 'staff') {
    $('#reportsHeading').textContent = 'Deal & hoa hồng của tôi';
    $('#reportsDescription').textContent = 'Doanh thu là tổng tiền thuê hàng tháng của các hợp đồng được ghi nhận cho bạn.';
    $('#reportMetricOneLabel').textContent = 'Doanh thu deal/tháng';
    $('#reportMetricTwoLabel').textContent = 'Số hợp đồng';
    $('#reportMetricThreeLabel').textContent = 'Hoa hồng dự kiến';
  } else {
    $('#reportsHeading').textContent = 'Báo cáo doanh thu';
    $('#reportsDescription').textContent = 'Tổng hợp doanh thu deal và hoa hồng dự kiến theo nhân viên.';
    $('#reportMetricOneLabel').textContent = 'Doanh thu deal/tháng';
    $('#reportMetricTwoLabel').textContent = 'Số hợp đồng';
    $('#reportMetricThreeLabel').textContent = 'Tổng hoa hồng dự kiến';
  }
  $('#reportMetricOne').textContent = formatCurrency(revenue);
  $('#reportMetricTwo').textContent = deals;
  $('#reportMetricThree').textContent = formatCurrency(commission);
  $('#reportsBody').innerHTML = rows.length ? rows.map(row => `<tr>
    <td>${escapeHTML(row.user.name)}</td><td>${row.deals.length}</td>
    <td>${formatCurrency(row.revenue)}</td><td>${formatCurrency(row.commission)}</td>
  </tr>`).join('') : emptyRow(4, 'Chưa có hợp đồng được ghi nhận.');
}

function renderSupportRequests() {
  const session = getSession();
  const requests = manager.supportRequests
    .filter(item => session.role !== 'customer' || item.tenantId === session.tenantId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $('#supportRequestsBody').innerHTML = requests.length ? requests.map(request => {
    const apartment = manager.apartment(request.apartmentId);
    const actions = session.role === 'admin' && !['resolved', 'rejected'].includes(request.status)
      ? `<div class="actions"><button class="action-btn" type="button" data-resolve-support="${request.id}" title="Đánh dấu đã xử lý">✓</button></div>`
      : '';
    return `<tr>
      <td><strong>${escapeHTML(request.id)}</strong></td>
      <td>${request.type === 'complaint' ? 'Khiếu nại' : 'Hỗ trợ'}</td>
      <td>${escapeHTML(request.title)}<br><small>${escapeHTML(request.message)}</small></td>
      <td>${escapeHTML(apartment?.unitNumber || '—')}</td>
      <td>${formatDate(request.createdAt.slice(0, 10))}</td>
      <td>${statusBadge(request.status)}</td><td>${actions}</td>
    </tr>`;
  }).join('') : emptyRow(7, 'Chưa có yêu cầu hỗ trợ hoặc khiếu nại.');
}

function renderUsers() {
  const users = [...AUTH_USERS].sort((a, b) => {
    const roleOrder = { admin: 0, staff: 1, customer: 2 };
    return roleOrder[a.role] - roleOrder[b.role] || a.name.localeCompare(b.name, 'vi');
  });
  $('#usersCountLabel').textContent = `${users.length} tài khoản`;
  $('#usersTableBody').innerHTML = users.length ? users.map(user => {
    const tenant = user.tenantId ? manager.tenant(user.tenantId) : null;
    return `<tr>
      <td><div class="entity-cell"><span class="entity-avatar">${escapeHTML(initials(user.name))}</span><div><strong>${escapeHTML(user.name)}</strong><small>@${escapeHTML(user.username)}</small></div></div></td>
      <td>${escapeHTML(roleLabels[user.role])}</td>
      <td>${escapeHTML(tenant?.name || '—')}</td>
      <td><div class="actions"><button class="action-btn" type="button" data-edit="user" data-id="${escapeHTML(user.username)}" title="Sửa tài khoản và quyền">✎</button>${user.username !== getSession()?.username ? `<button class="action-btn delete" type="button" data-delete-user="${escapeHTML(user.username)}" title="Xóa tài khoản">⌫</button>` : ''}</div></td>
    </tr>`;
  }).join('') : emptyRow(4, 'Chưa có tài khoản.');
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
  const readonly = options.readonly ? 'readonly' : '';
  return `<div class="form-group${full}"><label for="field-${name}">${escapeHTML(label)} ${required ? '<span class="required">*</span>' : ''}</label><input id="field-${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" ${required} ${min} ${placeholder} ${readonly}>${hint}</div>`;
}

function selectGroup(name, label, value, options, settings = {}) {
  const required = settings.required === false ? '' : 'required';
  const full = settings.full ? ' full' : '';
  const disabled = settings.disabled ? 'disabled' : '';
  return `<div class="form-group${full}"><label for="field-${name}">${escapeHTML(label)} ${required ? '<span class="required">*</span>' : ''}</label><select id="field-${name}" name="${name}" ${required} ${disabled}>${options.map(option => `<option value="${escapeHTML(option.value)}" ${String(option.value) === String(value) ? 'selected' : ''}>${escapeHTML(option.label)}</option>`).join('')}</select></div>`;
}

function openEntityModal(type, id = '') {
  if (!canCreateEdit(type, id)) {
    showToast('Không có quyền', 'Vai trò hiện tại không được thực hiện thao tác này.', 'error');
    return;
  }
  state.modal = { type, id };
  const editing = Boolean(id) && type !== 'contractRequest';
  const titleMap = {
    apartment: 'căn hộ', tenant: 'khách thuê', lease: 'hợp đồng', payment: 'thanh toán',
    contractRequest: 'yêu cầu tạo hợp đồng', support: 'yêu cầu hỗ trợ', complaint: 'khiếu nại', user: 'tài khoản'
  };
  $('#modalEyebrow').textContent = editing ? 'CHỈNH SỬA THÔNG TIN' : 'TẠO BẢN GHI MỚI';
  $('#modalTitle').textContent = `${editing ? 'Cập nhật' : 'Thêm'} ${titleMap[type]}`;
  $('#modalSubmit').textContent = editing ? 'Lưu thay đổi' : 'Tạo mới';

  if (type === 'apartment') buildApartmentForm(id);
  if (type === 'tenant') buildTenantForm(id);
  if (type === 'lease') buildLeaseForm(id);
  if (type === 'payment') buildPaymentForm(id);
  if (type === 'contractRequest') buildContractRequestForm(id);
  if (type === 'support' || type === 'complaint') buildSupportForm(type);
  if (type === 'user') buildUserForm(id);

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
  const agents = AUTH_USERS.filter(user => user.role === 'staff');
  $('#modalFields').innerHTML =
    formGroup('name', 'Họ và tên', 'text', item.name, { full: true, placeholder: 'Nguyễn Văn A' }) +
    formGroup('email', 'Email', 'email', item.email, { placeholder: 'name@example.com' }) +
    formGroup('phone', 'Số điện thoại', 'tel', item.phone, { placeholder: '09xx xxx xxx' }) +
    formGroup('idNumber', 'Số CCCD/Hộ chiếu', 'text', item.idNumber) +
    formGroup('moveIn', 'Ngày chuyển vào', 'date', item.moveIn) +
    (getSession()?.role === 'admin'
      ? selectGroup('agentId', 'Nhân viên phụ trách', item.agentId || '', [{ value: '', label: 'Chưa phân công' }, ...agents.map(agent => ({ value: agent.username, label: agent.name }))], { required: false })
      : '') +
    formGroup('address', 'Địa chỉ thường trú', 'text', item.address, { full: true, required: false });
}

function salesField(agentId = '') {
  return `<div class="form-group full sales-assignment">
    <label for="field-agentDisplay">Nhân viên sale phụ trách</label>
    <input id="field-agentDisplay" type="text" value="${escapeHTML(salesEmployeeLabel(agentId))}" readonly>
    <input id="field-agentId" name="agentId" type="hidden" value="${escapeHTML(agentId)}">
  </div>`;
}

function updateSalesField(agentId = '') {
  const display = $('#field-agentDisplay');
  const value = $('#field-agentId');
  if (display) display.value = salesEmployeeLabel(agentId);
  if (value) value.value = agentId;
}

function buildUserForm(username = '') {
  const user = username ? AUTH_USERS.find(item => item.username === username) : null;
  if (username && !user) throw new Error('Không tìm thấy tài khoản.');
  const isCurrentUser = user?.username === getSession()?.username;
  const tenantOptions = [
    { value: '', label: 'Chọn khách thuê liên kết' },
    ...manager.tenants.map(tenant => ({ value: tenant.id, label: `${tenant.name} — ${tenant.phone}` }))
  ];
  $('#modalFields').innerHTML =
    formGroup('username', 'Tên đăng nhập', 'text', user?.username || '', {
      readonly: Boolean(user),
      placeholder: 'Ví dụ: nhanvien02',
      hint: user ? 'Tên đăng nhập không thể thay đổi.' : 'Dùng làm tên đăng nhập.'
    }) +
    formGroup('name', 'Họ và tên', 'text', user?.name || '', { placeholder: 'Nguyễn Văn A' }) +
    formGroup('password', 'Mật khẩu', 'password', '', {
      required: !user,
      hint: user ? 'Để trống nếu không muốn đổi mật khẩu.' : 'Tối thiểu 6 ký tự.'
    }) +
    selectGroup('role', 'Vai trò', user?.role || 'staff', [
      { value: 'admin', label: roleLabels.admin },
      { value: 'staff', label: roleLabels.staff },
      { value: 'customer', label: roleLabels.customer }
    ], { disabled: isCurrentUser }) +
    selectGroup('tenantId', 'Hồ sơ khách thuê', user?.tenantId || '', tenantOptions, { required: false });
  if (isCurrentUser) {
    $('#modalFields').insertAdjacentHTML('beforeend', '<small class="form-hint full">Không thể tự thay đổi vai trò tài khoản đang đăng nhập.</small>');
  }
}

function buildLeaseForm(id) {
  const item = id ? manager.lease(id) : { apartmentId: '', tenantId: '', startDate: toISODate(new Date()), endDate: addMonths(12), rent: '', deposit: '', notes: '' };
  const tenant = item.tenantId ? manager.tenant(item.tenantId) : null;
  const salesStaff = AUTH_USERS.filter(user => user.role === 'staff');
  const availableApartments = manager.apartments.filter(apartment => {
    const otherLease = manager.activeLeaseForApartment(apartment.id, id);
    return (!otherLease && apartment.baseStatus !== 'maintenance') || apartment.id === item.apartmentId;
  });
  const apartmentOptions = [{ value: '', label: 'Chọn căn hộ' }, ...availableApartments.map(apartment => ({ value: apartment.id, label: `${apartment.unitNumber} — ${apartment.building}` }))];
  const apartmentLock = item.apartmentId ? manager.activeLockForApartment(item.apartmentId) : null;
  const agentId = item.agentId || apartmentLock?.userId || tenant?.agentId || (isStaff() ? getSession().username : '');
  $('#modalFields').innerHTML =
    selectGroup('apartmentId', 'Căn hộ', item.apartmentId, apartmentOptions) +
    formGroup('tenantName', 'Tên khách thuê', 'text', tenant?.name || '', { placeholder: 'Người thuê tự nhập họ và tên' }) +
    formGroup('tenantEmail', 'Email khách thuê', 'email', tenant?.email || '', { required: false, placeholder: 'name@example.com' }) +
    formGroup('tenantPhone', 'Số điện thoại', 'tel', tenant?.phone || '', { required: false, placeholder: '09xx xxx xxx' }) +
    formGroup('startDate', 'Ngày bắt đầu', 'date', item.startDate) +
    formGroup('endDate', 'Ngày kết thúc', 'date', item.endDate) +
    formGroup('rent', 'Giá thuê/tháng (VNĐ)', 'number', item.rent, { min: 0 }) +
    formGroup('deposit', 'Tiền đặt cọc (VNĐ)', 'number', item.deposit, { min: 0 }) +
    (getSession()?.role === 'admin'
      ? selectGroup('agentId', 'Nhân viên sale phụ trách', agentId, [
        { value: '', label: 'Chưa phân công' },
        ...salesStaff.map(user => ({ value: user.username, label: user.name }))
      ], { required: false })
      : salesField(agentId)) +
    (getSession()?.role === 'admin' ? formGroup('commissionRate', 'Hoa hồng nhân viên (%)', 'number', item.commissionRate ?? 5, { min: 0 }) : '') +
    `<div class="form-group full"><label for="field-notes">Điều khoản/Ghi chú</label><textarea id="field-notes" name="notes" placeholder="Ghi chú thêm...">${escapeHTML(item.notes || '')}</textarea></div>`;

  $('#field-apartmentId').addEventListener('change', event => {
    const apartment = manager.apartment(event.target.value);
    const lock = apartment ? manager.activeLockForApartment(apartment.id) : null;
    const inferredAgentId = item.agentId || lock?.userId || tenant?.agentId || (isStaff() ? getSession().username : '');
    const agentSelect = $('#field-agentId');
    if (getSession()?.role === 'admin' && agentSelect && !item.agentId) agentSelect.value = inferredAgentId;
    else updateSalesField(inferredAgentId);
    if (apartment && !$('#field-rent').value) {
      $('#field-rent').value = apartment.rent;
      $('#field-deposit').value = apartment.rent * 2;
    }
  });
}

function buildPaymentForm(id) {
  const item = id ? manager.payments.find(payment => payment.id === id) : { leaseId: '', period: currentPeriod(), dueDate: addDays(5), amount: '', paidDate: '', status: 'unpaid' };
  const selectedLease = manager.lease(item.leaseId);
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
    salesField(selectedLease?.agentId || '') +
    selectGroup('status', 'Trạng thái', item.status, [{ value: 'unpaid', label: 'Chưa thanh toán' }, { value: 'paid', label: 'Đã thanh toán' }]) +
    formGroup('paidDate', 'Ngày thanh toán', 'date', item.paidDate, { required: false, hint: 'Bắt buộc khi trạng thái là Đã thanh toán.' });

  $('#field-leaseId').addEventListener('change', event => {
    const lease = manager.lease(event.target.value);
    if (lease) {
      $('#field-amount').value = lease.rent;
      updateSalesField(lease.agentId || '');
    }
  });
  $('#field-status').addEventListener('change', event => {
    if (event.target.value === 'paid' && !$('#field-paidDate').value) $('#field-paidDate').value = toISODate(new Date());
  });
}

function buildContractRequestForm(apartmentId = '') {
  const lockedApartments = manager.apartments.filter(apartment => {
    const lock = manager.activeLockForApartment(apartment.id);
    return lock?.userId === getSession().username;
  });
  const options = lockedApartments.map(apartment => ({
    value: apartment.id,
    label: `${apartment.unitNumber} — ${apartment.building}`
  }));
  $('#modalFields').innerHTML =
    selectGroup('apartmentId', 'Căn hộ đang giữ', apartmentId, options) +
    salesField(getSession().username) +
    formGroup('tenantName', 'Tên khách hàng', 'text', '', { placeholder: 'Nguyễn Văn A' }) +
    formGroup('tenantPhone', 'Số điện thoại', 'tel', '', { placeholder: '09xx xxx xxx' }) +
    formGroup('tenantEmail', 'Email', 'email', '', { required: false, placeholder: 'name@example.com' }) +
    formGroup('startDate', 'Ngày bắt đầu', 'date', toISODate(new Date())) +
    formGroup('endDate', 'Ngày kết thúc', 'date', addMonths(12)) +
    formGroup('rent', 'Giá thuê/tháng (VNĐ)', 'number', '', { min: 0 }) +
    formGroup('deposit', 'Tiền cọc (VNĐ)', 'number', '', { min: 0 }) +
    `<div class="form-group full"><label for="field-notes">Ghi chú cho quản trị viên</label><textarea id="field-notes" name="notes" placeholder="Thông tin cần lưu ý..."></textarea></div>`;
  $('#field-apartmentId').addEventListener('change', event => {
    const apartment = manager.apartment(event.target.value);
    if (apartment && !$('#field-rent').value) {
      $('#field-rent').value = apartment.rent;
      $('#field-deposit').value = apartment.rent * 2;
    }
  });
}

function buildSupportForm(type) {
  const tenantId = customerTenantId();
  const apartments = manager.leases
    .filter(lease => lease.tenantId === tenantId)
    .map(lease => manager.apartment(lease.apartmentId))
    .filter(Boolean);
  const apartmentOptions = [{ value: '', label: 'Chọn căn hộ (không bắt buộc)' }, ...apartments.map(apartment => ({
    value: apartment.id, label: `${apartment.unitNumber} — ${apartment.building}`
  }))];
  $('#modalFields').innerHTML =
    formGroup('title', 'Tiêu đề', 'text', '', { full: true, placeholder: type === 'complaint' ? 'Nội dung khiếu nại' : 'Bạn cần hỗ trợ việc gì?' }) +
    selectGroup('apartmentId', 'Căn hộ liên quan', '', apartmentOptions, { required: false }) +
    `<div class="form-group full"><label for="field-message">Nội dung <span class="required">*</span></label><textarea id="field-message" name="message" required placeholder="Mô tả chi tiết yêu cầu..."></textarea></div>`;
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
  const editing = Boolean(id) && type !== 'contractRequest';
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
    if (type === 'contractRequest') saveContractRequest(values);
    if (type === 'support' || type === 'complaint') saveSupportRequest(values, type);
    if (type === 'user') saveUser(values, id);
    closeFormModal();
    if (type === 'user') {
      applyPermissions();
      switchView(state.currentView, false);
    }
    renderAll();
    showToast(editing ? 'Đã cập nhật dữ liệu' : 'Đã thêm dữ liệu mới', 'Các thay đổi đã được lưu trên trình duyệt.');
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
  const duplicateEmail = values.email.trim() && manager.tenants.find(item => normalize(item.email) === normalize(values.email.trim()) && item.id !== id);
  if (duplicateEmail) throw new Error('Email này đã được sử dụng bởi khách thuê khác.');
  const old = id ? manager.tenant(id) : null;
  manager.upsert('tenants', {
    id: id || uid('ten'), name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(),
    idNumber: values.idNumber.trim(), address: values.address.trim(), moveIn: values.moveIn,
    agentId: values.agentId || old?.agentId || (isStaff() ? getSession().username : '')
  });
}

function saveUser(values, username) {
  if (getSession()?.role !== 'admin') throw new Error('Chỉ quản trị viên được quản lý tài khoản.');
  const oldUser = username ? AUTH_USERS.find(user => user.username === username) : null;
  const nextUsername = oldUser?.username || values.username.trim();
  const role = oldUser?.username === getSession().username
    ? oldUser.role
    : values.role;
  const name = values.name.trim();
  const password = values.password || oldUser?.password || '';
  if (!/^[a-zA-Z0-9._-]{3,30}$/.test(nextUsername)) throw new Error('Tên đăng nhập cần 3–30 ký tự, chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.');
  if (!name) throw new Error('Vui lòng nhập họ tên.');
  if (!['admin', 'staff', 'customer'].includes(role)) throw new Error('Vai trò không hợp lệ.');
  if (password.length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
  if (!oldUser && AUTH_USERS.some(user => user.username.toLowerCase() === nextUsername.toLowerCase())) {
    throw new Error('Tên đăng nhập đã được sử dụng.');
  }
  if (role === 'customer' && !manager.tenant(values.tenantId || oldUser?.tenantId)) {
    throw new Error('Hãy liên kết tài khoản khách hàng với hồ sơ khách thuê.');
  }
  const tenantId = role === 'customer' ? values.tenantId || oldUser?.tenantId : '';
  if (tenantId && AUTH_USERS.some(user => user.username !== username && user.role === 'customer' && user.tenantId === tenantId)) {
    throw new Error('Khách thuê này đã được liên kết với một tài khoản khác.');
  }
  const updated = { username: nextUsername, password, name, role, ...(tenantId ? { tenantId } : {}) };
  if (oldUser) Object.assign(oldUser, updated);
  else AUTH_USERS.push(updated);
  saveAuthUsers();
}

function requestDeleteUser(username) {
  if (getSession()?.role !== 'admin') return;
  if (username === getSession().username) {
    showToast('Không thể xóa tài khoản', 'Bạn không thể xóa tài khoản đang đăng nhập.', 'error');
    return;
  }
  const user = AUTH_USERS.find(item => item.username === username);
  if (!user) return;
  $('#confirmTitle').textContent = `Xóa tài khoản ${user.name}?`;
  $('#confirmMessage').textContent = 'Tài khoản sẽ không thể đăng nhập. Lịch sử hợp đồng vẫn được giữ lại.';
  state.confirmAction = () => deleteUser(username);
  openConfirm();
}

function deleteUser(username) {
  const user = AUTH_USERS.find(item => item.username === username);
  if (!user || getSession()?.role !== 'admin') return;
  if (user.role === 'admin' && AUTH_USERS.filter(item => item.role === 'admin').length <= 1) {
    closeConfirm();
    showToast('Không thể xóa tài khoản', 'Hệ thống cần ít nhất một tài khoản quản trị viên.', 'error');
    return;
  }
  AUTH_USERS.splice(AUTH_USERS.indexOf(user), 1);
  saveAuthUsers();
  closeConfirm();
  renderAll();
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
  const apartmentLock = manager.activeLockForApartment(apartment.id);
  const commissionRate = values.commissionRate !== undefined && values.commissionRate !== ''
    ? Number(values.commissionRate)
    : oldLease?.commissionRate ?? 5;
  if (!Number.isFinite(commissionRate) || commissionRate < 0) throw new Error('Hoa hồng phải là số không âm.');
  const email = values.tenantEmail.trim();
  const tenantWithEmail = email
    ? manager.tenants.find(item => normalize(item.email) === normalize(email))
    : null;
  let tenant = tenantWithEmail && tenantWithEmail.id !== oldTenant?.id
    ? tenantWithEmail
    : oldTenant || tenantWithEmail;
  const candidateAgentId = oldLease?.agentId || apartmentLock?.userId || tenant?.agentId || (isStaff() ? getSession().username : '');
  const selectedAgentId = getSession()?.role === 'admin' && values.agentId !== undefined ? values.agentId : candidateAgentId;
  if (selectedAgentId && !AUTH_USERS.some(user => user.username === selectedAgentId && user.role === 'staff')) {
    throw new Error('Nhân viên sale được chọn không hợp lệ.');
  }
  const agentId = selectedAgentId || '';
  if (tenant && manager.activeLeaseForTenant(tenant.id, id)) throw new Error('Khách thuê đã có một hợp đồng hiệu lực.');

  tenant = {
    ...(tenant || {}),
    id: tenant?.id || uid('ten'),
    name: tenantName,
    email: email || tenant?.email || '',
    phone: values.tenantPhone.trim() || tenant?.phone || '',
    idNumber: tenant?.idNumber || '',
    address: tenant?.address || '',
    moveIn: tenant?.moveIn || values.startDate,
    agentId
  };
  const generatedId = id || `HD-${String(Date.now()).slice(-6)}`;
  manager.upsert('tenants', tenant);
  manager.upsert('leases', {
    id: generatedId, apartmentId: values.apartmentId, tenantId: tenant.id,
    agentId,
    startDate: values.startDate, endDate: values.endDate, rent: Number(values.rent),
    deposit: Number(values.deposit), commissionRate, notes: values.notes.trim()
  });
}

function createApartmentLock(apartmentId) {
  const session = getSession();
  const apartment = manager.apartment(apartmentId);
  if (!['admin', 'staff'].includes(session?.role) || !apartment) throw new Error('Không thể giữ căn hộ này.');
  if (manager.apartmentStatus(apartment) !== 'vacant') throw new Error('Căn hộ không còn trống để giữ cọc.');
  const duration = session.role === 'staff' ? 30 * 60_000 : 24 * 60 * 60_000;
  const lock = {
    id: uid('lock'), apartmentId, userId: session.username,
    createdAt: Date.now(), expiresAt: Date.now() + duration, status: 'active'
  };
  manager.upsert('apartmentLocks', lock);
  renderAll();
  showToast('Đã khóa căn hộ', `Thời hạn giữ căn: ${session.role === 'staff' ? '30 phút' : '24 giờ'}.`);
}

function releaseApartmentLock(apartmentId) {
  const lock = manager.activeLockForApartment(apartmentId);
  if (!lock) return;
  if (getSession()?.role !== 'admin' && lock.userId !== getSession()?.username) {
    showToast('Không có quyền', 'Chỉ người tạo khóa hoặc quản trị viên được mở khóa căn hộ.', 'error');
    return;
  }
  manager.upsert('apartmentLocks', { ...lock, status: 'released', releasedAt: Date.now() });
  renderAll();
}

function saveContractRequest(values) {
  const session = getSession();
  if (session?.role !== 'staff') throw new Error('Chỉ nhân viên được gửi yêu cầu hợp đồng.');
  const lock = manager.activeLockForApartment(values.apartmentId);
  if (!lock || lock.userId !== session.username) throw new Error('Bạn cần đang giữ căn hộ để gửi yêu cầu.');
  if (!values.tenantName.trim()) throw new Error('Vui lòng nhập tên khách hàng.');
  if (values.endDate <= values.startDate) throw new Error('Ngày kết thúc phải sau ngày bắt đầu.');
  const request = {
    id: uid('req'), apartmentId: values.apartmentId, agentId: session.username,
    tenantName: values.tenantName.trim(), tenantPhone: values.tenantPhone.trim(),
    tenantEmail: values.tenantEmail.trim(), startDate: values.startDate, endDate: values.endDate,
    rent: Number(values.rent), deposit: Number(values.deposit), notes: values.notes.trim(),
    lockId: lock.id, status: 'pending', createdAt: new Date().toISOString()
  };
  manager.upsert('contractRequests', request);
}

function decideContractRequest(requestId, approved) {
  if (getSession()?.role !== 'admin') {
    showToast('Không có quyền', 'Chỉ quản trị viên được duyệt yêu cầu hợp đồng.', 'error');
    return;
  }
  const request = manager.contractRequests.find(item => item.id === requestId);
  if (!request || request.status !== 'pending') return;
  if (!approved) {
    manager.upsert('contractRequests', { ...request, status: 'rejected', decidedAt: new Date().toISOString() });
    const requestLock = manager.apartmentLocks.find(item => item.id === request.lockId);
    if (requestLock?.status === 'active') manager.upsert('apartmentLocks', { ...requestLock, status: 'released', releasedAt: Date.now() });
    renderAll();
    return;
  }

  const apartment = manager.apartment(request.apartmentId);
  if (!apartment || manager.activeLeaseForApartment(apartment.id)) {
    showToast('Không thể duyệt', 'Căn hộ đã có hợp đồng hoặc không còn tồn tại.', 'error');
    return;
  }
  const activeLock = manager.activeLockForApartment(apartment.id);
  if (activeLock && activeLock.id !== request.lockId) {
    showToast('Không thể duyệt', 'Căn hộ hiện đang được nhân viên khác giữ.', 'error');
    return;
  }
  const existing = request.tenantEmail
    ? manager.tenants.find(tenant => normalize(tenant.email) === normalize(request.tenantEmail))
    : null;
  if (existing && manager.activeLeaseForTenant(existing.id)) {
    showToast('Không thể duyệt', 'Khách hàng đã có hợp đồng hiệu lực.', 'error');
    return;
  }
  const tenant = existing || {
    id: uid('ten'), name: request.tenantName, email: request.tenantEmail, phone: request.tenantPhone,
    idNumber: '', address: '', moveIn: request.startDate, agentId: request.agentId
  };
  if (existing) {
    tenant.name = request.tenantName;
    tenant.phone = request.tenantPhone || tenant.phone;
    tenant.agentId = request.agentId;
  }
  const lease = {
    id: `HD-${Date.now().toString().slice(-6)}`, apartmentId: apartment.id, tenantId: tenant.id,
    agentId: request.agentId, startDate: request.startDate, endDate: request.endDate,
    rent: request.rent, deposit: request.deposit, commissionRate: 5, notes: request.notes
  };
  manager.upsert('tenants', tenant);
  manager.upsert('leases', lease);
  manager.upsert('contractRequests', { ...request, status: 'approved', decidedAt: new Date().toISOString(), leaseId: lease.id });
  const lock = manager.apartmentLocks.find(item => item.id === request.lockId);
  if (lock) manager.upsert('apartmentLocks', { ...lock, status: 'released', releasedAt: Date.now() });
  renderAll();
  showToast('Đã tạo hợp đồng', `Yêu cầu ${request.id} đã được duyệt.`);
}

function saveSupportRequest(values, type) {
  const session = getSession();
  if (session?.role !== 'customer') throw new Error('Chỉ khách hàng được gửi yêu cầu hỗ trợ.');
  const title = values.title.trim();
  const message = values.message.trim();
  if (!title || !message) throw new Error('Vui lòng nhập tiêu đề và nội dung.');
  const tenant = manager.tenant(session.tenantId);
  const allowedApartmentIds = manager.leases.filter(lease => lease.tenantId === session.tenantId).map(lease => lease.apartmentId);
  if (values.apartmentId && !allowedApartmentIds.includes(values.apartmentId)) throw new Error('Căn hộ không thuộc hợp đồng của bạn.');
  manager.upsert('supportRequests', {
    id: uid(type), tenantId: session.tenantId, tenantName: tenant?.name || session.name,
    apartmentId: values.apartmentId, type, title, message, status: 'open',
    createdAt: new Date().toISOString()
  });
}

function exportInvoice(paymentId) {
  if (getSession()?.role !== 'admin') {
    showToast('Không có quyền', 'Chỉ quản trị viên được xuất hóa đơn.', 'error');
    return;
  }
  const payment = manager.payments.find(item => item.id === paymentId);
  if (!payment) return;
  const lease = manager.lease(payment.leaseId);
  const tenant = lease ? manager.tenant(lease.tenantId) : null;
  const apartment = lease ? manager.apartment(lease.apartmentId) : null;
  const invoiceWindow = window.open('', '_blank', 'width=800,height=700');
  if (!invoiceWindow) {
    showToast('Không thể xuất hóa đơn', 'Trình duyệt đã chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.', 'error');
    return;
  }
  invoiceWindow.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Hóa đơn ${escapeHTML(payment.id)}</title>
    <style>body{font:15px Arial,sans-serif;max-width:760px;margin:50px auto;color:#1f2937}h1{color:#1d4ed8}table{width:100%;border-collapse:collapse;margin:28px 0}td{padding:14px;border:1px solid #dbe1e9}td:first-child{width:35%;background:#f8fafc}.total{font-size:22px;font-weight:bold;text-align:right}.muted{color:#64748b}@media print{body{margin:0 auto}}</style></head>
    <body><h1>HÓA ĐƠN THANH TOÁN</h1><p class="muted">Mã hóa đơn: ${escapeHTML(payment.id)} · Ngày lập: ${formatDate(toISODate(new Date()))}</p>
    <table><tr><td>Khách hàng</td><td>${escapeHTML(tenant?.name || '—')}</td></tr><tr><td>Căn hộ</td><td>${escapeHTML(apartment?.unitNumber || '—')} — ${escapeHTML(apartment?.building || '')}</td></tr>
    <tr><td>Kỳ thanh toán</td><td>${formatPeriod(payment.period)}</td></tr><tr><td>Hạn thanh toán</td><td>${formatDate(payment.dueDate)}</td></tr>
    <tr><td>Trạng thái</td><td>${escapeHTML(statusLabels[manager.paymentStatus(payment)])}</td></tr></table>
    <p class="total">Tổng cộng: ${formatCurrency(payment.amount)}</p><p class="muted">Cảm ơn quý khách.</p><script>window.onload=()=>window.print();</script></body></html>`);
  invoiceWindow.document.close();
}

function resolveSupportRequest(requestId) {
  if (getSession()?.role !== 'admin') return;
  const request = manager.supportRequests.find(item => item.id === requestId);
  if (!request) return;
  manager.upsert('supportRequests', { ...request, status: 'resolved', resolvedAt: new Date().toISOString() });
  renderAll();
}

function savePayment(values, id) {
  const lease = manager.lease(values.leaseId);
  if (!lease) throw new Error('Vui lòng chọn hợp đồng hợp lệ.');
  if (values.status === 'paid' && !values.paidDate) throw new Error('Vui lòng nhập ngày thanh toán.');
  const duplicate = manager.payments.find(item => item.leaseId === values.leaseId && item.period === values.period && item.id !== id);
  if (duplicate) throw new Error('Kỳ thanh toán này đã tồn tại cho hợp đồng đã chọn.');
  manager.upsert('payments', {
    id: id || `GD-${String(Date.now()).slice(-6)}`,
    leaseId: values.leaseId, period: values.period, dueDate: values.dueDate,
    amount: Number(values.amount), paidDate: values.status === 'paid' ? values.paidDate : '', status: values.status,
    agentId: lease.agentId || ''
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
    const lockButton = event.target.closest('[data-lock-apartment]');
    const unlockButton = event.target.closest('[data-unlock-apartment]');
    const requestButton = event.target.closest('[data-new-contract-request]');
    const invoiceButton = event.target.closest('[data-invoice]');
    const approveButton = event.target.closest('[data-approve-contract]');
    const rejectButton = event.target.closest('[data-reject-contract]');
    const resolveButton = event.target.closest('[data-resolve-support]');
    const deleteUserButton = event.target.closest('[data-delete-user]');
    if (editButton) openEntityModal(editButton.dataset.edit, editButton.dataset.id);
    if (deleteButton) requestDelete(deleteButton.dataset.delete, deleteButton.dataset.id);
    if (lockButton) {
      try { createApartmentLock(lockButton.dataset.lockApartment); }
      catch (error) { showToast('Không thể khóa căn', error.message, 'error'); }
    }
    if (unlockButton) releaseApartmentLock(unlockButton.dataset.unlockApartment);
    if (requestButton) openEntityModal('contractRequest', requestButton.dataset.newContractRequest);
    if (invoiceButton) exportInvoice(invoiceButton.dataset.invoice);
    if (approveButton) decideContractRequest(approveButton.dataset.approveContract, true);
    if (rejectButton) decideContractRequest(rejectButton.dataset.rejectContract, false);
    if (resolveButton) resolveSupportRequest(resolveButton.dataset.resolveSupport);
    if (deleteUserButton) requestDeleteUser(deleteUserButton.dataset.deleteUser);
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
  if (view === 'requests') renderContractRequests();
  if (view === 'reports') renderReports();
  if (view === 'support') renderSupportRequests();
  if (view === 'users') renderUsers();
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
  window.setInterval(() => {
    if (!document.body.classList.contains('logged-out')) renderApartments();
  }, 30_000);
}

document.addEventListener('DOMContentLoaded', initialize);
