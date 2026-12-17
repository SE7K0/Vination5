/**
 * ============================================================================
 * VINATION 5 — Committee Hub Main Application Logic
 * File: frontend/app.js
 * ============================================================================
 * Standar Rekayasa ZettBOT:
 * - Zero dummy data di frontend (100% dinamis dari backend Google Sheets).
 * - Zero nested template literals (string concatenation klasik aman parser).
 * - Safe dynamic event binding (data-action & data-id via event delegation).
 * - Wajib event.preventDefault(), failure handler, dan anti-button deadlock.
 * - Client-side in-memory cache + auto-invalidation + Optimistic UI.
 * - Custom modal & toast (tanpa alert()/confirm() bawaan browser).
 * - 100% ikon SVG minimalis seragam (tanpa emoji berlebihan).
 * ============================================================================
 */

(function (global) {
  'use strict';

  var Api = global.VinationApi;
  var Config = global.VINATION_CONFIG;

  /* ==========================================================================
   * STATE APLIKASI
   * ========================================================================== */
  var state = {
    user: null,
    sieList: [],
    members: [],
    activeTab: 'dashboard',
    dashboardData: null,
    tasksFilter: {
      search: '',
      sieId: '',
      status: '',
      picId: '',
      deadlineFilter: '',
      onlyMine: false,
      limit: Config.PAGE_LIMIT_TASKS,
      offset: 0
    },
    tasksData: null,
    logsFilter: {
      search: '',
      sieId: '',
      aksi: '',
      limit: Config.PAGE_LIMIT_LOGS,
      offset: 0
    },
    logsData: null,
    reportFilter: {
      sieId: '',
      status: ''
    },
    reportData: null,
    masterSubTab: 'sie',
    sieAllData: null,
    usersFilter: {
      search: '',
      role: '',
      sieId: '',
      limit: Config.PAGE_LIMIT_USERS,
      offset: 0
    },
    usersData: null,
    searchTimer: null
  };

  /* ==========================================================================
   * IKON SVG MINIMALIS SERAGAM
   * ========================================================================== */
  var ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1"></rect><rect x="14" y="3" width="7" height="5" rx="1"></rect><rect x="14" y="12" width="7" height="9" rx="1"></rect><rect x="3" y="16" width="7" height="5" rx="1"></rect></svg>',
    tasks: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>',
    logs: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    report: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>',
    master: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
    more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    alert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    layers: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
    plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    swap: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    send: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>',
    download: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>',
    printer: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>',
    external: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>',
    logout: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>',
    refresh: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>'
  };

  /* ==========================================================================
   * HELPER DOM, SANITASI & UI
   * ========================================================================== */
  function qs(sel) {
    return document.querySelector(sel);
  }

  function escapeHtml(val) {
    return String(val === undefined || val === null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeColor(hex) {
    return /^#[0-9A-Fa-f]{6}$/.test(String(hex || '')) ? hex : '#0D9488';
  }

  function roleBadgeHtml(role) {
    var cls = 'badge-role-anggota';
    var label = 'Anggota';
    if (role === 'Penginti') {
      cls = 'badge-role-penginti';
      label = 'Penginti';
    } else if (role === 'Koor') {
      cls = 'badge-role-koor';
      label = 'Koordinator Sie';
    }
    return '<span class="badge ' + cls + '">' + escapeHtml(label) + '</span>';
  }

  function statusBadgeHtml(status) {
    var cls = 'badge-status-belum';
    if (status === 'Perlu Revisi') cls = 'badge-status-revisi';
    else if (status === 'Menunggu Koor') cls = 'badge-status-koor';
    else if (status === 'Menunggu Penginti') cls = 'badge-status-penginti';
    else if (status === 'Selesai') cls = 'badge-status-selesai';
    return '<span class="badge ' + cls + '">' + escapeHtml(status || 'Belum Dikerjakan') + '</span>';
  }

  function deadlineBadgeHtml(task) {
    if (!task.deadline) return '<span class="badge badge-deadline-aman">-</span>';
    var st = task.deadlineStatus || 'Aman';
    var cls = 'badge-deadline-aman';
    var suffix = '';
    if (st === 'Tuntas') {
      cls = 'badge-deadline-tuntas';
      suffix = ' (Tuntas)';
    } else if (st === 'Terlambat') {
      cls = 'badge-deadline-terlambat';
      suffix = ' (Lewat ' + Math.abs(task.daysLeft || 0) + ' hr)';
    } else if (st === 'Mepet') {
      cls = 'badge-deadline-mepet';
      suffix = task.daysLeft === 0 ? ' (Hari ini)' : ' (' + task.daysLeft + ' hr lagi)';
    }
    return '<span class="badge ' + cls + '">' + escapeHtml(task.deadline + suffix) + '</span>';
  }

  function prioBadgeHtml(prio) {
    var cls = 'badge-prio-sedang';
    if (prio === 'Tinggi') cls = 'badge-prio-tinggi';
    else if (prio === 'Rendah') cls = 'badge-prio-rendah';
    return '<span class="badge ' + cls + '">' + escapeHtml(prio || 'Sedang') + '</span>';
  }

  function sieBadgeHtml(namaSie, warnaSie) {
    return (
      '<span class="badge-sie">' +
      '<span class="sie-dot" style="background:' + safeColor(warnaSie) + '"></span>' +
      escapeHtml(namaSie || '-') +
      '</span>'
    );
  }

  function showToast(message, type) {
    var container = qs('#toast-container');
    if (!container) return;
    var toast = document.createElement('div');
    var variant = type === 'error' ? 'toast-error' : (type === 'info' ? 'toast-info' : 'toast-success');
    toast.className = 'toast ' + variant;
    toast.innerHTML = '<span>' + escapeHtml(message) + '</span>';
    container.appendChild(toast);

    global.setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(16px)';
      toast.style.transition = 'all 0.2s ease';
      global.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3600);
  }

  /**
   * Anti-Button Deadlock: mengunci tombol selama async request,
   * lalu WAJIB mengembalikan status aktif meskipun terjadi error.
   */
  function runWithButtonLock(btn, loadingText, asyncFn) {
    var prevHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>' + escapeHtml(loadingText || 'Memproses...') + '</span>';
    }
    return Promise.resolve()
      .then(asyncFn)
      .catch(function (err) {
        showToast(err && err.message ? err.message : 'Terjadi kesalahan.', 'error');
        throw err;
      })
      .finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = prevHtml;
        }
      });
  }

  function openModal(title, bodyHtml, isLarge) {
    var backdrop = qs('#modal-backdrop');
    var dialog = qs('#modal-dialog');
    qs('#modal-title').textContent = title;
    qs('#modal-body').innerHTML = bodyHtml;
    if (isLarge) {
      dialog.classList.add('modal-lg');
    } else {
      dialog.classList.remove('modal-lg');
    }
    backdrop.classList.remove('hidden');
  }

  function closeModal() {
    qs('#modal-backdrop').classList.add('hidden');
    qs('#modal-body').innerHTML = '';
  }

  function openDrawer() {
    qs('#mobile-drawer-backdrop').classList.remove('hidden');
    qs('#mobile-drawer').classList.remove('hidden');
  }

  function closeDrawer() {
    qs('#mobile-drawer-backdrop').classList.add('hidden');
    qs('#mobile-drawer').classList.add('hidden');
  }

  function renderLoadingSkeleton() {
    return (
      '<div class="skeleton-grid">' +
      '<div class="skeleton-box"></div>' +
      '<div class="skeleton-box"></div>' +
      '<div class="skeleton-box"></div>' +
      '<div class="skeleton-box"></div>' +
      '</div>'
    );
  }

  function renderEmptyState(title, desc, actionHtml) {
    return (
      '<div class="empty-state">' +
      '<div class="empty-icon">' + ICONS.layers + '</div>' +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<p>' + escapeHtml(desc) + '</p>' +
      (actionHtml || '') +
      '</div>'
    );
  }

  /* ==========================================================================
   * INISIALISASI & AUTENTIKASI
   * ========================================================================== */
  function initApp() {
    Api.onUnauthorized(function (msg) {
      state.user = null;
      showLoginView();
      showToast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'error');
    });

    bindGlobalEvents();
    updateApiConfigWarning();

    var token = Api.getToken();
    if (token && Config.getApiUrl()) {
      restoreSession();
    } else {
      showLoginView();
    }
  }

  function updateApiConfigWarning() {
    var warn = qs('#api-config-warning');
    if (!warn) return;
    if (Config.getApiUrl()) {
      warn.classList.add('hidden');
    } else {
      warn.classList.remove('hidden');
    }
  }

  function showLoginView() {
    qs('#view-app').classList.add('hidden');
    qs('#view-login').classList.remove('hidden');
    updateApiConfigWarning();
  }

  function showAppView() {
    qs('#view-login').classList.add('hidden');
    qs('#view-app').classList.remove('hidden');
    renderShellChrome();
    switchTab(state.activeTab || 'dashboard', false);
  }

  function restoreSession() {
    qs('#view-login').classList.add('hidden');
    qs('#view-app').classList.remove('hidden');
    qs('#main-content').innerHTML = renderLoadingSkeleton();

    Api.request('getMe', {})
      .then(function (res) {
        state.user = res.data.user;
        state.sieList = res.data.sieList || [];
        state.members = res.data.members || [];
        state.activeTab = 'dashboard';
        showAppView();
      })
      .catch(function (err) {
        Api.setToken('');
        state.user = null;
        showLoginView();
        showToast(err.message || 'Gagal memulihkan sesi.', 'error');
      });
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    var errEl = qs('#login-error');
    errEl.classList.add('hidden');
    errEl.textContent = '';

    var username = String(qs('#login-username').value || '').trim();
    var password = String(qs('#login-password').value || '').trim();

    if (!Config.getApiUrl()) {
      errEl.textContent = 'URL Server Google Apps Script belum diatur. Klik "Atur URL Server Apps Script" di bawah.';
      errEl.classList.remove('hidden');
      return;
    }

    if (!username || !password) {
      errEl.textContent = 'Masukkan username dan password/PIN Anda.';
      errEl.classList.remove('hidden');
      return;
    }

    var btn = qs('#btn-login-submit');
    runWithButtonLock(btn, 'Memverifikasi akun...', function () {
      return Api.request('login', { username: username, password: password }, { skipAuth: true })
        .then(function (res) {
          Api.setToken(res.data.token);
          Api.clearAllCache();
          return Api.request('getMe', {});
        })
        .then(function (meRes) {
          state.user = meRes.data.user;
          state.sieList = meRes.data.sieList || [];
          state.members = meRes.data.members || [];
          state.activeTab = 'dashboard';
          qs('#login-password').value = '';
          showToast('Selamat datang, ' + state.user.namaLengkap + '!', 'success');
          showAppView();
        });
    }).catch(function (err) {
      errEl.textContent = err.message || 'Login gagal.';
      errEl.classList.remove('hidden');
    });
  }

  function handleLogout() {
    closeDrawer();
    Api.request('logout', {}).catch(function () {
      // Tetap lanjut bersihkan sesi lokal
    }).finally(function () {
      Api.setToken('');
      Api.clearAllCache();
      state.user = null;
      state.dashboardData = null;
      state.tasksData = null;
      state.logsData = null;
      state.reportData = null;
      state.sieAllData = null;
      state.usersData = null;
      showLoginView();
      showToast('Anda telah keluar dari akun.', 'info');
    });
  }

  /* ==========================================================================
   * MODAL PENGATURAN URL SERVER GOOGLE APPS SCRIPT
   * ========================================================================== */
  function openServerConfigModal() {
    var currentUrl = Config.getApiUrl();
    var html =
      '<form id="form-server-config" class="form-stack" novalidate>' +
      '<div class="inline-alert inline-alert-info">' +
      '<div><strong>Cara mendapatkan URL Server:</strong><br>Buka Google Apps Script Anda &rarr; klik <strong>Deploy &rarr; New Deployment &rarr; Web App</strong> (Execute as: Me, Who has access: Anyone) &rarr; salin URL yang berakhiran <code>/exec</code> lalu tempelkan di bawah ini.</div>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="input-api-url">URL Web App Google Apps Script</label>' +
      '<input type="url" id="input-api-url" placeholder="https://script.google.com/macros/s/.../exec" value="' + escapeHtml(currentUrl) + '" required>' +
      '<span class="form-hint">URL ini disimpan di browser perangkat Anda, atau bisa ditanam permanen di file <code>frontend/config.js</code> sebelum deploy ke Vercel/GitHub Pages.</span>' +
      '</div>' +
      '<div id="server-test-status" class="form-hint"></div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="button" class="btn btn-sky" id="btn-test-server-url">Uji Koneksi</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-save-server-url">Simpan URL</button>' +
      '</div>' +
      '</form>';

    openModal('Pengaturan URL Server Apps Script', html, false);

    qs('#btn-test-server-url').addEventListener('click', function () {
      var testBtn = this;
      var urlVal = String(qs('#input-api-url').value || '').trim();
      var statusEl = qs('#server-test-status');
      if (!urlVal) {
        statusEl.textContent = 'Tempelkan URL terlebih dahulu.';
        return;
      }
      runWithButtonLock(testBtn, 'Menguji...', function () {
        return Api.request('ping', {}, { skipAuth: true, overrideUrl: urlVal }).then(function (res) {
          statusEl.innerHTML = '<strong style="color:#059669">Koneksi berhasil!</strong> Waktu server WIB: ' + escapeHtml(res.data.serverTimeWib);
          showToast('Server Apps Script terhubung dengan baik.', 'success');
        });
      }).catch(function () {
        statusEl.innerHTML = '<strong style="color:#E11D48">Koneksi gagal.</strong> Pastikan URL benar dan akses deployment diatur ke Anyone.';
      });
    });

    qs('#form-server-config').addEventListener('submit', function (e) {
      e.preventDefault();
      var urlVal = String(qs('#input-api-url').value || '').trim();
      if (urlVal && !/^https?:\/\//i.test(urlVal)) {
        showToast('URL harus diawali https://', 'error');
        return;
      }
      Config.setApiUrl(urlVal);
      updateApiConfigWarning();
      closeModal();
      showToast('URL server berhasil disimpan.', 'success');
    });
  }

  /* ==========================================================================
   * NAVIGASI SHELL (DESKTOP SIDEBAR & MOBILE BOTTOM NAV + LAINNYA DRAWER)
   * ========================================================================== */
  function getMenuItems() {
    var role = state.user ? state.user.role : '';
    var pendingCount = 0;
    if (state.dashboardData && state.dashboardData.summary) {
      if (role === 'Penginti') pendingCount = state.dashboardData.summary.menungguPenginti || 0;
      else if (role === 'Koor') pendingCount = state.dashboardData.summary.menungguKoor || 0;
      else if (role === 'Anggota' && state.dashboardData.mySummary) {
        pendingCount = (state.dashboardData.mySummary.belumDikerjakan || 0) + (state.dashboardData.mySummary.perluRevisi || 0);
      }
    }

    var items = [
      { id: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard, badge: 0 },
      { id: 'tasks', label: 'Pekerjaan', icon: ICONS.tasks, badge: pendingCount },
      { id: 'logs', label: 'Riwayat', icon: ICONS.logs, badge: 0 }
    ];

    if (role === 'Penginti' || role === 'Koor') {
      items.push({ id: 'report', label: 'Laporan', icon: ICONS.report, badge: 0 });
    }

    if (role === 'Penginti') {
      items.push({ id: 'master', label: 'Kelola Sie & Akun', icon: ICONS.master, badge: 0 });
    }

    return items;
  }

  function renderShellChrome() {
    if (!state.user) return;
    var u = state.user;

    var profileHtml =
      '<div class="user-name">' + escapeHtml(u.namaLengkap) + '</div>' +
      '<div class="user-meta">' +
      roleBadgeHtml(u.role) +
      sieBadgeHtml(u.namaSie, u.warnaSie) +
      '</div>';

    qs('#sidebar-user-card').innerHTML = profileHtml;
    qs('#mobile-drawer-user').innerHTML = profileHtml;
    qs('#topbar-role-pill').innerHTML = roleBadgeHtml(u.role);

    var addBtn = qs('#btn-topbar-add-task');
    if (u.role === 'Koor') {
      addBtn.classList.remove('hidden');
    } else {
      addBtn.classList.add('hidden');
    }

    var items = getMenuItems();
    var sideHtml = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var activeCls = state.activeTab === it.id ? ' active' : '';
      var badgeHtml = it.badge > 0 ? '<span class="nav-badge">' + it.badge + '</span>' : '';
      sideHtml +=
        '<button type="button" class="nav-item' + activeCls + '" data-action="nav-tab" data-id="' + it.id + '">' +
        it.icon +
        '<span>' + escapeHtml(it.label) + '</span>' +
        badgeHtml +
        '</button>';
    }
    qs('#sidebar-nav').innerHTML = sideHtml;

    // Mobile Bottom Nav: 3 menu utama + tombol "Lainnya" di sebelah kanan
    var primaryMobile = items.slice(0, 3);
    var extraMobile = items.slice(3);
    var mobHtml = '';
    for (var m = 0; m < primaryMobile.length; m++) {
      var pm = primaryMobile[m];
      var mActive = state.activeTab === pm.id ? ' active' : '';
      var dotHtml = pm.badge > 0 ? '<span class="mob-nav-dot"></span>' : '';
      mobHtml +=
        '<button type="button" class="mob-nav-btn' + mActive + '" data-action="nav-tab" data-id="' + pm.id + '">' +
        pm.icon +
        '<span>' + escapeHtml(pm.label) + '</span>' +
        dotHtml +
        '</button>';
    }

    var isExtraActive = false;
    for (var ex = 0; ex < extraMobile.length; ex++) {
      if (state.activeTab === extraMobile[ex].id) isExtraActive = true;
    }

    mobHtml +=
      '<button type="button" class="mob-nav-btn' + (isExtraActive ? ' active' : '') + '" data-action="open-drawer">' +
      ICONS.more +
      '<span>Lainnya</span>' +
      '</button>';
    qs('#mobile-bottom-nav').innerHTML = mobHtml;

    // Isi Drawer Menu Lainnya (sisa menu + Refresh + Logout)
    var drawerHtml = '';
    for (var d = 0; d < extraMobile.length; d++) {
      var dm = extraMobile[d];
      var dActive = state.activeTab === dm.id ? ' active' : '';
      drawerHtml +=
        '<button type="button" class="nav-item' + dActive + '" data-action="nav-tab-drawer" data-id="' + dm.id + '">' +
        dm.icon +
        '<span>' + escapeHtml(dm.label) + '</span>' +
        '</button>';
    }
    drawerHtml +=
      '<button type="button" class="nav-item" data-action="refresh-from-drawer">' +
      ICONS.refresh +
      '<span>Refresh Data Terbaru</span>' +
      '</button>' +
      '<button type="button" class="nav-item btn-danger-hover" data-action="logout">' +
      ICONS.logout +
      '<span>Keluar Akun</span>' +
      '</button>';
    qs('#mobile-drawer-list').innerHTML = drawerHtml;
  }

  function updateTopbarMeta() {
    var titleMap = {
      dashboard: 'Dashboard Progres',
      tasks: 'Manajemen Pekerjaan',
      logs: 'Riwayat Aktivitas',
      report: 'Laporan & Export Progres',
      master: 'Kelola Sie & Akun Panitia'
    };
    var subMap = {
      dashboard: state.user.role === 'Penginti'
        ? 'Pantau seluruh dashboard sie VINATION 5 & konfirmasi lanjutan'
        : (state.user.role === 'Koor'
          ? 'Dashboard khusus Sie ' + state.user.namaSie + ' — kelola PIC & konfirmasi anggota'
          : 'Dashboard progres Sie ' + state.user.namaSie + ' (mode pantau & checklist tugas saya)'),
      tasks: state.user.role === 'Penginti'
        ? 'Seluruh daftar pekerjaan lintas sie VINATION 5'
        : (state.user.role === 'Koor'
          ? 'Tambah, ubah, pindah PIC, dan konfirmasi pekerjaan Sie ' + state.user.namaSie
          : 'Daftar tugas Sie ' + state.user.namaSie + ' — centang dan ajukan konfirmasi tugas Anda'),
      logs: 'Rekam jejak pembuatan, pemindahan PIC, checklist, konfirmasi, dan revisi',
      report: 'Ringkasan progres per sie siap diunduh CSV atau dicetak PDF untuk rapat',
      master: 'Atur daftar Sie kepanitiaan serta akun Penginti, Koor, dan Anggota'
    };

    qs('#topbar-title').textContent = titleMap[state.activeTab] || 'VINATION 5';
    qs('#topbar-subtitle').textContent = subMap[state.activeTab] || '';
  }

  function switchTab(tabId, forceRefresh) {
    state.activeTab = tabId;
    renderShellChrome();
    updateTopbarMeta();

    if (tabId === 'dashboard') {
      loadDashboard(Boolean(forceRefresh));
    } else if (tabId === 'tasks') {
      loadTasks(Boolean(forceRefresh));
    } else if (tabId === 'logs') {
      loadLogs(Boolean(forceRefresh));
    } else if (tabId === 'report') {
      loadReport(Boolean(forceRefresh));
    } else if (tabId === 'master') {
      loadMaster(Boolean(forceRefresh));
    }
  }

  function handleManualRefresh() {
    var btn = qs('#btn-refresh-data');
    var icon = btn ? btn.querySelector('.icon-spin-target') : null;
    if (icon) icon.classList.add('spinning');
    if (btn) btn.disabled = true;

    Api.clearAllCache();
    Api.request('getMe', {})
      .then(function (meRes) {
        state.user = meRes.data.user;
        state.sieList = meRes.data.sieList || [];
        state.members = meRes.data.members || [];
        renderShellChrome();
        switchTab(state.activeTab, true);
        showToast('Data berhasil disinkronkan dari Google Sheets.', 'success');
      })
      .catch(function (err) {
        showToast(err.message || 'Gagal menyegarkan data.', 'error');
      })
      .finally(function () {
        if (icon) icon.classList.remove('spinning');
        if (btn) btn.disabled = false;
      });
  }

  /* ==========================================================================
   * 1. HALAMAN DASHBOARD (PENGINTI / KOOR / ANGGOTA)
   * ========================================================================== */
  function loadDashboard(forceRefresh) {
    var cached = !forceRefresh ? Api.getCache('dashboard', {}) : null;
    if (cached) {
      state.dashboardData = cached;
      renderShellChrome();
      renderDashboardView();
      return;
    }

    qs('#main-content').innerHTML = renderLoadingSkeleton();
    Api.cachedRequest('dashboard', 'getDashboard', {}, forceRefresh)
      .then(function (res) {
        state.dashboardData = res.data;
        renderShellChrome();
        if (state.activeTab === 'dashboard') {
          renderDashboardView();
        }
      })
      .catch(function (err) {
        qs('#main-content').innerHTML = renderEmptyState('Gagal Memuat Dashboard', err.message, '');
      });
  }

  function renderDashboardView() {
    var d = state.dashboardData;
    if (!d) return;
    var role = state.user.role;
    var sum = d.summary || {};
    var mySum = d.mySummary || {};
    var html = '';

    // 1. Grid Kartu KPI (Selalu 2 kolom di HP, 4 kolom di Desktop — Anti-Tumpuk Vertikal)
    if (role === 'Penginti') {
      html += '<section class="kpi-grid">';
      html += kpiCardHtml('Total Pekerjaan', sum.total || 0, 'Seluruh sie aktif', '#0D9488', '#F0FDFA', ICONS.layers);
      html += kpiCardHtml('Selesai Disetujui', (sum.selesai || 0) + ' (' + (sum.progressPercent || 0) + '%)', 'Konfirmasi akhir tuntas', '#059669', '#D1FAE5', ICONS.check);
      html += kpiCardHtml('Menunggu Penginti', sum.menungguPenginti || 0, 'Sudah dikonfirmasi Koor', '#0284C7', '#E0F2FE', ICONS.clock);
      html += kpiCardHtml('Terlambat / Revisi', (sum.terlambat || 0) + ' / ' + (sum.perluRevisi || 0), 'Terlambat vs perlu revisi', '#E11D48', '#FFE4E6', ICONS.alert);
      html += '</section>';
    } else if (role === 'Koor') {
      html += '<section class="kpi-grid">';
      html += kpiCardHtml('Tugas Sie ' + state.user.namaSie, sum.total || 0, 'Progres tuntas ' + (sum.progressPercent || 0) + '%', '#0D9488', '#F0FDFA', ICONS.layers);
      html += kpiCardHtml('Menunggu Konfirmasi', sum.menungguKoor || 0, 'Diajukan oleh anggota', '#D97706', '#FEF3C7', ICONS.clock);
      html += kpiCardHtml('Menunggu Penginti', sum.menungguPenginti || 0, 'Sudah Anda konfirmasi', '#0284C7', '#E0F2FE', ICONS.check);
      html += kpiCardHtml('Terlambat / Revisi', (sum.terlambat || 0) + ' / ' + (sum.perluRevisi || 0), 'Perlu perhatian segera', '#E11D48', '#FFE4E6', ICONS.alert);
      html += '</section>';
    } else {
      html += '<section class="kpi-grid">';
      html += kpiCardHtml('Tugas Saya', mySum.total || 0, (mySum.belumDikerjakan || 0) + ' belum selesai', '#0D9488', '#F0FDFA', ICONS.tasks);
      html += kpiCardHtml('Tuntas (Selesai)', mySum.selesai || 0, 'Progres pribadi ' + (mySum.progressPercent || 0) + '%', '#059669', '#D1FAE5', ICONS.check);
      html += kpiCardHtml('Perlu Revisi', mySum.perluRevisi || 0, 'Dicek ulang dari Koor/Penginti', '#E11D48', '#FFE4E6', ICONS.alert);
      html += kpiCardHtml('Progres Sie ' + state.user.namaSie, (sum.progressPercent || 0) + '%', (sum.selesai || 0) + ' dari ' + (sum.total || 0) + ' tugas sie', '#0284C7', '#E0F2FE', ICONS.layers);
      html += '</section>';
    }

    // 2. Penginti: Grid Dashboard Seluruh Sie (Klik kartu untuk langsung buka tugas sie tersebut)
    if (role === 'Penginti') {
      html += '<section class="panel-card">';
      html += '<div class="panel-header"><div class="panel-title-group"><h2>Dashboard Progres per Sie</h2><p>Klik salah satu kartu sie untuk langsung memantau daftar pekerjaan sie tersebut.</p></div></div>';
      html += '<div class="panel-body">';
      var cards = d.sieCards || [];
      if (!cards.length) {
        html += renderEmptyState('Belum Ada Sie Aktif', 'Tambahkan sie kepanitiaan melalui menu Kelola Sie & Akun.', '');
      } else {
        html += '<div class="sie-grid">';
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i];
          var st = c.stats || {};
          var accent = safeColor(c.warnaAksen);
          html +=
            '<article class="sie-card" data-action="open-sie-tasks" data-id="' + escapeHtml(c.idSie) + '" tabindex="0">' +
            '<div class="sie-card-head">' +
            '<div class="sie-title-wrap">' +
            '<span class="sie-dot" style="background:' + accent + '"></span>' +
            '<div><div class="sie-name">Sie ' + escapeHtml(c.namaSie) + '</div><div class="sie-koor">Koor: ' + escapeHtml(c.koorNama) + ' &bull; ' + (c.jumlahAnggota || 0) + ' panitia</div></div>' +
            '</div>' +
            '<span class="sie-percent" style="color:' + accent + '">' + (st.progressPercent || 0) + '%</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + (st.progressPercent || 0) + '%;background:' + accent + '"></div></div>' +
            '<div class="sie-mini-stats">' +
            '<div class="mini-stat"><strong>' + (st.selesai || 0) + '/' + (st.total || 0) + '</strong><span>Selesai</span></div>' +
            '<div class="mini-stat"><strong>' + (st.menungguPenginti || 0) + '</strong><span>Antre Penginti</span></div>' +
            '<div class="mini-stat"><strong style="color:' + ((st.terlambat || 0) > 0 ? '#E11D48' : 'inherit') + '">' + (st.terlambat || 0) + '</strong><span>Terlambat</span></div>' +
            '</div>' +
            '</article>';
        }
        html += '</div>';
      }
      html += '</div></section>';
    }

    // 3. Koor: Distribusi Beban Kerja per Anggota (PIC)
    if (role === 'Koor' && d.picWorkload && d.picWorkload.length) {
      html += '<section class="panel-card">';
      html += '<div class="panel-header"><div class="panel-title-group"><h2>Beban Kerja Anggota Sie ' + escapeHtml(state.user.namaSie) + '</h2><p>Klik anggota untuk menyaring pekerjaannya atau menimbang pemindahan PIC.</p></div></div>';
      html += '<div class="panel-body"><div class="workload-grid">';
      for (var w = 0; w < d.picWorkload.length; w++) {
        var pw = d.picWorkload[w];
        var ws = pw.stats || {};
        html +=
          '<div class="workload-card" style="cursor:pointer" data-action="filter-by-pic" data-id="' + escapeHtml(pw.idUser) + '">' +
          '<div class="workload-head"><span class="workload-name">' + escapeHtml(pw.namaLengkap) + '</span>' + roleBadgeHtml(pw.role) + '</div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + (ws.progressPercent || 0) + '%;background:#0D9488"></div></div>' +
          '<div class="task-sub-note">' + (ws.selesai || 0) + ' selesai dari ' + (ws.total || 0) + ' tugas' + ((ws.menungguKoor || 0) > 0 ? ' &bull; <strong>' + ws.menungguKoor + ' menunggu Anda</strong>' : '') + '</div>' +
          '</div>';
      }
      html += '</div></div></section>';
    }

    // 4. Anggota: Kartu Progres Sie (Read-Only)
    if (role === 'Anggota' && d.sieCards && d.sieCards.length) {
      var mySieCard = d.sieCards[0];
      var ms = mySieCard.stats || {};
      var mAccent = safeColor(mySieCard.warnaAksen);
      html +=
        '<section class="panel-card">' +
        '<div class="panel-header"><div class="panel-title-group"><h2>Dashboard Progres Sie ' + escapeHtml(mySieCard.namaSie) + ' (Pantau)</h2><p>Koordinator: ' + escapeHtml(mySieCard.koorNama) + ' &bull; ' + (mySieCard.jumlahAnggota || 0) + ' panitia aktif</p></div>' +
        '<span class="sie-percent" style="color:' + mAccent + '">' + (ms.progressPercent || 0) + '%</span></div>' +
        '<div class="panel-body">' +
        '<div class="progress-track" style="height:10px;margin-bottom:14px"><div class="progress-fill" style="width:' + (ms.progressPercent || 0) + '%;background:' + mAccent + '"></div></div>' +
        '<div class="sie-mini-stats" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
        '<div class="mini-stat"><strong>' + (ms.belumDikerjakan || 0) + '</strong><span>Belum Selesai</span></div>' +
        '<div class="mini-stat"><strong>' + (ms.menungguKoor || 0) + '</strong><span>Menunggu Koor</span></div>' +
        '<div class="mini-stat"><strong>' + (ms.menungguPenginti || 0) + '</strong><span>Menunggu Penginti</span></div>' +
        '<div class="mini-stat"><strong>' + (ms.selesai || 0) + '</strong><span>Selesai Final</span></div>' +
        '</div></div></section>';
    }

    // 5. Antrean Tindakan Prioritas sesuai Role
    var qTitle = role === 'Penginti'
      ? 'Antrean Konfirmasi Lanjutan (Menunggu Penginti)'
      : (role === 'Koor'
        ? 'Antrean Konfirmasi Anggota (Menunggu Koor)'
        : 'Daftar Tugas Aktif Saya');
    var qDesc = role === 'Penginti'
      ? 'Pekerjaan yang sudah dikonfirmasi Koordinator Sie dan siap disetujui tahap akhir.'
      : (role === 'Koor'
        ? 'Pekerjaan yang sudah diajukan oleh anggota untuk diperiksa dan diteruskan ke Penginti.'
        : 'Centang pekerjaan yang sudah dikerjakan lalu klik Ajukan ke Koor.');

    html += '<section class="panel-card">';
    html += '<div class="panel-header"><div class="panel-title-group"><h2>' + escapeHtml(qTitle) + '</h2><p>' + escapeHtml(qDesc) + '</p></div>';
    html += '<button type="button" class="btn btn-outline btn-sm" data-action="nav-tab" data-id="tasks">Lihat Semua Pekerjaan</button></div>';

    var qList = d.priorityTasks || [];
    if (!qList.length) {
      html += renderEmptyState('Tidak Ada Antrean Mendesak', 'Semua tugas pada daftar prioritas Anda saat ini dalam kondisi terkendali.', '');
    } else {
      html += renderTaskTableHtml(qList, true);
    }
    html += '</section>';

    qs('#main-content').innerHTML = html;
  }

  function kpiCardHtml(label, value, sub, accent, bg, iconSvg) {
    return (
      '<div class="kpi-card" style="--kpi-accent:' + accent + ';--kpi-bg:' + bg + '">' +
      '<div class="kpi-top"><span class="kpi-label">' + escapeHtml(label) + '</span><span class="kpi-icon">' + iconSvg + '</span></div>' +
      '<div class="kpi-value">' + escapeHtml(value) + '</div>' +
      '<div class="kpi-sub">' + escapeHtml(sub) + '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * 2. HALAMAN MANAJEMEN PEKERJAAN (TUGAS)
   * ========================================================================== */
  function loadTasks(forceRefresh) {
    var f = state.tasksFilter;
    var cached = !forceRefresh ? Api.getCache('tasks', f) : null;
    if (cached) {
      state.tasksData = cached;
      renderTasksView();
      return;
    }

    qs('#main-content').innerHTML = renderTasksShellHtml(true);
    bindTasksFilterEvents();

    Api.cachedRequest('tasks', 'getTasks', f, forceRefresh)
      .then(function (res) {
        state.tasksData = res.data;
        if (state.activeTab === 'tasks') {
          renderTasksView();
        }
      })
      .catch(function (err) {
        if (state.activeTab === 'tasks') {
          qs('#tasks-table-region').innerHTML = renderEmptyState('Gagal Memuat Pekerjaan', err.message, '');
        }
      });
  }

  function renderTasksShellHtml(isLoading) {
    var role = state.user.role;
    var f = state.tasksFilter;
    var html = '<section class="panel-card">';

    // Filter Bar (diproses 100% di backend)
    html += '<div class="filter-bar">';
    html += '<input type="text" id="filter-task-search" class="filter-search" placeholder="Cari ID, judul tugas, atau nama PIC..." value="' + escapeHtml(f.search) + '">';

    if (role === 'Penginti') {
      html += '<select id="filter-task-sie" class="filter-select" aria-label="Filter Sie"><option value="">Semua Sie</option>';
      for (var s = 0; s < state.sieList.length; s++) {
        var so = state.sieList[s];
        var selS = f.sieId === so.idSie ? ' selected' : '';
        html += '<option value="' + escapeHtml(so.idSie) + '"' + selS + '>Sie ' + escapeHtml(so.namaSie) + '</option>';
      }
      html += '</select>';
    }

    var statuses = ['Belum Dikerjakan', 'Perlu Revisi', 'Menunggu Koor', 'Menunggu Penginti', 'Selesai'];
    html += '<select id="filter-task-status" class="filter-select" aria-label="Filter Status"><option value="">Semua Status</option>';
    for (var st = 0; st < statuses.length; st++) {
      var selSt = f.status === statuses[st] ? ' selected' : '';
      html += '<option value="' + escapeHtml(statuses[st]) + '"' + selSt + '>' + escapeHtml(statuses[st]) + '</option>';
    }
    html += '</select>';

    if (role === 'Koor' || role === 'Penginti') {
      html += '<select id="filter-task-pic" class="filter-select" aria-label="Filter PIC"><option value="">Semua PIC</option>';
      for (var p = 0; p < state.members.length; p++) {
        var mb = state.members[p];
        if (role === 'Penginti' && f.sieId && mb.idSie !== f.sieId) continue;
        var selP = f.picId === mb.idUser ? ' selected' : '';
        html += '<option value="' + escapeHtml(mb.idUser) + '"' + selP + '>' + escapeHtml(mb.namaLengkap) + '</option>';
      }
      html += '</select>';
    }

    var dlOpts = [
      { v: '', l: 'Semua Deadline' },
      { v: 'Terlambat', l: 'Terlambat' },
      { v: 'Mepet', l: 'Mepet (<= 3 hr)' },
      { v: 'Aman', l: 'Masih Aman' },
      { v: 'Tuntas', l: 'Sudah Tuntas' }
    ];
    html += '<select id="filter-task-deadline" class="filter-select" aria-label="Filter Deadline">';
    for (var dl = 0; dl < dlOpts.length; dl++) {
      var selD = f.deadlineFilter === dlOpts[dl].v ? ' selected' : '';
      html += '<option value="' + escapeHtml(dlOpts[dl].v) + '"' + selD + '>' + escapeHtml(dlOpts[dl].l) + '</option>';
    }
    html += '</select>';

    if (role === 'Anggota') {
      html += '<label class="filter-toggle"><input type="checkbox" id="filter-task-mine"' + (f.onlyMine ? ' checked' : '') + '><span>Tugas Saya Saja</span></label>';
    }

    html += '<button type="button" class="btn btn-ghost btn-sm" data-action="reset-task-filters">Reset</button>';
    html += '</div>';

    html += '<div id="tasks-table-region">';
    if (isLoading) {
      html += '<div class="panel-body">' + renderLoadingSkeleton() + '</div>';
    }
    html += '</div>';

    html += '</section>';
    return html;
  }

  function renderTasksView() {
    if (!qs('#tasks-table-region')) {
      qs('#main-content').innerHTML = renderTasksShellHtml(false);
      bindTasksFilterEvents();
    }

    var res = state.tasksData;
    var region = qs('#tasks-table-region');
    if (!res || !res.items || !res.items.length) {
      var cta = state.user.role === 'Koor'
        ? '<button type="button" class="btn btn-primary btn-sm" data-action="open-create-task">' + ICONS.plus + '<span>Tambah Pekerjaan Pertama</span></button>'
        : '';
      region.innerHTML = renderEmptyState('Belum Ada Pekerjaan Ditemukan', 'Ubah kata kunci pencarian/filter atau tambahkan pekerjaan baru.', cta);
      return;
    }

    var html = renderTaskTableHtml(res.items, false);
    var startNum = res.offset + 1;
    var endNum = res.offset + res.items.length;
    html +=
      '<div class="pagination-bar">' +
      '<span>Menampilkan <strong>' + startNum + '–' + endNum + '</strong> dari <strong>' + res.total + '</strong> pekerjaan</span>' +
      '<div class="pagination-controls">' +
      '<button type="button" class="btn btn-outline btn-xs" data-action="tasks-prev"' + (res.offset <= 0 ? ' disabled' : '') + '>Sebelumnya</button>' +
      '<button type="button" class="btn btn-outline btn-xs" data-action="tasks-next"' + (!res.hasMore ? ' disabled' : '') + '>Berikutnya</button>' +
      '</div></div>';

    region.innerHTML = html;
  }

  function renderTaskTableHtml(items, compact) {
    var role = state.user.role;
    var showSieCol = role === 'Penginti';
    var html = '<div class="table-wrap"><table class="data-table"><thead><tr>';
    html += '<th>Pekerjaan</th>';
    if (showSieCol) html += '<th>Sie</th>';
    html += '<th>PIC</th>';
    html += '<th>Deadline & Prioritas</th>';
    html += '<th>Status</th>';
    html += '<th>Aksi</th>';
    html += '</tr></thead><tbody>';

    for (var i = 0; i < items.length; i++) {
      var t = items[i];
      var isMyTask = t.idPic === state.user.idUser;
      var canChecklist = isMyTask && (t.statusKonfirmasi === 'Belum Dikerjakan' || t.statusKonfirmasi === 'Perlu Revisi');

      html += '<tr>';

      // Kolom Pekerjaan (Anti-ellipsis, wrap rapi)
      html += '<td>';
      html += '<span class="task-id-code">' + escapeHtml(t.idTugas) + '</span>';
      html += '<button type="button" class="task-title-btn" data-action="view-task" data-id="' + escapeHtml(t.idTugas) + '">' + escapeHtml(t.judulTugas) + '</button>';
      if (!compact && t.deskripsi) {
        html += '<div class="task-sub-note">' + escapeHtml(t.deskripsi) + '</div>';
      }
      if (t.linkBukti) {
        html += '<div class="task-sub-note"><a href="' + escapeHtml(t.linkBukti) + '" target="_blank" rel="noopener noreferrer">' + ICONS.external + ' Lihat Link Bukti</a></div>';
      }
      if (t.statusKonfirmasi === 'Perlu Revisi') {
        var revMsg = t.catatanPenginti || t.catatanKoor || 'Silakan periksa detail catatan revisi.';
        html += '<div class="task-revision-callout"><strong>Revisi:</strong> ' + escapeHtml(revMsg) + '</div>';
      }
      html += '</td>';

      if (showSieCol) {
        html += '<td>' + sieBadgeHtml(t.namaSie, t.warnaSie) + '</td>';
      }

      // Kolom PIC
      html += '<td><strong>' + escapeHtml(t.namaPic) + '</strong>' + (isMyTask ? '<div class="task-sub-note" style="color:#0D9488;font-weight:600">Tugas Anda</div>' : '') + '</td>';

      // Kolom Deadline & Prioritas
      html += '<td><div style="display:flex;flex-direction:column;gap:5px;align-items:flex-start">' + deadlineBadgeHtml(t) + prioBadgeHtml(t.prioritas) + '</div></td>';

      // Kolom Status & Checklist
      html += '<td><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">';
      html += statusBadgeHtml(t.statusKonfirmasi);
      if (canChecklist) {
        html +=
          '<label class="checklist-toggle' + (t.checklistSelesai ? ' checked' : '') + '">' +
          '<input type="checkbox" data-action="toggle-checklist" data-id="' + escapeHtml(t.idTugas) + '"' + (t.checklistSelesai ? ' checked' : '') + '>' +
          '<span>' + (t.checklistSelesai ? 'Sudah Dichecklist' : 'Checklist Selesai') + '</span>' +
          '</label>';
      } else if (t.checklistSelesai) {
        html += '<span class="task-sub-note" style="color:#059669;font-weight:600">Checklist: YA</span>';
      }
      html += '</div></td>';

      // Kolom Aksi berdasarkan Role & State Machine
      html += '<td><div class="action-cell">';

      if (canChecklist) {
        html += '<button type="button" class="btn btn-primary btn-xs" data-action="open-submit-koor" data-id="' + escapeHtml(t.idTugas) + '">' + ICONS.send + '<span>Ajukan ke Koor</span></button>';
      }

      if (role === 'Koor' && t.idSie === state.user.idSie) {
        if (t.statusKonfirmasi === 'Menunggu Koor') {
          html += '<button type="button" class="btn btn-success btn-xs" data-action="open-koor-review" data-id="' + escapeHtml(t.idTugas) + '">' + ICONS.check + '<span>Konfirmasi / Revisi</span></button>';
        }
        if (t.statusKonfirmasi !== 'Selesai') {
          html += '<button type="button" class="btn btn-outline btn-xs" data-action="open-edit-task" data-id="' + escapeHtml(t.idTugas) + '" title="Edit pekerjaan">' + ICONS.edit + '<span>Edit</span></button>';
          html += '<button type="button" class="btn btn-outline btn-xs" data-action="open-reassign-pic" data-id="' + escapeHtml(t.idTugas) + '" title="Ganti PIC anggota lain">' + ICONS.swap + '<span>Pindah PIC</span></button>';
          html += '<button type="button" class="btn btn-outline-danger btn-xs" data-action="open-delete-task" data-id="' + escapeHtml(t.idTugas) + '" title="Hapus pekerjaan">' + ICONS.trash + '</button>';
        }
      }

      if (role === 'Penginti' && t.statusKonfirmasi === 'Menunggu Penginti') {
        html += '<button type="button" class="btn btn-sky btn-xs" data-action="open-penginti-review" data-id="' + escapeHtml(t.idTugas) + '">' + ICONS.check + '<span>Konfirmasi Akhir</span></button>';
      }

      html += '<button type="button" class="btn btn-ghost btn-xs" data-action="view-task" data-id="' + escapeHtml(t.idTugas) + '">Detail</button>';
      html += '</div></td>';

      html += '</tr>';
    }

    html += '</tbody></table></div>';
    return html;
  }

  function bindTasksFilterEvents() {
    var searchInput = qs('#filter-task-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var val = String(searchInput.value || '').trim();
        global.clearTimeout(state.searchTimer);
        state.searchTimer = global.setTimeout(function () {
          state.tasksFilter.search = val;
          state.tasksFilter.offset = 0;
          loadTasks(false);
        }, 350);
      });
    }

    var sieSel = qs('#filter-task-sie');
    if (sieSel) {
      sieSel.addEventListener('change', function () {
        state.tasksFilter.sieId = sieSel.value;
        state.tasksFilter.picId = '';
        state.tasksFilter.offset = 0;
        qs('#main-content').innerHTML = renderTasksShellHtml(true);
        bindTasksFilterEvents();
        loadTasks(false);
      });
    }

    var stSel = qs('#filter-task-status');
    if (stSel) {
      stSel.addEventListener('change', function () {
        state.tasksFilter.status = stSel.value;
        state.tasksFilter.offset = 0;
        loadTasks(false);
      });
    }

    var picSel = qs('#filter-task-pic');
    if (picSel) {
      picSel.addEventListener('change', function () {
        state.tasksFilter.picId = picSel.value;
        state.tasksFilter.offset = 0;
        loadTasks(false);
      });
    }

    var dlSel = qs('#filter-task-deadline');
    if (dlSel) {
      dlSel.addEventListener('change', function () {
        state.tasksFilter.deadlineFilter = dlSel.value;
        state.tasksFilter.offset = 0;
        loadTasks(false);
      });
    }

    var mineChk = qs('#filter-task-mine');
    if (mineChk) {
      mineChk.addEventListener('change', function () {
        state.tasksFilter.onlyMine = Boolean(mineChk.checked);
        state.tasksFilter.offset = 0;
        loadTasks(false);
      });
    }
  }

  function findTaskInLocalMemory(idTugas) {
    if (state.tasksData && state.tasksData.items) {
      for (var i = 0; i < state.tasksData.items.length; i++) {
        if (state.tasksData.items[i].idTugas === idTugas) return state.tasksData.items[i];
      }
    }
    if (state.dashboardData && state.dashboardData.priorityTasks) {
      for (var j = 0; j < state.dashboardData.priorityTasks.length; j++) {
        if (state.dashboardData.priorityTasks[j].idTugas === idTugas) return state.dashboardData.priorityTasks[j];
      }
    }
    return null;
  }

  function applyOptimisticTaskUpdate(updatedTask) {
    if (!updatedTask || !updatedTask.idTugas) return;
    if (state.tasksData && state.tasksData.items) {
      for (var i = 0; i < state.tasksData.items.length; i++) {
        if (state.tasksData.items[i].idTugas === updatedTask.idTugas) {
          state.tasksData.items[i] = updatedTask;
          break;
        }
      }
    }
    if (state.dashboardData && state.dashboardData.priorityTasks) {
      for (var j = 0; j < state.dashboardData.priorityTasks.length; j++) {
        if (state.dashboardData.priorityTasks[j].idTugas === updatedTask.idTugas) {
          state.dashboardData.priorityTasks[j] = updatedTask;
          break;
        }
      }
    }
  }

  function invalidateTaskRelatedCaches() {
    Api.invalidateCache(['dashboard', 'tasks', 'logs', 'report']);
  }

  /* ==========================================================================
   * MODAL AKSI TUGAS (TAMBAH, EDIT, PINDAH PIC, HAPUS, CHECKLIST, KONFIRMASI)
   * ========================================================================== */
  function openTaskFormModal(existingTask) {
    var isEdit = Boolean(existingTask);
    var sieMembers = [];
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].idSie === state.user.idSie) {
        sieMembers.push(state.members[i]);
      }
    }

    var picOptions = '<option value="">-- Pilih PIC Anggota Sie ' + escapeHtml(state.user.namaSie) + ' --</option>';
    for (var m = 0; m < sieMembers.length; m++) {
      var u = sieMembers[m];
      var sel = isEdit && existingTask.idPic === u.idUser ? ' selected' : '';
      picOptions += '<option value="' + escapeHtml(u.idUser) + '"' + sel + '>' + escapeHtml(u.namaLengkap) + ' (' + escapeHtml(u.role) + ')</option>';
    }

    var prios = ['Tinggi', 'Sedang', 'Rendah'];
    var prioOptions = '';
    for (var p = 0; p < prios.length; p++) {
      var selP = (isEdit ? existingTask.prioritas : 'Sedang') === prios[p] ? ' selected' : '';
      prioOptions += '<option value="' + prios[p] + '"' + selP + '>' + prios[p] + '</option>';
    }

    var html =
      '<form id="form-task" class="form-stack" novalidate>' +
      '<div class="form-grid-2">' +
      '<div class="form-group">' +
      '<label for="task-id-preview">Kode Tugas (Otomatis)</label>' +
      '<input type="text" id="task-id-preview" value="' + escapeHtml(isEdit ? existingTask.idTugas : 'Menghitung kode...') + '" readonly>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="task-prioritas">Prioritas</label>' +
      '<select id="task-prioritas">' + prioOptions + '</select>' +
      '</div></div>' +
      '<div class="form-group">' +
      '<label for="task-judul">Judul Pekerjaan</label>' +
      '<input type="text" id="task-judul" placeholder="Contoh: Finalisasi Rundown Hari-H" value="' + escapeHtml(isEdit ? existingTask.judulTugas : '') + '" required>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="task-deskripsi">Deskripsi / Detail Pekerjaan</label>' +
      '<textarea id="task-deskripsi" placeholder="Jelaskan target hasil kerja yang diharapkan...">' + escapeHtml(isEdit ? existingTask.deskripsi : '') + '</textarea>' +
      '</div>' +
      '<div class="form-grid-2">' +
      '<div class="form-group">' +
      '<label for="task-pic">Penanggung Jawab (PIC)</label>' +
      '<select id="task-pic" required>' + picOptions + '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="task-deadline">Tenggat Waktu (Deadline)</label>' +
      '<input type="date" id="task-deadline" value="' + escapeHtml(isEdit ? existingTask.deadline : '') + '" required>' +
      '</div></div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-submit-task">' + (isEdit ? 'Simpan Perubahan' : 'Tambah Pekerjaan') + '</button>' +
      '</div></form>';

    openModal(isEdit ? 'Edit Pekerjaan (' + existingTask.idTugas + ')' : 'Tambah Pekerjaan Baru', html, false);

    // Auto-fill ID rekomendasi berikutnya saat mode Tambah
    if (!isEdit) {
      Api.request('getNextId', { entity: 'tugas' })
        .then(function (res) {
          var field = qs('#task-id-preview');
          if (field) field.value = res.data.nextId;
        })
        .catch(function () {
          var field = qs('#task-id-preview');
          if (field) field.value = 'Auto saat disimpan';
        });
    }

    qs('#form-task').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        judulTugas: String(qs('#task-judul').value || '').trim(),
        deskripsi: String(qs('#task-deskripsi').value || '').trim(),
        idPic: String(qs('#task-pic').value || '').trim(),
        prioritas: String(qs('#task-prioritas').value || 'Sedang').trim(),
        deadline: String(qs('#task-deadline').value || '').trim()
      };

      if (!payload.judulTugas || payload.judulTugas.length < 3) {
        showToast('Judul pekerjaan minimal 3 karakter.', 'error');
        return;
      }
      if (!payload.idPic) {
        showToast('Pilih PIC anggota terlebih dahulu.', 'error');
        return;
      }
      if (!payload.deadline) {
        showToast('Tentukan tanggal deadline.', 'error');
        return;
      }

      if (isEdit) payload.idTugas = existingTask.idTugas;

      var btn = qs('#btn-submit-task');
      runWithButtonLock(btn, 'Menyimpan...', function () {
        return Api.request(isEdit ? 'updateTask' : 'createTask', payload).then(function (res) {
          invalidateTaskRelatedCaches();
          if (isEdit) applyOptimisticTaskUpdate(res.data);
          closeModal();
          showToast(res.message || 'Berhasil disimpan.', 'success');
          switchTab(state.activeTab, true);
        });
      });
    });
  }

  function openReassignPicModal(task) {
    var opts = '<option value="">-- Pilih Anggota Pengganti --</option>';
    for (var i = 0; i < state.members.length; i++) {
      var u = state.members[i];
      if (u.idSie !== state.user.idSie || u.idUser === task.idPic) continue;
      opts += '<option value="' + escapeHtml(u.idUser) + '">' + escapeHtml(u.namaLengkap) + ' (' + escapeHtml(u.role) + ')</option>';
    }

    var html =
      '<form id="form-reassign" class="form-stack" novalidate>' +
      '<div class="inline-alert inline-alert-info"><div><strong>Pekerjaan:</strong> ' + escapeHtml(task.judulTugas) + '<br><strong>PIC Saat Ini:</strong> ' + escapeHtml(task.namaPic) + '</div></div>' +
      '<div class="form-group">' +
      '<label for="reassign-pic-select">Pindahkan ke Anggota Lain</label>' +
      '<select id="reassign-pic-select" required>' + opts + '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="reassign-note">Catatan Pemindahan (Opsional)</label>' +
      '<input type="text" id="reassign-note" placeholder="Contoh: PIC sebelumnya sedang bentrok jadwal kuliah">' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-submit-reassign">Pindahkan PIC</button>' +
      '</div></form>';

    openModal('Ganti PIC Pekerjaan', html, false);

    qs('#form-reassign').addEventListener('submit', function (e) {
      e.preventDefault();
      var idPicBaru = String(qs('#reassign-pic-select').value || '').trim();
      var catatan = String(qs('#reassign-note').value || '').trim();
      if (!idPicBaru) {
        showToast('Pilih anggota pengganti terlebih dahulu.', 'error');
        return;
      }

      var btn = qs('#btn-submit-reassign');
      runWithButtonLock(btn, 'Memindahkan...', function () {
        return Api.request('reassignPic', {
          idTugas: task.idTugas,
          idPicBaru: idPicBaru,
          catatan: catatan
        }).then(function (res) {
          invalidateTaskRelatedCaches();
          applyOptimisticTaskUpdate(res.data);
          closeModal();
          showToast(res.message || 'PIC berhasil dipindahkan.', 'success');
          switchTab(state.activeTab, true);
        });
      });
    });
  }

  function openDeleteTaskModal(task) {
    var html =
      '<div class="form-stack">' +
      '<div class="inline-alert inline-alert-danger"><div>Anda yakin ingin menghapus pekerjaan <strong>' + escapeHtml(task.idTugas + ' — ' + task.judulTugas) + '</strong>?<br>Data akan ditandai terhapus dan tidak lagi dihitung pada dashboard progres.</div></div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="button" class="btn btn-danger" id="btn-confirm-delete-task">Ya, Hapus Pekerjaan</button>' +
      '</div></div>';

    openModal('Konfirmasi Hapus Pekerjaan', html, false);

    qs('#btn-confirm-delete-task').addEventListener('click', function () {
      var btn = this;
      runWithButtonLock(btn, 'Menghapus...', function () {
        return Api.request('deleteTask', { idTugas: task.idTugas }).then(function (res) {
          invalidateTaskRelatedCaches();
          closeModal();
          showToast(res.message || 'Pekerjaan dihapus.', 'success');
          switchTab(state.activeTab, true);
        });
      });
    });
  }

  function handleChecklistToggle(checkboxEl, idTugas) {
    var checked = Boolean(checkboxEl.checked);
    var labelEl = checkboxEl.closest('.checklist-toggle');
    var spanEl = labelEl ? labelEl.querySelector('span') : null;

    // Optimistic UI: langsung ubah tampilan lokal
    checkboxEl.disabled = true;
    if (labelEl) {
      if (checked) labelEl.classList.add('checked');
      else labelEl.classList.remove('checked');
    }
    if (spanEl) spanEl.textContent = checked ? 'Sudah Dichecklist' : 'Checklist Selesai';

    var localTask = findTaskInLocalMemory(idTugas);
    if (localTask) localTask.checklistSelesai = checked;

    Api.request('toggleChecklist', { idTugas: idTugas, checked: checked })
      .then(function (res) {
        invalidateTaskRelatedCaches();
        applyOptimisticTaskUpdate(res.data);
        showToast(res.message || 'Checklist diperbarui.', 'success');
      })
      .catch(function (err) {
        // Rollback Optimistic UI jika server menolak
        checkboxEl.checked = !checked;
        if (labelEl) {
          if (!checked) labelEl.classList.add('checked');
          else labelEl.classList.remove('checked');
        }
        if (spanEl) spanEl.textContent = !checked ? 'Sudah Dichecklist' : 'Checklist Selesai';
        if (localTask) localTask.checklistSelesai = !checked;
        showToast(err.message || 'Gagal memperbarui checklist.', 'error');
      })
      .finally(function () {
        checkboxEl.disabled = false;
      });
  }

  function openSubmitKoorModal(task) {
    var revAlert = task.statusKonfirmasi === 'Perlu Revisi'
      ? '<div class="inline-alert inline-alert-danger"><div><strong>Catatan Revisi Sebelumnya:</strong><br>' + escapeHtml(task.catatanPenginti || task.catatanKoor || '-') + '</div></div>'
      : '';

    var html =
      '<form id="form-submit-koor" class="form-stack" novalidate>' +
      revAlert +
      '<div class="inline-alert inline-alert-info"><div><strong>Pekerjaan:</strong> ' + escapeHtml(task.judulTugas) + '<br>Setelah dikirim, status berubah menjadi <strong>Menunggu Koor</strong> untuk diverifikasi Koordinator Sie Anda.</div></div>' +
      '<div class="form-group">' +
      '<label for="submit-catatan">Catatan Pengerjaan (Opsional)</label>' +
      '<textarea id="submit-catatan" placeholder="Contoh: Draft sudah selesai dan dicek ulang bersama tim">' + escapeHtml(task.catatanAnggota || '') + '</textarea>' +
      '</div>' +
      '<div class="form-group">' +
      '<label for="submit-link">Link Bukti Kerja — Google Drive / Canva / Docs (Opsional)</label>' +
      '<input type="url" id="submit-link" placeholder="https://drive.google.com/..." value="' + escapeHtml(task.linkBukti || '') + '">' +
      '<span class="form-hint">Jika diisi, pastikan diawali <code>https://</code> atau <code>http://</code>.</span>' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-submit-to-koor">Kirim Konfirmasi ke Koor</button>' +
      '</div></form>';

    openModal('Ajukan Konfirmasi ke Koordinator', html, false);

    qs('#form-submit-koor').addEventListener('submit', function (e) {
      e.preventDefault();
      var catatanAnggota = String(qs('#submit-catatan').value || '').trim();
      var linkBukti = String(qs('#submit-link').value || '').trim();

      if (linkBukti && !/^https?:\/\//i.test(linkBukti)) {
        showToast('Link bukti harus diawali http:// atau https://', 'error');
        return;
      }

      var btn = qs('#btn-submit-to-koor');
      runWithButtonLock(btn, 'Mengirim...', function () {
        return Api.request('submitToKoor', {
          idTugas: task.idTugas,
          catatanAnggota: catatanAnggota,
          linkBukti: linkBukti
        }).then(function (res) {
          invalidateTaskRelatedCaches();
          applyOptimisticTaskUpdate(res.data);
          closeModal();
          showToast(res.message || 'Konfirmasi terkirim ke Koor.', 'success');
          switchTab(state.activeTab, true);
        });
      });
    });
  }

  function openReviewModal(task, stage) {
    var isPenginti = stage === 'penginti';
    var title = isPenginti ? 'Konfirmasi Lanjutan Penginti' : 'Konfirmasi Pekerjaan Anggota (Koor)';
    var buktiHtml = task.linkBukti
      ? '<a href="' + escapeHtml(task.linkBukti) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(task.linkBukti) + '</a>'
      : '<span class="form-hint">Tidak ada link bukti dilampirkan</span>';

    var koorNoteBlock = isPenginti
      ? '<div class="detail-item" style="margin-bottom:12px"><label>Konfirmasi Koordinator (' + escapeHtml(task.namaKoorKonfirm || '-') + ')</label><div class="detail-val">' + escapeHtml(task.catatanKoor || 'Disetujui Koor tanpa catatan tambahan') + '</div></div>'
      : '';

    var html =
      '<form id="form-review-task" class="form-stack" novalidate>' +
      '<div class="detail-grid">' +
      '<div class="detail-item"><label>Pekerjaan</label><div class="detail-val">' + escapeHtml(task.idTugas + ' — ' + task.judulTugas) + '</div></div>' +
      '<div class="detail-item"><label>PIC & Sie</label><div class="detail-val">' + escapeHtml(task.namaPic + ' (Sie ' + task.namaSie + ')') + '</div></div>' +
      '<div class="detail-item"><label>Catatan Anggota</label><div class="detail-val">' + escapeHtml(task.catatanAnggota || '-') + '</div></div>' +
      '<div class="detail-item"><label>Link Bukti</label><div class="detail-val">' + buktiHtml + '</div></div>' +
      '</div>' +
      koorNoteBlock +
      '<div class="form-group">' +
      '<label for="review-catatan">' + (isPenginti ? 'Catatan Penginti' : 'Catatan Koordinator') + ' <span class="form-hint">(Wajib diisi jika memilih Minta Revisi)</span></label>' +
      '<textarea id="review-catatan" placeholder="Tulis apresiasi / catatan ACC atau detail hal yang perlu direvisi..."></textarea>' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="button" class="btn btn-danger" id="btn-review-revise">Minta Revisi</button>' +
      '<button type="button" class="btn btn-success" id="btn-review-approve">' + (isPenginti ? 'Konfirmasi Akhir (Selesai)' : 'Konfirmasi & Teruskan ke Penginti') + '</button>' +
      '</div></form>';

    openModal(title, html, true);

    function submitDecision(decision, btnEl) {
      var note = String(qs('#review-catatan').value || '').trim();
      if (decision === 'revise' && !note) {
        showToast('Alasan revisi wajib diisi terlebih dahulu.', 'error');
        qs('#review-catatan').focus();
        return;
      }

      var actionName = isPenginti ? 'pengintiReview' : 'koorReview';
      var payload = {
        idTugas: task.idTugas,
        decision: decision
      };
      if (isPenginti) payload.catatanPenginti = note;
      else payload.catatanKoor = note;

      runWithButtonLock(btnEl, 'Memproses...', function () {
        return Api.request(actionName, payload).then(function (res) {
          invalidateTaskRelatedCaches();
          applyOptimisticTaskUpdate(res.data);
          closeModal();
          showToast(res.message || 'Keputusan tersimpan.', 'success');
          switchTab(state.activeTab, true);
        });
      });
    }

    qs('#btn-review-approve').addEventListener('click', function () {
      submitDecision('approve', this);
    });
    qs('#btn-review-revise').addEventListener('click', function () {
      submitDecision('revise', this);
    });
  }

  function openTaskDetailModal(idTugas) {
    openModal('Detail Pekerjaan — ' + idTugas, renderLoadingSkeleton(), true);

    Api.request('getTaskDetail', { idTugas: idTugas })
      .then(function (res) {
        var t = res.data.task;
        var logs = res.data.logs || [];
        var html =
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px">' +
          '<span class="task-id-code" style="margin:0">' + escapeHtml(t.idTugas) + '</span>' +
          sieBadgeHtml(t.namaSie, t.warnaSie) +
          statusBadgeHtml(t.statusKonfirmasi) +
          deadlineBadgeHtml(t) +
          prioBadgeHtml(t.prioritas) +
          '</div>' +
          '<h3 style="margin-bottom:8px;font-size:1.12rem">' + escapeHtml(t.judulTugas) + '</h3>' +
          '<p style="color:#475569;margin-bottom:16px;font-size:0.88rem">' + escapeHtml(t.deskripsi || 'Tidak ada deskripsi tambahan.') + '</p>' +
          '<div class="detail-grid">' +
          '<div class="detail-item"><label>PIC Penanggung Jawab</label><div class="detail-val">' + escapeHtml(t.namaPic) + '</div></div>' +
          '<div class="detail-item"><label>Dibuat Oleh</label><div class="detail-val">' + escapeHtml(t.namaPembuat || '-') + ' (' + escapeHtml(t.dibuatPada || '-') + ')</div></div>' +
          '<div class="detail-item"><label>Catatan & Bukti Anggota</label><div class="detail-val">' + escapeHtml(t.catatanAnggota || '-') + (t.linkBukti ? '<br><a href="' + escapeHtml(t.linkBukti) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t.linkBukti) + '</a>' : '') + '</div></div>' +
          '<div class="detail-item"><label>Konfirmasi Koor</label><div class="detail-val">' + (t.namaKoorKonfirm ? escapeHtml(t.namaKoorKonfirm) + ' (' + escapeHtml(t.dikonfirmasiKoorPada) + ')<br>' + escapeHtml(t.catatanKoor || '-') : '-') + '</div></div>' +
          '<div class="detail-item"><label>Konfirmasi Akhir Penginti</label><div class="detail-val">' + (t.namaPengintiKonfirm ? escapeHtml(t.namaPengintiKonfirm) + ' (' + escapeHtml(t.dikonfirmasiPengintiPada) + ')<br>' + escapeHtml(t.catatanPenginti || '-') : '-') + '</div></div>' +
          '<div class="detail-item"><label>Terakhir Diperbarui</label><div class="detail-val">' + escapeHtml(t.diperbaruiPada || '-') + '</div></div>' +
          '</div>';

        html += '<h4 style="margin:14px 0 8px;font-size:0.9rem">Riwayat Perubahan Tugas Ini</h4>';
        if (!logs.length) {
          html += '<p class="form-hint">Belum ada catatan log untuk tugas ini.</p>';
        } else {
          html += '<div style="border:1px solid #E2E8F0;border-radius:10px;overflow:hidden">';
          for (var i = 0; i < logs.length; i++) {
            var lg = logs[i];
            html +=
              '<div class="timeline-item" style="padding:10px 14px">' +
              '<span class="timeline-dot"></span>' +
              '<div class="timeline-body">' +
              '<div class="timeline-top"><strong>' + escapeHtml(lg.namaAktor) + '</strong>' + roleBadgeHtml(lg.roleAktor) + '<span class="badge badge-status-belum">' + escapeHtml(lg.aksi) + '</span></div>' +
              '<div class="timeline-detail">' + escapeHtml(lg.detail) + '</div>' +
              '<div class="timeline-time">' + escapeHtml(lg.waktu) + ' WIB</div>' +
              '</div></div>';
          }
          html += '</div>';
        }

        html += '<div class="modal-footer"><button type="button" class="btn btn-primary" data-action="close-modal">Tutup</button></div>';
        qs('#modal-body').innerHTML = html;
      })
      .catch(function (err) {
        qs('#modal-body').innerHTML = renderEmptyState('Gagal Memuat Detail', err.message, '');
      });
  }

  /* ==========================================================================
   * 3. HALAMAN RIWAYAT AKTIVITAS (LOG)
   * ========================================================================== */
  function loadLogs(forceRefresh) {
    var f = state.logsFilter;
    var cached = !forceRefresh ? Api.getCache('logs', f) : null;
    if (cached) {
      state.logsData = cached;
      renderLogsView();
      return;
    }

    qs('#main-content').innerHTML = renderLogsShellHtml(true);
    bindLogsFilterEvents();

    Api.cachedRequest('logs', 'getLogs', f, forceRefresh)
      .then(function (res) {
        state.logsData = res.data;
        if (state.activeTab === 'logs') {
          renderLogsView();
        }
      })
      .catch(function (err) {
        if (state.activeTab === 'logs') {
          qs('#logs-list-region').innerHTML = renderEmptyState('Gagal Memuat Riwayat', err.message, '');
        }
      });
  }

  function renderLogsShellHtml(isLoading) {
    var f = state.logsFilter;
    var html = '<section class="panel-card"><div class="filter-bar">';
    html += '<input type="text" id="filter-log-search" class="filter-search" placeholder="Cari aktor, kode tugas, atau keterangan..." value="' + escapeHtml(f.search) + '">';

    if (state.user.role === 'Penginti') {
      html += '<select id="filter-log-sie" class="filter-select"><option value="">Semua Sie</option>';
      for (var s = 0; s < state.sieList.length; s++) {
        var so = state.sieList[s];
        html += '<option value="' + escapeHtml(so.idSie) + '"' + (f.sieId === so.idSie ? ' selected' : '') + '>Sie ' + escapeHtml(so.namaSie) + '</option>';
      }
      html += '</select>';
    }

    var aksiList = ['BUAT_TUGAS', 'UBAH_TUGAS', 'PINDAH_PIC', 'HAPUS_TUGAS', 'CHECKLIST', 'AJUKAN_KOOR', 'KONFIRMASI_KOOR', 'REVISI_KOOR', 'KONFIRMASI_PENGINTI', 'REVISI_PENGINTI'];
    html += '<select id="filter-log-aksi" class="filter-select"><option value="">Semua Aksi</option>';
    for (var a = 0; a < aksiList.length; a++) {
      html += '<option value="' + aksiList[a] + '"' + (f.aksi === aksiList[a] ? ' selected' : '') + '>' + aksiList[a] + '</option>';
    }
    html += '</select></div>';

    html += '<div id="logs-list-region">' + (isLoading ? '<div class="panel-body">' + renderLoadingSkeleton() + '</div>' : '') + '</div>';
    html += '</section>';
    return html;
  }

  function renderLogsView() {
    if (!qs('#logs-list-region')) {
      qs('#main-content').innerHTML = renderLogsShellHtml(false);
      bindLogsFilterEvents();
    }

    var res = state.logsData;
    var region = qs('#logs-list-region');
    if (!res || !res.items || !res.items.length) {
      region.innerHTML = renderEmptyState('Belum Ada Aktivitas', 'Riwayat perubahan tugas dan konfirmasi akan muncul otomatis di sini.', '');
      return;
    }

    var html = '<div class="timeline-list">';
    for (var i = 0; i < res.items.length; i++) {
      var lg = res.items[i];
      html +=
        '<div class="timeline-item">' +
        '<span class="timeline-dot" style="background:' + safeColor(lg.warnaSie) + '"></span>' +
        '<div class="timeline-body">' +
        '<div class="timeline-top">' +
        '<strong>' + escapeHtml(lg.namaAktor) + '</strong>' +
        roleBadgeHtml(lg.roleAktor) +
        sieBadgeHtml(lg.namaSie, lg.warnaSie) +
        '<span class="badge badge-status-belum">' + escapeHtml(lg.aksi) + '</span>' +
        (lg.idTugas ? '<button type="button" class="btn-link" style="padding:2px 6px" data-action="view-task" data-id="' + escapeHtml(lg.idTugas) + '">' + escapeHtml(lg.idTugas) + '</button>' : '') +
        '</div>' +
        '<div class="timeline-detail">' + escapeHtml(lg.detail) + '</div>' +
        '<div class="timeline-time">' + escapeHtml(lg.waktu) + ' WIB</div>' +
        '</div></div>';
    }
    html += '</div>';

    var startNum = res.offset + 1;
    var endNum = res.offset + res.items.length;
    html +=
      '<div class="pagination-bar">' +
      '<span>Menampilkan <strong>' + startNum + '–' + endNum + '</strong> dari <strong>' + res.total + '</strong> riwayat</span>' +
      '<div class="pagination-controls">' +
      '<button type="button" class="btn btn-outline btn-xs" data-action="logs-prev"' + (res.offset <= 0 ? ' disabled' : '') + '>Sebelumnya</button>' +
      '<button type="button" class="btn btn-outline btn-xs" data-action="logs-next"' + (!res.hasMore ? ' disabled' : '') + '>Berikutnya</button>' +
      '</div></div>';

    region.innerHTML = html;
  }

  function bindLogsFilterEvents() {
    var sInput = qs('#filter-log-search');
    if (sInput) {
      sInput.addEventListener('input', function () {
        var val = String(sInput.value || '').trim();
        global.clearTimeout(state.searchTimer);
        state.searchTimer = global.setTimeout(function () {
          state.logsFilter.search = val;
          state.logsFilter.offset = 0;
          loadLogs(false);
        }, 350);
      });
    }
    var sieSel = qs('#filter-log-sie');
    if (sieSel) {
      sieSel.addEventListener('change', function () {
        state.logsFilter.sieId = sieSel.value;
        state.logsFilter.offset = 0;
        loadLogs(false);
      });
    }
    var aksiSel = qs('#filter-log-aksi');
    if (aksiSel) {
      aksiSel.addEventListener('change', function () {
        state.logsFilter.aksi = aksiSel.value;
        state.logsFilter.offset = 0;
        loadLogs(false);
      });
    }
  }

  /* ==========================================================================
   * 4. HALAMAN LAPORAN & EXPORT CSV / PRINT PDF (PENGINTI & KOOR)
   * ========================================================================== */
  function loadReport(forceRefresh) {
    var f = state.reportFilter;
    var cached = !forceRefresh ? Api.getCache('report', f) : null;
    if (cached) {
      state.reportData = cached;
      renderReportView();
      return;
    }

    qs('#main-content').innerHTML = renderLoadingSkeleton();
    Api.cachedRequest('report', 'getReport', f, forceRefresh)
      .then(function (res) {
        state.reportData = res.data;
        if (state.activeTab === 'report') {
          renderReportView();
        }
      })
      .catch(function (err) {
        qs('#main-content').innerHTML = renderEmptyState('Gagal Memuat Laporan', err.message, '');
      });
  }

  function renderReportView() {
    var rep = state.reportData;
    if (!rep) return;
    var ov = rep.overall || {};
    var f = state.reportFilter;

    var html =
      '<div class="print-only-header">' +
      '<h2>Laporan Progres Kepanitiaan VINATION 5</h2>' +
      '<p>Dicetak oleh: ' + escapeHtml(state.user.namaLengkap + ' (' + state.user.role + ')') + ' &bull; Waktu: ' + escapeHtml(rep.generatedAtWib) + ' WIB</p>' +
      '</div>';

    // Toolbar Filter & Export
    html += '<section class="panel-card no-print"><div class="panel-header">';
    html += '<div class="panel-title-group"><h2>Filter & Ekspor Laporan Rapat</h2><p>Data ditarik langsung dari Google Sheets (' + escapeHtml(rep.generatedAtWib) + ' WIB)</p></div>';
    html += '<div class="action-cell">';
    html += '<button type="button" class="btn btn-outline btn-sm" data-action="export-csv">' + ICONS.download + '<span>Unduh CSV (Excel)</span></button>';
    html += '<button type="button" class="btn btn-primary btn-sm" data-action="print-report">' + ICONS.printer + '<span>Cetak / Simpan PDF</span></button>';
    html += '</div></div>';
    html += '<div class="filter-bar">';
    if (state.user.role === 'Penginti') {
      html += '<select id="report-filter-sie" class="filter-select"><option value="">Semua Sie</option>';
      for (var s = 0; s < state.sieList.length; s++) {
        var so = state.sieList[s];
        html += '<option value="' + escapeHtml(so.idSie) + '"' + (f.sieId === so.idSie ? ' selected' : '') + '>Sie ' + escapeHtml(so.namaSie) + '</option>';
      }
      html += '</select>';
    }
    var statuses = ['Belum Dikerjakan', 'Perlu Revisi', 'Menunggu Koor', 'Menunggu Penginti', 'Selesai'];
    html += '<select id="report-filter-status" class="filter-select"><option value="">Semua Status</option>';
    for (var st = 0; st < statuses.length; st++) {
      html += '<option value="' + statuses[st] + '"' + (f.status === statuses[st] ? ' selected' : '') + '>' + statuses[st] + '</option>';
    }
    html += '</select></div></section>';

    // Ringkasan KPI Laporan
    html += '<section class="kpi-grid">';
    html += kpiCardHtml('Total Tugas', ov.total || 0, 'Sesuai filter aktif', '#0D9488', '#F0FDFA', ICONS.layers);
    html += kpiCardHtml('Selesai Final', (ov.selesai || 0) + ' (' + (ov.progressPercent || 0) + '%)', 'Disetujui Penginti', '#059669', '#D1FAE5', ICONS.check);
    html += kpiCardHtml('Dalam Antrean', (ov.menungguKoor || 0) + (ov.menungguPenginti || 0), (ov.menungguKoor || 0) + ' Koor &bull; ' + (ov.menungguPenginti || 0) + ' Penginti', '#0284C7', '#E0F2FE', ICONS.clock);
    html += kpiCardHtml('Terlambat', ov.terlambat || 0, (ov.perluRevisi || 0) + ' berstatus revisi', '#E11D48', '#FFE4E6', ICONS.alert);
    html += '</section>';

    // Rekap per Sie
    html += '<section class="panel-card"><div class="panel-header"><div class="panel-title-group"><h2>Rekap Progres per Sie</h2></div></div>';
    html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Sie</th><th>Total</th><th>Belum</th><th>Revisi</th><th>Menunggu Koor</th><th>Menunggu Penginti</th><th>Selesai</th><th>Progres</th></tr></thead><tbody>';
    var sums = rep.sieSummaries || [];
    for (var i = 0; i < sums.length; i++) {
      var ss = sums[i];
      var stObj = ss.stats || {};
      html +=
        '<tr>' +
        '<td>' + sieBadgeHtml(ss.namaSie, ss.warnaAksen) + '</td>' +
        '<td><strong>' + (stObj.total || 0) + '</strong></td>' +
        '<td>' + (stObj.belumDikerjakan || 0) + '</td>' +
        '<td>' + (stObj.perluRevisi || 0) + '</td>' +
        '<td>' + (stObj.menungguKoor || 0) + '</td>' +
        '<td>' + (stObj.menungguPenginti || 0) + '</td>' +
        '<td><strong>' + (stObj.selesai || 0) + '</strong></td>' +
        '<td><strong>' + (stObj.progressPercent || 0) + '%</strong></td>' +
        '</tr>';
    }
    html += '</tbody></table></div></section>';

    // Daftar Tugas Lengkap pada Laporan
    html += '<section class="panel-card"><div class="panel-header"><div class="panel-title-group"><h2>Daftar Pekerjaan (' + (rep.tasks ? rep.tasks.length : 0) + ')</h2></div></div>';
    if (!rep.tasks || !rep.tasks.length) {
      html += renderEmptyState('Tidak Ada Data Tugas', 'Ubah filter laporan untuk melihat daftar pekerjaan.', '');
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode & Judul</th><th>Sie</th><th>PIC</th><th>Deadline</th><th>Status</th><th>Konfirmasi Koor / Penginti</th></tr></thead><tbody>';
      for (var t = 0; t < rep.tasks.length; t++) {
        var tk = rep.tasks[t];
        html +=
          '<tr>' +
          '<td><span class="task-id-code">' + escapeHtml(tk.idTugas) + '</span><br><strong>' + escapeHtml(tk.judulTugas) + '</strong></td>' +
          '<td>' + escapeHtml(tk.namaSie) + '</td>' +
          '<td>' + escapeHtml(tk.namaPic) + '</td>' +
          '<td>' + deadlineBadgeHtml(tk) + '</td>' +
          '<td>' + statusBadgeHtml(tk.statusKonfirmasi) + '</td>' +
          '<td>' +
          '<div class="task-sub-note">Koor: ' + escapeHtml(tk.namaKoorKonfirm || '-') + '</div>' +
          '<div class="task-sub-note">Penginti: ' + escapeHtml(tk.namaPengintiKonfirm || '-') + '</div>' +
          '</td></tr>';
      }
      html += '</tbody></table></div>';
    }
    html += '</section>';

    qs('#main-content').innerHTML = html;

    var rSie = qs('#report-filter-sie');
    if (rSie) {
      rSie.addEventListener('change', function () {
        state.reportFilter.sieId = rSie.value;
        loadReport(false);
      });
    }
    var rSt = qs('#report-filter-status');
    if (rSt) {
      rSt.addEventListener('change', function () {
        state.reportFilter.status = rSt.value;
        loadReport(false);
      });
    }
  }

  function exportReportCsv() {
    if (!state.reportData || !state.reportData.tasks) {
      showToast('Tidak ada data laporan untuk diunduh.', 'error');
      return;
    }

    var headers = ['IdTugas', 'Sie', 'JudulTugas', 'PIC', 'Prioritas', 'Deadline', 'StatusDeadline', 'Checklist', 'StatusKonfirmasi', 'CatatanAnggota', 'LinkBukti', 'KonfirmasiKoor', 'KonfirmasiPenginti'];
    var rows = [headers];
    var list = state.reportData.tasks;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      rows.push([
        t.idTugas,
        t.namaSie,
        t.judulTugas,
        t.namaPic,
        t.prioritas,
        t.deadline,
        t.deadlineStatus,
        t.checklistSelesai ? 'YA' : 'TIDAK',
        t.statusKonfirmasi,
        t.catatanAnggota,
        t.linkBukti,
        t.namaKoorKonfirm ? (t.namaKoorKonfirm + ' (' + t.dikonfirmasiKoorPada + ')') : '-',
        t.namaPengintiKonfirm ? (t.namaPengintiKonfirm + ' (' + t.dikonfirmasiPengintiPada + ')') : '-'
      ]);
    }

    var csvLines = [];
    for (var r = 0; r < rows.length; r++) {
      var cols = [];
      for (var c = 0; c < rows[r].length; c++) {
        var cell = String(rows[r][c] === undefined || rows[r][c] === null ? '' : rows[r][c]).replace(/"/g, '""');
        cols.push('"' + cell + '"');
      }
      csvLines.push(cols.join(','));
    }

    // UTF-8 BOM agar Excel langsung membaca karakter & kolom rapi
    var blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'Laporan-VINATION5-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File CSV laporan berhasil diunduh.', 'success');
  }

  /* ==========================================================================
   * 5. HALAMAN KELOLA MASTER SIE & AKUN PANITIA (KHUSUS PENGINTI)
   * ========================================================================== */
  function loadMaster(forceRefresh) {
    if (state.user.role !== 'Penginti') {
      qs('#main-content').innerHTML = renderEmptyState('Akses Terbatas', 'Menu ini khusus untuk Pengurus Inti.', '');
      return;
    }

    if (state.masterSubTab === 'sie') {
      var cachedSie = !forceRefresh ? Api.getCache('sieAll', {}) : null;
      if (cachedSie) {
        state.sieAllData = cachedSie;
        renderMasterView();
        return;
      }
      qs('#main-content').innerHTML = renderMasterHeaderHtml() + renderLoadingSkeleton();
      Api.cachedRequest('sieAll', 'getSieAll', {}, forceRefresh)
        .then(function (res) {
          state.sieAllData = res.data;
          if (state.activeTab === 'master') renderMasterView();
        })
        .catch(function (err) {
          qs('#main-content').innerHTML = renderMasterHeaderHtml() + renderEmptyState('Gagal Memuat Sie', err.message, '');
        });
    } else {
      var f = state.usersFilter;
      var cachedUsers = !forceRefresh ? Api.getCache('users', f) : null;
      if (cachedUsers) {
        state.usersData = cachedUsers;
        renderMasterView();
        return;
      }
      qs('#main-content').innerHTML = renderMasterHeaderHtml() + renderLoadingSkeleton();
      Api.cachedRequest('users', 'getUsers', f, forceRefresh)
        .then(function (res) {
          state.usersData = res.data;
          if (state.activeTab === 'master') renderMasterView();
        })
        .catch(function (err) {
          qs('#main-content').innerHTML = renderMasterHeaderHtml() + renderEmptyState('Gagal Memuat Akun', err.message, '');
        });
    }
  }

  function renderMasterHeaderHtml() {
    return (
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
      '<div class="seg-tabs">' +
      '<button type="button" class="seg-tab' + (state.masterSubTab === 'sie' ? ' active' : '') + '" data-action="master-subtab" data-id="sie">Master Sie</button>' +
      '<button type="button" class="seg-tab' + (state.masterSubTab === 'users' ? ' active' : '') + '" data-action="master-subtab" data-id="users">Akun Panitia</button>' +
      '</div>' +
      (state.masterSubTab === 'sie'
        ? '<button type="button" class="btn btn-primary btn-sm" data-action="open-sie-form">' + ICONS.plus + '<span>Tambah Sie Baru</span></button>'
        : '<button type="button" class="btn btn-primary btn-sm" data-action="open-user-form">' + ICONS.plus + '<span>Tambah Akun Panitia</span></button>') +
      '</div>'
    );
  }

  function renderMasterView() {
    var html = renderMasterHeaderHtml();

    if (state.masterSubTab === 'sie') {
      var sieItems = (state.sieAllData && state.sieAllData.items) ? state.sieAllData.items : [];
      html += '<section class="panel-card"><div class="panel-header"><div class="panel-title-group"><h2>Daftar Sie Kepanitiaan VINATION 5</h2><p>Atur nama sie, warna identitas, dan status aktif.</p></div></div>';
      if (!sieItems.length) {
        html += renderEmptyState('Belum Ada Sie', 'Tambahkan sie pertama Anda.', '');
      } else {
        html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode & Nama Sie</th><th>Deskripsi</th><th>Panitia & Tugas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        for (var i = 0; i < sieItems.length; i++) {
          var s = sieItems[i];
          html +=
            '<tr>' +
            '<td><span class="task-id-code">' + escapeHtml(s.idSie) + '</span><br>' + sieBadgeHtml(s.namaSie, s.warnaAksen) + '</td>' +
            '<td>' + escapeHtml(s.deskripsi || '-') + '</td>' +
            '<td><strong>' + (s.jumlahPanitia || 0) + '</strong> panitia &bull; <strong>' + (s.jumlahTugas || 0) + '</strong> tugas</td>' +
            '<td><span class="badge ' + (s.statusAktif === 'Aktif' ? 'badge-status-selesai' : 'badge-status-revisi') + '">' + escapeHtml(s.statusAktif) + '</span></td>' +
            '<td><button type="button" class="btn btn-outline btn-xs" data-action="edit-sie" data-id="' + escapeHtml(s.idSie) + '">' + ICONS.edit + '<span>Edit</span></button></td>' +
            '</tr>';
        }
        html += '</tbody></table></div>';
      }
      html += '</section>';
      qs('#main-content').innerHTML = html;
      return;
    }

    // Sub-tab Akun Panitia
    var uf = state.usersFilter;
    var uRes = state.usersData || { items: [], total: 0, offset: 0, hasMore: false };
    html += '<section class="panel-card"><div class="filter-bar">';
    html += '<input type="text" id="filter-user-search" class="filter-search" placeholder="Cari nama, username, atau kode akun..." value="' + escapeHtml(uf.search) + '">';
    html += '<select id="filter-user-role" class="filter-select"><option value="">Semua Role</option>';
    var roles = ['Penginti', 'Koor', 'Anggota'];
    for (var r = 0; r < roles.length; r++) {
      html += '<option value="' + roles[r] + '"' + (uf.role === roles[r] ? ' selected' : '') + '>' + roles[r] + '</option>';
    }
    html += '</select>';
    html += '<select id="filter-user-sie" class="filter-select"><option value="">Semua Sie</option>';
    for (var k = 0; k < state.sieList.length; k++) {
      var sk = state.sieList[k];
      html += '<option value="' + escapeHtml(sk.idSie) + '"' + (uf.sieId === sk.idSie ? ' selected' : '') + '>Sie ' + escapeHtml(sk.namaSie) + '</option>';
    }
    html += '</select></div>';

    if (!uRes.items || !uRes.items.length) {
      html += renderEmptyState('Akun Panitia Tidak Ditemukan', 'Tambahkan akun baru atau ubah filter pencarian.', '');
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Panitia</th><th>Username</th><th>Role & Sie</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      for (var u = 0; u < uRes.items.length; u++) {
        var usr = uRes.items[u];
        html +=
          '<tr>' +
          '<td><span class="task-id-code">' + escapeHtml(usr.idUser) + '</span><br><strong>' + escapeHtml(usr.namaLengkap) + '</strong></td>' +
          '<td><code>' + escapeHtml(usr.username) + '</code></td>' +
          '<td><div style="display:flex;flex-wrap:wrap;gap:6px">' + roleBadgeHtml(usr.role) + sieBadgeHtml(usr.namaSie, usr.warnaSie) + '</div></td>' +
          '<td><span class="badge ' + (usr.statusAktif === 'Aktif' ? 'badge-status-selesai' : 'badge-status-revisi') + '">' + escapeHtml(usr.statusAktif) + '</span></td>' +
          '<td><button type="button" class="btn btn-outline btn-xs" data-action="edit-user" data-id="' + escapeHtml(usr.idUser) + '">' + ICONS.edit + '<span>Edit / Reset PIN</span></button></td>' +
          '</tr>';
      }
      html += '</tbody></table></div>';

      var startU = uRes.offset + 1;
      var endU = uRes.offset + uRes.items.length;
      html +=
        '<div class="pagination-bar">' +
        '<span>Menampilkan <strong>' + startU + '–' + endU + '</strong> dari <strong>' + uRes.total + '</strong> akun</span>' +
        '<div class="pagination-controls">' +
        '<button type="button" class="btn btn-outline btn-xs" data-action="users-prev"' + (uRes.offset <= 0 ? ' disabled' : '') + '>Sebelumnya</button>' +
        '<button type="button" class="btn btn-outline btn-xs" data-action="users-next"' + (!uRes.hasMore ? ' disabled' : '') + '>Berikutnya</button>' +
        '</div></div>';
    }
    html += '</section>';
    qs('#main-content').innerHTML = html;

    var usInput = qs('#filter-user-search');
    if (usInput) {
      usInput.addEventListener('input', function () {
        var v = String(usInput.value || '').trim();
        global.clearTimeout(state.searchTimer);
        state.searchTimer = global.setTimeout(function () {
          state.usersFilter.search = v;
          state.usersFilter.offset = 0;
          loadMaster(false);
        }, 350);
      });
    }
    var urSel = qs('#filter-user-role');
    if (urSel) {
      urSel.addEventListener('change', function () {
        state.usersFilter.role = urSel.value;
        state.usersFilter.offset = 0;
        loadMaster(false);
      });
    }
    var uSieSel = qs('#filter-user-sie');
    if (uSieSel) {
      uSieSel.addEventListener('change', function () {
        state.usersFilter.sieId = uSieSel.value;
        state.usersFilter.offset = 0;
        loadMaster(false);
      });
    }
  }

  function openSieFormModal(existing) {
    var isEdit = Boolean(existing);
    var html =
      '<form id="form-sie" class="form-stack" novalidate>' +
      '<div class="form-grid-2">' +
      '<div class="form-group"><label for="sie-id-preview">Kode Sie (Otomatis)</label><input type="text" id="sie-id-preview" value="' + escapeHtml(isEdit ? existing.idSie : 'Menghitung kode...') + '" readonly></div>' +
      '<div class="form-group"><label for="sie-warna">Warna Identitas Sie</label><input type="color" id="sie-warna" style="height:42px;padding:4px" value="' + safeColor(isEdit ? existing.warnaAksen : '#0284C7') + '"></div>' +
      '</div>' +
      '<div class="form-group"><label for="sie-nama">Nama Sie</label><input type="text" id="sie-nama" placeholder="Contoh: Sponsor & Dana Usaha" value="' + escapeHtml(isEdit ? existing.namaSie : '') + '" required></div>' +
      '<div class="form-group"><label for="sie-deskripsi">Deskripsi Tugas Sie</label><textarea id="sie-deskripsi" placeholder="Ruang lingkup tanggung jawab sie...">' + escapeHtml(isEdit ? existing.deskripsi : '') + '</textarea></div>' +
      '<div class="form-group"><label for="sie-status">Status</label><select id="sie-status">' +
      '<option value="Aktif"' + (!isEdit || existing.statusAktif === 'Aktif' ? ' selected' : '') + '>Aktif</option>' +
      '<option value="Nonaktif"' + (isEdit && existing.statusAktif === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
      '</select></div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-save-sie">' + (isEdit ? 'Simpan Perubahan' : 'Tambah Sie') + '</button>' +
      '</div></form>';

    openModal(isEdit ? 'Edit Sie — ' + existing.namaSie : 'Tambah Sie Kepanitiaan', html, false);

    if (!isEdit) {
      Api.request('getNextId', { entity: 'sie' }).then(function (res) {
        var el = qs('#sie-id-preview');
        if (el) el.value = res.data.nextId;
      }).catch(function () {});
    }

    qs('#form-sie').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        idSie: isEdit ? existing.idSie : '',
        namaSie: String(qs('#sie-nama').value || '').trim(),
        deskripsi: String(qs('#sie-deskripsi').value || '').trim(),
        warnaAksen: String(qs('#sie-warna').value || '#0D9488').trim(),
        statusAktif: String(qs('#sie-status').value || 'Aktif').trim()
      };
      if (!payload.namaSie || payload.namaSie.length < 2) {
        showToast('Nama Sie minimal 2 karakter.', 'error');
        return;
      }

      var btn = qs('#btn-save-sie');
      runWithButtonLock(btn, 'Menyimpan...', function () {
        return Api.request('saveSie', payload).then(function (res) {
          Api.invalidateCache(['sieAll', 'dashboard', 'report']);
          return Api.request('getMe', {}).then(function (meRes) {
            state.sieList = meRes.data.sieList || [];
            state.members = meRes.data.members || [];
            closeModal();
            showToast(res.message || 'Sie tersimpan.', 'success');
            loadMaster(true);
          });
        });
      });
    });
  }

  function openUserFormModal(existing) {
    var isEdit = Boolean(existing);
    var sieOpts = '<option value="">-- Pilih Sie Panitia --</option>';
    for (var i = 0; i < state.sieList.length; i++) {
      var s = state.sieList[i];
      var sel = isEdit && existing.idSie === s.idSie ? ' selected' : '';
      sieOpts += '<option value="' + escapeHtml(s.idSie) + '"' + sel + '>' + escapeHtml(s.namaSie) + '</option>';
    }

    var roles = ['Penginti', 'Koor', 'Anggota'];
    var roleOpts = '';
    for (var r = 0; r < roles.length; r++) {
      var selR = (isEdit ? existing.role : 'Anggota') === roles[r] ? ' selected' : '';
      roleOpts += '<option value="' + roles[r] + '"' + selR + '>' + roles[r] + '</option>';
    }

    var html =
      '<form id="form-user" class="form-stack" novalidate>' +
      '<div class="form-grid-2">' +
      '<div class="form-group"><label for="user-id-preview">Kode Akun (Otomatis)</label><input type="text" id="user-id-preview" value="' + escapeHtml(isEdit ? existing.idUser : 'Menghitung kode...') + '" readonly></div>' +
      '<div class="form-group"><label for="user-role">Role Panitia</label><select id="user-role">' + roleOpts + '</select></div>' +
      '</div>' +
      '<div class="form-group"><label for="user-nama">Nama Lengkap</label><input type="text" id="user-nama" placeholder="Contoh: Rina Kartika" value="' + escapeHtml(isEdit ? existing.namaLengkap : '') + '" required></div>' +
      '<div class="form-grid-2">' +
      '<div class="form-group"><label for="user-username">Username / Email Login</label><input type="text" id="user-username" placeholder="Contoh: rina.acara" value="' + escapeHtml(isEdit ? existing.username : '') + '" required></div>' +
      '<div class="form-group"><label for="user-password">' + (isEdit ? 'Reset Password/PIN (Kosongkan jika tetap)' : 'Password / PIN (Min. 4 karakter)') + '</label><input type="password" id="user-password" placeholder="' + (isEdit ? 'Biarkan kosong bila tidak diubah' : 'Masukkan password/PIN') + '"></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
      '<div class="form-group"><label for="user-sie">Sie</label><select id="user-sie" required>' + sieOpts + '</select></div>' +
      '<div class="form-group"><label for="user-status">Status Akun</label><select id="user-status">' +
      '<option value="Aktif"' + (!isEdit || existing.statusAktif === 'Aktif' ? ' selected' : '') + '>Aktif</option>' +
      '<option value="Nonaktif"' + (isEdit && existing.statusAktif === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
      '</select></div></div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-outline" data-action="close-modal">Batal</button>' +
      '<button type="submit" class="btn btn-primary" id="btn-save-user">' + (isEdit ? 'Simpan Perubahan' : 'Buat Akun') + '</button>' +
      '</div></form>';

    openModal(isEdit ? 'Edit Akun — ' + existing.namaLengkap : 'Tambah Akun Panitia Baru', html, false);

    if (!isEdit) {
      Api.request('getNextId', { entity: 'user' }).then(function (res) {
        var el = qs('#user-id-preview');
        if (el) el.value = res.data.nextId;
      }).catch(function () {});
    }

    qs('#form-user').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        idUser: isEdit ? existing.idUser : '',
        namaLengkap: String(qs('#user-nama').value || '').trim(),
        username: String(qs('#user-username').value || '').trim().toLowerCase(),
        password: String(qs('#user-password').value || '').trim(),
        role: String(qs('#user-role').value || 'Anggota').trim(),
        idSie: String(qs('#user-sie').value || '').trim(),
        statusAktif: String(qs('#user-status').value || 'Aktif').trim()
      };

      if (!payload.namaLengkap || payload.namaLengkap.length < 2) {
        showToast('Nama lengkap minimal 2 karakter.', 'error');
        return;
      }
      if (!payload.username) {
        showToast('Username wajib diisi.', 'error');
        return;
      }
      if (!isEdit && payload.password.length < 4) {
        showToast('Password/PIN akun baru minimal 4 karakter.', 'error');
        return;
      }
      if (!payload.idSie) {
        showToast('Pilih Sie panitia terlebih dahulu.', 'error');
        return;
      }

      var btn = qs('#btn-save-user');
      runWithButtonLock(btn, 'Menyimpan...', function () {
        return Api.request('saveUser', payload).then(function (res) {
          Api.invalidateCache(['users', 'dashboard', 'sieAll']);
          return Api.request('getMe', {}).then(function (meRes) {
            state.sieList = meRes.data.sieList || [];
            state.members = meRes.data.members || [];
            closeModal();
            showToast(res.message || 'Akun tersimpan.', 'success');
            loadMaster(true);
          });
        });
      });
    });
  }

  /* ==========================================================================
   * DELEGASI EVENT GLOBAL (ANTI INLINE-STRING ONCLICK)
   * ========================================================================== */
  function bindGlobalEvents() {
    qs('#login-form').addEventListener('submit', handleLoginSubmit);

    qs('#btn-toggle-pass').addEventListener('click', function () {
      var input = qs('#login-password');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    qs('#btn-open-server-config').addEventListener('click', openServerConfigModal);
    qs('#btn-logout-desktop').addEventListener('click', handleLogout);
    qs('#btn-refresh-data').addEventListener('click', handleManualRefresh);
    qs('#btn-topbar-add-task').addEventListener('click', function () {
      openTaskFormModal(null);
    });

    qs('#btn-close-modal').addEventListener('click', closeModal);
    qs('#modal-backdrop').addEventListener('click', function (e) {
      if (e.target === qs('#modal-backdrop')) closeModal();
    });

    qs('#btn-close-drawer').addEventListener('click', closeDrawer);
    qs('#mobile-drawer-backdrop').addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
        closeDrawer();
      } else if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute('data-action') === 'open-sie-tasks') {
        e.preventDefault();
        e.target.click();
      }
    });

    // Event Delegation untuk klik dinamis (menggunakan data-action & data-id)
    document.addEventListener('click', function (e) {
      var target = e.target.closest('[data-action]');
      if (!target) return;

      var action = target.getAttribute('data-action');
      var id = target.getAttribute('data-id') || '';

      switch (action) {
        case 'close-modal':
          closeModal();
          break;
        case 'open-drawer':
          openDrawer();
          break;
        case 'nav-tab':
          switchTab(id, false);
          break;
        case 'nav-tab-drawer':
          closeDrawer();
          switchTab(id, false);
          break;
        case 'refresh-from-drawer':
          closeDrawer();
          handleManualRefresh();
          break;
        case 'logout':
          handleLogout();
          break;
        case 'open-sie-tasks':
          state.tasksFilter.sieId = id;
          state.tasksFilter.picId = '';
          state.tasksFilter.offset = 0;
          switchTab('tasks', false);
          break;
        case 'filter-by-pic':
          state.tasksFilter.picId = id;
          state.tasksFilter.offset = 0;
          switchTab('tasks', false);
          break;
        case 'reset-task-filters':
          state.tasksFilter.search = '';
          state.tasksFilter.sieId = '';
          state.tasksFilter.status = '';
          state.tasksFilter.picId = '';
          state.tasksFilter.deadlineFilter = '';
          state.tasksFilter.onlyMine = false;
          state.tasksFilter.offset = 0;
          qs('#main-content').innerHTML = renderTasksShellHtml(true);
          bindTasksFilterEvents();
          loadTasks(false);
          break;
        case 'tasks-prev':
          state.tasksFilter.offset = Math.max(0, state.tasksFilter.offset - state.tasksFilter.limit);
          loadTasks(false);
          break;
        case 'tasks-next':
          state.tasksFilter.offset = state.tasksFilter.offset + state.tasksFilter.limit;
          loadTasks(false);
          break;
        case 'logs-prev':
          state.logsFilter.offset = Math.max(0, state.logsFilter.offset - state.logsFilter.limit);
          loadLogs(false);
          break;
        case 'logs-next':
          state.logsFilter.offset = state.logsFilter.offset + state.logsFilter.limit;
          loadLogs(false);
          break;
        case 'users-prev':
          state.usersFilter.offset = Math.max(0, state.usersFilter.offset - state.usersFilter.limit);
          loadMaster(false);
          break;
        case 'users-next':
          state.usersFilter.offset = state.usersFilter.offset + state.usersFilter.limit;
          loadMaster(false);
          break;
        case 'open-create-task':
          openTaskFormModal(null);
          break;
        case 'view-task':
          openTaskDetailModal(id);
          break;
        case 'open-edit-task': {
          var tEdit = findTaskInLocalMemory(id);
          if (tEdit) openTaskFormModal(tEdit);
          break;
        }
        case 'open-reassign-pic': {
          var tMove = findTaskInLocalMemory(id);
          if (tMove) openReassignPicModal(tMove);
          break;
        }
        case 'open-delete-task': {
          var tDel = findTaskInLocalMemory(id);
          if (tDel) openDeleteTaskModal(tDel);
          break;
        }
        case 'open-submit-koor': {
          var tSub = findTaskInLocalMemory(id);
          if (tSub) openSubmitKoorModal(tSub);
          break;
        }
        case 'open-koor-review': {
          var tKoor = findTaskInLocalMemory(id);
          if (tKoor) openReviewModal(tKoor, 'koor');
          break;
        }
        case 'open-penginti-review': {
          var tPeng = findTaskInLocalMemory(id);
          if (tPeng) openReviewModal(tPeng, 'penginti');
          break;
        }
        case 'export-csv':
          exportReportCsv();
          break;
        case 'print-report':
          global.print();
          break;
        case 'master-subtab':
          state.masterSubTab = id;
          loadMaster(false);
          break;
        case 'open-sie-form':
          openSieFormModal(null);
          break;
        case 'edit-sie': {
          var sieList = (state.sieAllData && state.sieAllData.items) ? state.sieAllData.items : [];
          for (var si = 0; si < sieList.length; si++) {
            if (sieList[si].idSie === id) {
              openSieFormModal(sieList[si]);
              break;
            }
          }
          break;
        }
        case 'open-user-form':
          openUserFormModal(null);
          break;
        case 'edit-user': {
          var uList = (state.usersData && state.usersData.items) ? state.usersData.items : [];
          for (var ui = 0; ui < uList.length; ui++) {
            if (uList[ui].idUser === id) {
              openUserFormModal(uList[ui]);
              break;
            }
          }
          break;
        }
      }
    });

    // Event Delegation untuk checkbox checklist anggota
    document.addEventListener('change', function (e) {
      var target = e.target;
      if (target && target.getAttribute('data-action') === 'toggle-checklist') {
        var idTugas = target.getAttribute('data-id') || '';
        if (idTugas) {
          handleChecklistToggle(target, idTugas);
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window);
