/**
 * ============================================================================
 * VINATION 5 — Committee Hub Backend API Controller
 * File: backend/code.gs
 * ============================================================================
 * Standar Rekayasa ZettBOT:
 * - Pembacaan kolom murni berbasis indeks konstanta (COL_*), anti-ketergantungan header.
 * - Seluruh pembacaan data memakai getDisplayValues() (bebas pergeseran timezone).
 * - Seluruh penulisan data diakhiri SpreadsheetApp.flush().
 * - Pencarian, filter, dan paginasi dieksekusi murni di backend.
 * - Generator ID sekuensial MAX + 1 dilindungi LockService.getScriptLock().
 * - Validasi RBAC & State Machine 2 tingkat (Anggota -> Koor -> Penginti) di server.
 * ============================================================================
 */

var COL_SIE = {
  ID_SIE: 0,
  NAMA_SIE: 1,
  DESKRIPSI: 2,
  WARNA_AKSEN: 3,
  STATUS_AKTIF: 4,
  DIBUAT_PADA: 5
};

var COL_USER = {
  ID_USER: 0,
  NAMA_LENGKAP: 1,
  USERNAME: 2,
  PASSWORD_HASH: 3,
  ROLE: 4,
  ID_SIE: 5,
  STATUS_AKTIF: 6,
  DIBUAT_PADA: 7
};

var COL_TUGAS = {
  ID_TUGAS: 0,
  ID_SIE: 1,
  JUDUL_TUGAS: 2,
  DESKRIPSI: 3,
  ID_PIC: 4,
  PRIORITAS: 5,
  DEADLINE: 6,
  CHECKLIST_SELESAI: 7,
  STATUS_KONFIRMASI: 8,
  CATATAN_ANGGOTA: 9,
  LINK_BUKTI: 10,
  CATATAN_KOOR: 11,
  DIKONFIRMASI_KOOR_OLEH: 12,
  DIKONFIRMASI_KOOR_PADA: 13,
  CATATAN_PENGINTI: 14,
  DIKONFIRMASI_PENGINTI_OLEH: 15,
  DIKONFIRMASI_PENGINTI_PADA: 16,
  DIBUAT_OLEH: 17,
  DIBUAT_PADA: 18,
  DIPERBARUI_PADA: 19,
  STATUS_RECORD: 20
};

var COL_LOG = {
  ID_LOG: 0,
  ID_TUGAS: 1,
  ID_SIE: 2,
  ID_AKTOR: 3,
  NAMA_AKTOR: 4,
  ROLE_AKTOR: 5,
  AKSI: 6,
  DETAIL: 7,
  WAKTU: 8
};

var COL_SESI = {
  TOKEN: 0,
  ID_USER: 1,
  ROLE: 2,
  ID_SIE: 3,
  KADALUARSA_PADA: 4,
  DIBUAT_PADA: 5
};

var STATUS_TUGAS = {
  BELUM: 'Belum Dikerjakan',
  REVISI: 'Perlu Revisi',
  MENUNGGU_KOOR: 'Menunggu Koor',
  MENUNGGU_PENGINTI: 'Menunggu Penginti',
  SELESAI: 'Selesai'
};

var VALID_ROLES = ['Penginti', 'Koor', 'Anggota'];
var VALID_PRIORITAS = ['Tinggi', 'Sedang', 'Rendah'];

/**
 * Endpoint GET untuk cek kesehatan API Web App di browser.
 */
function doGet(e) {
  return jsonResponse_({
    ok: true,
    app: 'VINATION 5 Committee Hub API',
    version: '1.0.0',
    serverTimeWib: formatNowWib_(),
    message: 'API aktif dan siap menerima permintaan POST.'
  });
}

/**
 * Endpoint POST utama (CORS-safe menggunakan Content-Type: text/plain;charset=utf-8).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, message: 'Permintaan kosong tidak valid.' });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse_({ ok: false, message: 'Format JSON tidak valid.' });
    }

    var action = String(payload.action || '').trim();
    var token = String(payload.token || '').trim();
    var data = payload.data && typeof payload.data === 'object' ? payload.data : {};

    if (!action) {
      return jsonResponse_({ ok: false, message: 'Parameter action wajib diisi.' });
    }

    // Endpoint publik (tanpa token sesi)
    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        data: {
          status: 'online',
          serverTimeWib: formatNowWib_()
        }
      });
    }

    if (action === 'login') {
      return jsonResponse_(handleLogin_(data));
    }

    if (action === 'logout') {
      return jsonResponse_(handleLogout_(token));
    }

    // Semua endpoint lainnya wajib memiliki sesi valid
    var session = verifySession_(token);
    if (!session) {
      return jsonResponse_({
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'Sesi Anda telah berakhir atau tidak valid. Silakan login kembali.'
      });
    }

    var result;
    switch (action) {
      case 'getMe':
        result = handleGetMe_(session);
        break;
      case 'getDashboard':
        result = handleGetDashboard_(session);
        break;
      case 'getNextId':
        result = handleGetNextId_(session, data);
        break;
      case 'getTasks':
        result = handleGetTasks_(session, data);
        break;
      case 'getTaskDetail':
        result = handleGetTaskDetail_(session, data);
        break;
      case 'createTask':
        result = handleCreateTask_(session, data);
        break;
      case 'updateTask':
        result = handleUpdateTask_(session, data);
        break;
      case 'reassignPic':
        result = handleReassignPic_(session, data);
        break;
      case 'deleteTask':
        result = handleDeleteTask_(session, data);
        break;
      case 'toggleChecklist':
        result = handleToggleChecklist_(session, data);
        break;
      case 'submitToKoor':
        result = handleSubmitToKoor_(session, data);
        break;
      case 'koorReview':
        result = handleKoorReview_(session, data);
        break;
      case 'pengintiReview':
        result = handlePengintiReview_(session, data);
        break;
      case 'getLogs':
        result = handleGetLogs_(session, data);
        break;
      case 'getReport':
        result = handleGetReport_(session, data);
        break;
      case 'getSieAll':
        result = handleGetSieAll_(session);
        break;
      case 'saveSie':
        result = handleSaveSie_(session, data);
        break;
      case 'getUsers':
        result = handleGetUsers_(session, data);
        break;
      case 'saveUser':
        result = handleSaveUser_(session, data);
        break;
      default:
        result = { ok: false, message: 'Aksi tidak dikenali: ' + action };
    }

    return jsonResponse_(result);
  } catch (err) {
    Logger.log('ERROR doPost: ' + err.stack);
    return jsonResponse_({
      ok: false,
      message: err && err.message ? err.message : 'Terjadi kesalahan pada server.'
    });
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ============================================================================
 * HELPER DATABASE & UTILITAS
 * ============================================================================ */

function getSheetOrThrow_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Sheet "' + name + '" belum ditemukan. Jalankan fungsi setupDatabase() terlebih dahulu.');
  }
  return sheet;
}

function readAllRows_(sheetName) {
  var sheet = getSheetOrThrow_(sheetName);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) {
    return [];
  }
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
}

function buildSieMap_() {
  var rows = readAllRows_(SHEET_NAMES.SIE);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[COL_SIE.ID_SIE]) continue;
    map[r[COL_SIE.ID_SIE]] = {
      idSie: r[COL_SIE.ID_SIE],
      namaSie: r[COL_SIE.NAMA_SIE],
      deskripsi: r[COL_SIE.DESKRIPSI],
      warnaAksen: r[COL_SIE.WARNA_AKSEN] || '#0D9488',
      statusAktif: r[COL_SIE.STATUS_AKTIF],
      dibuatPada: r[COL_SIE.DIBUAT_PADA]
    };
  }
  return map;
}

function buildUserMap_() {
  var rows = readAllRows_(SHEET_NAMES.USERS);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[COL_USER.ID_USER]) continue;
    map[r[COL_USER.ID_USER]] = {
      idUser: r[COL_USER.ID_USER],
      namaLengkap: r[COL_USER.NAMA_LENGKAP],
      username: r[COL_USER.USERNAME],
      role: r[COL_USER.ROLE],
      idSie: r[COL_USER.ID_SIE],
      statusAktif: r[COL_USER.STATUS_AKTIF],
      dibuatPada: r[COL_USER.DIBUAT_PADA]
    };
  }
  return map;
}

function sanitizeCell_(value) {
  var str = String(value === undefined || value === null ? '' : value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function isValidHttpUrl_(url) {
  if (!url) return true;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url);
}

function isValidDateYmd_(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  var parts = str.split('-');
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);
  var d = parseInt(parts[2], 10);
  var dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function getTodayWibYmd_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
}

function computeDeadlineMeta_(deadlineYmd, statusKonfirmasi) {
  if (statusKonfirmasi === STATUS_TUGAS.SELESAI) {
    return { deadlineStatus: 'Tuntas', daysLeft: null };
  }
  if (!deadlineYmd || !isValidDateYmd_(deadlineYmd)) {
    return { deadlineStatus: 'Aman', daysLeft: null };
  }
  var todayStr = getTodayWibYmd_();
  var tParts = todayStr.split('-');
  var dParts = deadlineYmd.split('-');
  var todayUtc = Date.UTC(parseInt(tParts[0], 10), parseInt(tParts[1], 10) - 1, parseInt(tParts[2], 10));
  var deadUtc = Date.UTC(parseInt(dParts[0], 10), parseInt(dParts[1], 10) - 1, parseInt(dParts[2], 10));
  var diffDays = Math.round((deadUtc - todayUtc) / 86400000);

  if (diffDays < 0) {
    return { deadlineStatus: 'Terlambat', daysLeft: diffDays };
  }
  if (diffDays <= 3) {
    return { deadlineStatus: 'Mepet', daysLeft: diffDays };
  }
  return { deadlineStatus: 'Aman', daysLeft: diffDays };
}

/**
 * Generator kode unik otomatis PREFIX-YYYYMM-XXX berbasis MAX + 1 (anti-tabrakan).
 * Wajib dipanggil di dalam LockService saat melakukan operasi tulis.
 */
function generateNextId_(sheetName, idColIndex, prefix) {
  var ym = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMM');
  var base = prefix + '-' + ym + '-';
  var rows = readAllRows_(sheetName);
  var maxSeq = 0;

  for (var i = 0; i < rows.length; i++) {
    var val = String(rows[i][idColIndex] || '').trim();
    if (val.indexOf(base) === 0) {
      var numPart = parseInt(val.substring(base.length), 10);
      if (!isNaN(numPart) && numPart > maxSeq) {
        maxSeq = numPart;
      }
    }
  }

  var nextSeq = maxSeq + 1;
  var padded = nextSeq < 10 ? '00' + nextSeq : (nextSeq < 100 ? '0' + nextSeq : String(nextSeq));
  return base + padded;
}

function appendLog_(idTugas, idSie, session, aksi, detail) {
  var logSheet = getSheetOrThrow_(SHEET_NAMES.LOGS);
  var idLog = generateNextId_(SHEET_NAMES.LOGS, COL_LOG.ID_LOG, 'LOG');
  var row = [
    idLog,
    sanitizeCell_(idTugas),
    sanitizeCell_(idSie),
    session.idUser,
    sanitizeCell_(session.namaLengkap),
    session.role,
    aksi,
    sanitizeCell_(detail),
    formatNowWib_()
  ];
  logSheet.appendRow(row);
}

function enrichTaskRow_(r, sieMap, userMap) {
  var sie = sieMap[r[COL_TUGAS.ID_SIE]] || { namaSie: '-', warnaAksen: '#64748B' };
  var pic = userMap[r[COL_TUGAS.ID_PIC]] || { namaLengkap: 'Belum diatur', username: '-' };
  var koorUser = userMap[r[COL_TUGAS.DIKONFIRMASI_KOOR_OLEH]];
  var pengintiUser = userMap[r[COL_TUGAS.DIKONFIRMASI_PENGINTI_OLEH]];
  var creator = userMap[r[COL_TUGAS.DIBUAT_OLEH]];
  var meta = computeDeadlineMeta_(r[COL_TUGAS.DEADLINE], r[COL_TUGAS.STATUS_KONFIRMASI]);

  return {
    idTugas: r[COL_TUGAS.ID_TUGAS],
    idSie: r[COL_TUGAS.ID_SIE],
    namaSie: sie.namaSie,
    warnaSie: sie.warnaAksen,
    judulTugas: r[COL_TUGAS.JUDUL_TUGAS],
    deskripsi: r[COL_TUGAS.DESKRIPSI],
    idPic: r[COL_TUGAS.ID_PIC],
    namaPic: pic.namaLengkap,
    prioritas: r[COL_TUGAS.PRIORITAS] || 'Sedang',
    deadline: r[COL_TUGAS.DEADLINE],
    deadlineStatus: meta.deadlineStatus,
    daysLeft: meta.daysLeft,
    checklistSelesai: r[COL_TUGAS.CHECKLIST_SELESAI] === 'YA',
    statusKonfirmasi: r[COL_TUGAS.STATUS_KONFIRMASI] || STATUS_TUGAS.BELUM,
    catatanAnggota: r[COL_TUGAS.CATATAN_ANGGOTA],
    linkBukti: r[COL_TUGAS.LINK_BUKTI],
    catatanKoor: r[COL_TUGAS.CATATAN_KOOR],
    dikonfirmasiKoorOleh: r[COL_TUGAS.DIKONFIRMASI_KOOR_OLEH],
    namaKoorKonfirm: koorUser ? koorUser.namaLengkap : '',
    dikonfirmasiKoorPada: r[COL_TUGAS.DIKONFIRMASI_KOOR_PADA],
    catatanPenginti: r[COL_TUGAS.CATATAN_PENGINTI],
    dikonfirmasiPengintiOleh: r[COL_TUGAS.DIKONFIRMASI_PENGINTI_OLEH],
    namaPengintiKonfirm: pengintiUser ? pengintiUser.namaLengkap : '',
    dikonfirmasiPengintiPada: r[COL_TUGAS.DIKONFIRMASI_PENGINTI_PADA],
    dibuatOleh: r[COL_TUGAS.DIBUAT_OLEH],
    namaPembuat: creator ? creator.namaLengkap : '',
    dibuatPada: r[COL_TUGAS.DIBUAT_PADA],
    diperbaruiPada: r[COL_TUGAS.DIPERBARUI_PADA],
    statusRecord: r[COL_TUGAS.STATUS_RECORD]
  };
}

function findTaskRowIndex_(sheet, idTugas) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === idTugas) {
      return i + 2; // 1-based sheet row
    }
  }
  return -1;
}

/* ============================================================================
 * AUTENTIKASI & SESI
 * ============================================================================ */

function handleLogin_(data) {
  var username = String(data.username || '').trim().toLowerCase();
  var password = String(data.password || '').trim();

  if (!username || !password) {
    return { ok: false, message: 'Username dan password/PIN wajib diisi.' };
  }

  var userRows = readAllRows_(SHEET_NAMES.USERS);
  var found = null;
  for (var i = 0; i < userRows.length; i++) {
    var r = userRows[i];
    if (String(r[COL_USER.USERNAME]).trim().toLowerCase() === username) {
      found = r;
      break;
    }
  }

  if (!found) {
    return { ok: false, message: 'Username atau password/PIN salah.' };
  }

  if (found[COL_USER.STATUS_AKTIF] !== 'Aktif') {
    return { ok: false, message: 'Akun Anda sedang dinonaktifkan. Hubungi Pengurus Inti.' };
  }

  var inputHash = hashPassword_(password);
  if (inputHash !== found[COL_USER.PASSWORD_HASH]) {
    return { ok: false, message: 'Username atau password/PIN salah.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sessionSheet = getSheetOrThrow_(SHEET_NAMES.SESSIONS);
    cleanupExpiredSessions_(sessionSheet);

    var token = Utilities.getUuid() + '-' + Utilities.getUuid().substring(0, 8);
    var now = new Date();
    var exp = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 jam
    var nowStr = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
    var expStr = Utilities.formatDate(exp, 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');

    sessionSheet.appendRow([
      token,
      found[COL_USER.ID_USER],
      found[COL_USER.ROLE],
      found[COL_USER.ID_SIE],
      expStr,
      nowStr
    ]);
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    var sie = sieMap[found[COL_USER.ID_SIE]] || { namaSie: 'Umum', warnaAksen: '#0D9488' };

    return {
      ok: true,
      data: {
        token: token,
        expiresAt: expStr,
        user: {
          idUser: found[COL_USER.ID_USER],
          namaLengkap: found[COL_USER.NAMA_LENGKAP],
          username: found[COL_USER.USERNAME],
          role: found[COL_USER.ROLE],
          idSie: found[COL_USER.ID_SIE],
          namaSie: sie.namaSie,
          warnaSie: sie.warnaAksen
        }
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function handleLogout_(token) {
  if (!token) {
    return { ok: true, message: 'Logout berhasil.' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.SESSIONS);
    var rows = readAllRows_(SHEET_NAMES.SESSIONS);
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i][COL_SESI.TOKEN] === token) {
        sheet.deleteRow(i + 2);
      }
    }
    SpreadsheetApp.flush();
    return { ok: true, message: 'Logout berhasil.' };
  } finally {
    lock.releaseLock();
  }
}

function cleanupExpiredSessions_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  var rows = sheet.getRange(2, 1, lastRow - 1, SCHEMA_HEADERS.SesiLogin.length).getDisplayValues();
  var nowStr = formatNowWib_();
  for (var i = rows.length - 1; i >= 0; i--) {
    var expStr = String(rows[i][COL_SESI.KADALUARSA_PADA] || '');
    if (!expStr || expStr < nowStr) {
      sheet.deleteRow(i + 2);
    }
  }
}

function verifySession_(token) {
  if (!token) return null;
  var rows = readAllRows_(SHEET_NAMES.SESSIONS);
  var nowStr = formatNowWib_();
  var matched = null;

  for (var i = rows.length - 1; i >= 0; i--) {
    if (rows[i][COL_SESI.TOKEN] === token) {
      var expStr = String(rows[i][COL_SESI.KADALUARSA_PADA] || '');
      if (expStr >= nowStr) {
        matched = rows[i];
      }
      break;
    }
  }

  if (!matched) return null;

  // Cek ulang akun terbaru di AkunPanitia agar perubahan role/nonaktif langsung berlaku
  var userMap = buildUserMap_();
  var user = userMap[matched[COL_SESI.ID_USER]];
  if (!user || user.statusAktif !== 'Aktif') {
    return null;
  }

  var sieMap = buildSieMap_();
  var sie = sieMap[user.idSie] || { namaSie: 'Umum', warnaAksen: '#0D9488' };

  return {
    token: token,
    idUser: user.idUser,
    namaLengkap: user.namaLengkap,
    username: user.username,
    role: user.role,
    idSie: user.idSie,
    namaSie: sie.namaSie,
    warnaSie: sie.warnaAksen
  };
}

function handleGetMe_(session) {
  var sieMap = buildSieMap_();
  var userMap = buildUserMap_();

  var sieList = [];
  var sieKeys = Object.keys(sieMap);
  for (var i = 0; i < sieKeys.length; i++) {
    var s = sieMap[sieKeys[i]];
    if (s.statusAktif === 'Aktif') {
      sieList.push(s);
    }
  }

  var members = [];
  var userKeys = Object.keys(userMap);
  for (var j = 0; j < userKeys.length; j++) {
    var u = userMap[userKeys[j]];
    if (u.statusAktif !== 'Aktif') continue;
    if (session.role === 'Penginti' || u.idSie === session.idSie) {
      members.push({
        idUser: u.idUser,
        namaLengkap: u.namaLengkap,
        username: u.username,
        role: u.role,
        idSie: u.idSie,
        namaSie: sieMap[u.idSie] ? sieMap[u.idSie].namaSie : '-'
      });
    }
  }

  return {
    ok: true,
    data: {
      user: {
        idUser: session.idUser,
        namaLengkap: session.namaLengkap,
        username: session.username,
        role: session.role,
        idSie: session.idSie,
        namaSie: session.namaSie,
        warnaSie: session.warnaSie
      },
      sieList: sieList,
      members: members
    }
  };
}

/* ============================================================================
 * DASHBOARD & STATISTIK
 * ============================================================================ */

function handleGetDashboard_(session) {
  var sieMap = buildSieMap_();
  var userMap = buildUserMap_();
  var taskRows = readAllRows_(SHEET_NAMES.TASKS);

  var activeTasks = [];
  for (var i = 0; i < taskRows.length; i++) {
    var r = taskRows[i];
    if (!r[COL_TUGAS.ID_TUGAS] || r[COL_TUGAS.STATUS_RECORD] === 'Dihapus') continue;
    if (session.role !== 'Penginti' && r[COL_TUGAS.ID_SIE] !== session.idSie) continue;
    activeTasks.push(enrichTaskRow_(r, sieMap, userMap));
  }

  var summary = calcTaskStats_(activeTasks);
  var mySummary = null;
  if (session.role === 'Anggota') {
    var myTasks = [];
    for (var m = 0; m < activeTasks.length; m++) {
      if (activeTasks[m].idPic === session.idUser) {
        myTasks.push(activeTasks[m]);
      }
    }
    mySummary = calcTaskStats_(myTasks);
  }

  // Kartu progres per Sie (untuk Penginti: semua sie operasional aktif; untuk Koor/Anggota: sie sendiri)
  var sieCards = [];
  var sieKeys = Object.keys(sieMap);
  for (var sIdx = 0; sIdx < sieKeys.length; sIdx++) {
    var sieObj = sieMap[sieKeys[sIdx]];
    if (sieObj.statusAktif !== 'Aktif') continue;
    if (session.role !== 'Penginti' && sieObj.idSie !== session.idSie) continue;

    var sieTasks = [];
    for (var tIdx = 0; tIdx < activeTasks.length; tIdx++) {
      if (activeTasks[tIdx].idSie === sieObj.idSie) {
        sieTasks.push(activeTasks[tIdx]);
      }
    }

    // Hitung jumlah anggota & koor di sie ini
    var memberCount = 0;
    var koorNames = [];
    var uKeys = Object.keys(userMap);
    for (var uk = 0; uk < uKeys.length; uk++) {
      var uo = userMap[uKeys[uk]];
      if (uo.statusAktif === 'Aktif' && uo.idSie === sieObj.idSie) {
        memberCount++;
        if (uo.role === 'Koor') koorNames.push(uo.namaLengkap);
      }
    }

    // Lewati "Pengurus Inti" di grid kartu sie operasional jika belum punya tugas sama sekali
    if (session.role === 'Penginti' && sieObj.namaSie.toLowerCase() === 'pengurus inti' && sieTasks.length === 0) {
      continue;
    }

    var stats = calcTaskStats_(sieTasks);
    sieCards.push({
      idSie: sieObj.idSie,
      namaSie: sieObj.namaSie,
      deskripsi: sieObj.deskripsi,
      warnaAksen: sieObj.warnaAksen,
      koorNama: koorNames.length > 0 ? koorNames.join(', ') : 'Belum ada Koor',
      jumlahAnggota: memberCount,
      stats: stats
    });
  }

  // Beban kerja per PIC (khusus Koor untuk membantu pembagian & pemindahan tugas)
  var picWorkload = [];
  if (session.role === 'Koor') {
    var allUsers = Object.keys(userMap);
    for (var p = 0; p < allUsers.length; p++) {
      var uItem = userMap[allUsers[p]];
      if (uItem.statusAktif !== 'Aktif' || uItem.idSie !== session.idSie) continue;
      var picTasks = [];
      for (var k = 0; k < activeTasks.length; k++) {
        if (activeTasks[k].idPic === uItem.idUser) {
          picTasks.push(activeTasks[k]);
        }
      }
      picWorkload.push({
        idUser: uItem.idUser,
        namaLengkap: uItem.namaLengkap,
        role: uItem.role,
        stats: calcTaskStats_(picTasks)
      });
    }
  }

  // Antrean Prioritas (tugas yang butuh tindakan segera oleh user saat ini)
  var priorityTasks = [];
  for (var q = 0; q < activeTasks.length; q++) {
    var tk = activeTasks[q];
    if (session.role === 'Penginti' && tk.statusKonfirmasi === STATUS_TUGAS.MENUNGGU_PENGINTI) {
      priorityTasks.push(tk);
    } else if (session.role === 'Koor' && tk.statusKonfirmasi === STATUS_TUGAS.MENUNGGU_KOOR) {
      priorityTasks.push(tk);
    } else if (session.role === 'Anggota' && tk.idPic === session.idUser && tk.statusKonfirmasi !== STATUS_TUGAS.SELESAI) {
      priorityTasks.push(tk);
    }
  }

  priorityTasks.sort(function (a, b) {
    var aRev = a.statusKonfirmasi === STATUS_TUGAS.REVISI ? 0 : 1;
    var bRev = b.statusKonfirmasi === STATUS_TUGAS.REVISI ? 0 : 1;
    if (aRev !== bRev) return aRev - bRev;
    return String(a.deadline || '9999-99-99').localeCompare(String(b.deadline || '9999-99-99'));
  });

  return {
    ok: true,
    data: {
      role: session.role,
      serverTimeWib: formatNowWib_(),
      summary: summary,
      mySummary: mySummary,
      sieCards: sieCards,
      picWorkload: picWorkload,
      priorityTasks: priorityTasks.slice(0, 12)
    }
  };
}

function calcTaskStats_(tasks) {
  var total = tasks.length;
  var belum = 0;
  var revisi = 0;
  var menungguKoor = 0;
  var menungguPenginti = 0;
  var selesai = 0;
  var terlambat = 0;
  var mepet = 0;

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.statusKonfirmasi === STATUS_TUGAS.SELESAI) selesai++;
    else if (t.statusKonfirmasi === STATUS_TUGAS.MENUNGGU_PENGINTI) menungguPenginti++;
    else if (t.statusKonfirmasi === STATUS_TUGAS.MENUNGGU_KOOR) menungguKoor++;
    else if (t.statusKonfirmasi === STATUS_TUGAS.REVISI) revisi++;
    else belum++;

    if (t.deadlineStatus === 'Terlambat') terlambat++;
    else if (t.deadlineStatus === 'Mepet') mepet++;
  }

  return {
    total: total,
    belumDikerjakan: belum,
    perluRevisi: revisi,
    menungguKoor: menungguKoor,
    menungguPenginti: menungguPenginti,
    selesai: selesai,
    terlambat: terlambat,
    mendekatiDeadline: mepet,
    progressPercent: total > 0 ? Math.round((selesai / total) * 100) : 0
  };
}

/* ============================================================================
 * PREVIEW AUTO-ID
 * ============================================================================ */

function handleGetNextId_(session, data) {
  var entity = String(data.entity || '').trim().toLowerCase();
  var nextId = '';
  if (entity === 'tugas') {
    nextId = generateNextId_(SHEET_NAMES.TASKS, COL_TUGAS.ID_TUGAS, 'TSK');
  } else if (entity === 'user') {
    if (session.role !== 'Penginti') {
      return { ok: false, message: 'Akses ditolak.' };
    }
    nextId = generateNextId_(SHEET_NAMES.USERS, COL_USER.ID_USER, 'USR');
  } else if (entity === 'sie') {
    if (session.role !== 'Penginti') {
      return { ok: false, message: 'Akses ditolak.' };
    }
    nextId = generateNextId_(SHEET_NAMES.SIE, COL_SIE.ID_SIE, 'SIE');
  } else {
    return { ok: false, message: 'Entitas ID tidak valid.' };
  }
  return { ok: true, data: { nextId: nextId } };
}

/* ============================================================================
 * MANAJEMEN TUGAS (SEARCH, FILTER, PAGINATION MURNI DI BACKEND)
 * ============================================================================ */

function handleGetTasks_(session, data) {
  var search = String(data.search || '').trim().toLowerCase();
  var filterSie = String(data.sieId || '').trim();
  var filterStatus = String(data.status || '').trim();
  var filterPic = String(data.picId || '').trim();
  var filterDeadline = String(data.deadlineFilter || '').trim();
  var onlyMine = Boolean(data.onlyMine);
  var limit = parseInt(data.limit, 10);
  var offset = parseInt(data.offset, 10);

  if (isNaN(limit) || limit < 1) limit = 15;
  if (limit > 100) limit = 100;
  if (isNaN(offset) || offset < 0) offset = 0;

  // Batasi ruang lingkup Sie secara mutlak di server untuk Koor & Anggota
  if (session.role !== 'Penginti') {
    filterSie = session.idSie;
  }

  var sieMap = buildSieMap_();
  var userMap = buildUserMap_();
  var rows = readAllRows_(SHEET_NAMES.TASKS);
  var filtered = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[COL_TUGAS.ID_TUGAS] || r[COL_TUGAS.STATUS_RECORD] === 'Dihapus') continue;
    if (filterSie && r[COL_TUGAS.ID_SIE] !== filterSie) continue;
    if (filterStatus && r[COL_TUGAS.STATUS_KONFIRMASI] !== filterStatus) continue;
    if (filterPic && r[COL_TUGAS.ID_PIC] !== filterPic) continue;
    if (onlyMine && r[COL_TUGAS.ID_PIC] !== session.idUser) continue;

    var item = enrichTaskRow_(r, sieMap, userMap);

    if (filterDeadline && item.deadlineStatus !== filterDeadline) continue;

    if (search) {
      var haystack = [
        item.idTugas,
        item.judulTugas,
        item.deskripsi,
        item.namaPic,
        item.namaSie,
        item.statusKonfirmasi
      ].join(' ').toLowerCase();
      if (haystack.indexOf(search) === -1) continue;
    }

    filtered.push(item);
  }

  // Urutkan berdasarkan urgensi tindakan lalu deadline terdekat
  var statusRank = {};
  statusRank[STATUS_TUGAS.REVISI] = 1;
  statusRank[STATUS_TUGAS.MENUNGGU_KOOR] = session.role === 'Koor' ? 0 : 2;
  statusRank[STATUS_TUGAS.MENUNGGU_PENGINTI] = session.role === 'Penginti' ? 0 : 3;
  statusRank[STATUS_TUGAS.BELUM] = 4;
  statusRank[STATUS_TUGAS.SELESAI] = 5;

  filtered.sort(function (a, b) {
    var ra = statusRank[a.statusKonfirmasi] !== undefined ? statusRank[a.statusKonfirmasi] : 9;
    var rb = statusRank[b.statusKonfirmasi] !== undefined ? statusRank[b.statusKonfirmasi] : 9;
    if (ra !== rb) return ra - rb;
    var da = a.deadline || '9999-99-99';
    var db = b.deadline || '9999-99-99';
    if (da !== db) return da.localeCompare(db);
    return b.idTugas.localeCompare(a.idTugas);
  });

  var total = filtered.length;
  var sliced = filtered.slice(offset, offset + limit);

  return {
    ok: true,
    data: {
      items: sliced,
      total: total,
      limit: limit,
      offset: offset,
      hasMore: offset + sliced.length < total
    }
  };
}

function handleGetTaskDetail_(session, data) {
  var idTugas = String(data.idTugas || '').trim();
  if (!idTugas) {
    return { ok: false, message: 'ID tugas tidak boleh kosong.' };
  }

  var sieMap = buildSieMap_();
  var userMap = buildUserMap_();
  var rows = readAllRows_(SHEET_NAMES.TASKS);
  var foundRow = null;

  for (var i = 0; i < rows.length; i++) {
    if (rows[i][COL_TUGAS.ID_TUGAS] === idTugas && rows[i][COL_TUGAS.STATUS_RECORD] !== 'Dihapus') {
      foundRow = rows[i];
      break;
    }
  }

  if (!foundRow) {
    return { ok: false, message: 'Tugas tidak ditemukan.' };
  }

  if (session.role !== 'Penginti' && foundRow[COL_TUGAS.ID_SIE] !== session.idSie) {
    return { ok: false, message: 'Anda tidak memiliki akses ke tugas sie lain.' };
  }

  var task = enrichTaskRow_(foundRow, sieMap, userMap);

  var logRows = readAllRows_(SHEET_NAMES.LOGS);
  var taskLogs = [];
  for (var j = logRows.length - 1; j >= 0; j--) {
    if (logRows[j][COL_LOG.ID_TUGAS] === idTugas) {
      taskLogs.push({
        idLog: logRows[j][COL_LOG.ID_LOG],
        namaAktor: logRows[j][COL_LOG.NAMA_AKTOR],
        roleAktor: logRows[j][COL_LOG.ROLE_AKTOR],
        aksi: logRows[j][COL_LOG.AKSI],
        detail: logRows[j][COL_LOG.DETAIL],
        waktu: logRows[j][COL_LOG.WAKTU]
      });
    }
  }

  return {
    ok: true,
    data: {
      task: task,
      logs: taskLogs
    }
  };
}

function handleCreateTask_(session, data) {
  if (session.role !== 'Koor') {
    return { ok: false, message: 'Hanya Koordinator Sie yang dapat menambah pekerjaan.' };
  }

  var judul = String(data.judulTugas || '').trim();
  var deskripsi = String(data.deskripsi || '').trim();
  var idPic = String(data.idPic || '').trim();
  var prioritas = String(data.prioritas || 'Sedang').trim();
  var deadline = String(data.deadline || '').trim();

  if (!judul || judul.length < 3) {
    return { ok: false, message: 'Judul pekerjaan minimal 3 karakter.' };
  }
  if (!idPic) {
    return { ok: false, message: 'PIC (penanggung jawab) wajib dipilih.' };
  }
  if (VALID_PRIORITAS.indexOf(prioritas) === -1) {
    prioritas = 'Sedang';
  }
  if (!deadline || !isValidDateYmd_(deadline)) {
    return { ok: false, message: 'Format tanggal deadline harus YYYY-MM-DD yang valid.' };
  }

  var userMap = buildUserMap_();
  var picUser = userMap[idPic];
  if (!picUser || picUser.statusAktif !== 'Aktif' || picUser.idSie !== session.idSie) {
    return { ok: false, message: 'PIC harus merupakan panitia aktif di sie yang Anda koordinir.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var idTugas = generateNextId_(SHEET_NAMES.TASKS, COL_TUGAS.ID_TUGAS, 'TSK');
    var nowStr = formatNowWib_();

    var newRow = [
      idTugas,
      session.idSie,
      sanitizeCell_(judul),
      sanitizeCell_(deskripsi),
      idPic,
      prioritas,
      deadline,
      'TIDAK',
      STATUS_TUGAS.BELUM,
      '', '', '', '', '', '', '', '',
      session.idUser,
      nowStr,
      nowStr,
      'Aktif'
    ];

    sheet.appendRow(newRow);
    appendLog_(
      idTugas,
      session.idSie,
      session,
      'BUAT_TUGAS',
      'Membuat tugas "' + judul + '" dengan PIC ' + picUser.namaLengkap + ' (Deadline: ' + deadline + ')'
    );
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    return {
      ok: true,
      message: 'Pekerjaan baru berhasil ditambahkan.',
      data: enrichTaskRow_(newRow, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateTask_(session, data) {
  if (session.role !== 'Koor') {
    return { ok: false, message: 'Hanya Koordinator Sie yang dapat mengubah pekerjaan.' };
  }

  var idTugas = String(data.idTugas || '').trim();
  var judul = String(data.judulTugas || '').trim();
  var deskripsi = String(data.deskripsi || '').trim();
  var idPic = String(data.idPic || '').trim();
  var prioritas = String(data.prioritas || 'Sedang').trim();
  var deadline = String(data.deadline || '').trim();

  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };
  if (!judul || judul.length < 3) return { ok: false, message: 'Judul pekerjaan minimal 3 karakter.' };
  if (!idPic) return { ok: false, message: 'PIC wajib dipilih.' };
  if (VALID_PRIORITAS.indexOf(prioritas) === -1) prioritas = 'Sedang';
  if (!deadline || !isValidDateYmd_(deadline)) {
    return { ok: false, message: 'Format tanggal deadline harus YYYY-MM-DD yang valid.' };
  }

  var userMap = buildUserMap_();
  var picUser = userMap[idPic];
  if (!picUser || picUser.statusAktif !== 'Aktif' || picUser.idSie !== session.idSie) {
    return { ok: false, message: 'PIC harus panitia aktif di sie yang Anda koordinir.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) {
      return { ok: false, message: 'Tugas tidak ditemukan.' };
    }

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') {
      return { ok: false, message: 'Tugas sudah dihapus.' };
    }
    if (current[COL_TUGAS.ID_SIE] !== session.idSie) {
      return { ok: false, message: 'Anda tidak berwenang mengubah tugas sie lain.' };
    }
    if (current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.SELESAI) {
      return { ok: false, message: 'Tugas yang sudah disetujui akhir (Selesai) oleh Penginti tidak dapat diubah lagi.' };
    }

    var oldPicId = current[COL_TUGAS.ID_PIC];
    var picChanged = oldPicId !== idPic;
    var nowStr = formatNowWib_();

    current[COL_TUGAS.JUDUL_TUGAS] = sanitizeCell_(judul);
    current[COL_TUGAS.DESKRIPSI] = sanitizeCell_(deskripsi);
    current[COL_TUGAS.ID_PIC] = idPic;
    current[COL_TUGAS.PRIORITAS] = prioritas;
    current[COL_TUGAS.DEADLINE] = deadline;
    current[COL_TUGAS.DIPERBARUI_PADA] = nowStr;

    // Jika PIC dipindahkan saat tugas sedang antre konfirmasi, kembalikan ke Belum Dikerjakan agar PIC baru mengerjakan & mengajukan ulang
    if (picChanged && (current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.MENUNGGU_KOOR || current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.MENUNGGU_PENGINTI)) {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.BELUM;
      current[COL_TUGAS.CHECKLIST_SELESAI] = 'TIDAK';
    }

    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);

    if (picChanged) {
      var oldPicName = userMap[oldPicId] ? userMap[oldPicId].namaLengkap : oldPicId;
      appendLog_(
        idTugas,
        session.idSie,
        session,
        'PINDAH_PIC',
        'Mengubah tugas & memindahkan PIC dari ' + oldPicName + ' ke ' + picUser.namaLengkap
      );
    } else {
      appendLog_(
        idTugas,
        session.idSie,
        session,
        'UBAH_TUGAS',
        'Memperbarui detail pekerjaan "' + judul + '"'
      );
    }

    SpreadsheetApp.flush();
    var sieMap = buildSieMap_();
    return {
      ok: true,
      message: 'Pekerjaan berhasil diperbarui.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handleReassignPic_(session, data) {
  if (session.role !== 'Koor') {
    return { ok: false, message: 'Hanya Koordinator Sie yang dapat mengganti PIC pekerjaan.' };
  }

  var idTugas = String(data.idTugas || '').trim();
  var idPicBaru = String(data.idPicBaru || '').trim();
  var catatan = String(data.catatan || '').trim();

  if (!idTugas || !idPicBaru) {
    return { ok: false, message: 'ID tugas dan PIC baru wajib dipilih.' };
  }

  var userMap = buildUserMap_();
  var newPic = userMap[idPicBaru];
  if (!newPic || newPic.statusAktif !== 'Aktif' || newPic.idSie !== session.idSie) {
    return { ok: false, message: 'PIC pengganti harus merupakan anggota aktif di sie Anda.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus.' };
    if (current[COL_TUGAS.ID_SIE] !== session.idSie) return { ok: false, message: 'Anda tidak berwenang memindahkan tugas sie lain.' };
    if (current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.SELESAI) {
      return { ok: false, message: 'Tugas yang sudah Selesai tidak dapat dipindahkan ke anggota lain.' };
    }
    if (current[COL_TUGAS.ID_PIC] === idPicBaru) {
      return { ok: false, message: 'PIC baru sama dengan PIC saat ini.' };
    }

    var oldPicName = userMap[current[COL_TUGAS.ID_PIC]] ? userMap[current[COL_TUGAS.ID_PIC]].namaLengkap : '-';
    current[COL_TUGAS.ID_PIC] = idPicBaru;
    current[COL_TUGAS.DIPERBARUI_PADA] = formatNowWib_();

    if (current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.MENUNGGU_KOOR || current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.MENUNGGU_PENGINTI) {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.BELUM;
      current[COL_TUGAS.CHECKLIST_SELESAI] = 'TIDAK';
    }

    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);
    appendLog_(
      idTugas,
      session.idSie,
      session,
      'PINDAH_PIC',
      'Memindahkan pekerjaan dari ' + oldPicName + ' ke ' + newPic.namaLengkap + (catatan ? ' (Catatan: ' + catatan + ')' : '')
    );
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    return {
      ok: true,
      message: 'PIC pekerjaan berhasil dipindahkan ke ' + newPic.namaLengkap + '.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteTask_(session, data) {
  if (session.role !== 'Koor') {
    return { ok: false, message: 'Hanya Koordinator Sie yang dapat mengurangi/menghapus pekerjaan.' };
  }

  var idTugas = String(data.idTugas || '').trim();
  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus sebelumnya.' };
    if (current[COL_TUGAS.ID_SIE] !== session.idSie) return { ok: false, message: 'Anda tidak berwenang menghapus tugas sie lain.' };
    if (current[COL_TUGAS.STATUS_KONFIRMASI] === STATUS_TUGAS.SELESAI) {
      return { ok: false, message: 'Tugas yang sudah disetujui akhir (Selesai) tidak boleh dihapus.' };
    }

    // Soft-delete non-destruktif agar ID & log tetap utuh
    current[COL_TUGAS.STATUS_RECORD] = 'Dihapus';
    current[COL_TUGAS.DIPERBARUI_PADA] = formatNowWib_();
    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);

    appendLog_(
      idTugas,
      session.idSie,
      session,
      'HAPUS_TUGAS',
      'Menghapus pekerjaan "' + current[COL_TUGAS.JUDUL_TUGAS] + '"'
    );
    SpreadsheetApp.flush();

    return { ok: true, message: 'Pekerjaan berhasil dihapus.', data: { idTugas: idTugas } };
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================================
 * ALUR ANGGOTA -> KOOR -> PENGINTI (CHECKLIST & KONFIRMASI 2 TINGKAT)
 * ============================================================================ */

function handleToggleChecklist_(session, data) {
  var idTugas = String(data.idTugas || '').trim();
  var checked = Boolean(data.checked);
  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus.' };
    if (current[COL_TUGAS.ID_PIC] !== session.idUser) {
      return { ok: false, message: 'Hanya PIC tugas terkait yang dapat menchecklist pekerjaan ini.' };
    }

    var st = current[COL_TUGAS.STATUS_KONFIRMASI];
    if (st !== STATUS_TUGAS.BELUM && st !== STATUS_TUGAS.REVISI) {
      return { ok: false, message: 'Checklist terkunci karena tugas sedang dalam proses konfirmasi atau sudah Selesai.' };
    }

    current[COL_TUGAS.CHECKLIST_SELESAI] = checked ? 'YA' : 'TIDAK';
    current[COL_TUGAS.DIPERBARUI_PADA] = formatNowWib_();
    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);

    appendLog_(
      idTugas,
      current[COL_TUGAS.ID_SIE],
      session,
      'CHECKLIST',
      (checked ? 'Menchecklist selesai' : 'Membatalkan checklist') + ' pada "' + current[COL_TUGAS.JUDUL_TUGAS] + '"'
    );
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    var userMap = buildUserMap_();
    return {
      ok: true,
      message: checked ? 'Pekerjaan ditandai sudah dicek.' : 'Checklist dibatalkan.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handleSubmitToKoor_(session, data) {
  var idTugas = String(data.idTugas || '').trim();
  var catatanAnggota = String(data.catatanAnggota || '').trim();
  var linkBukti = String(data.linkBukti || '').trim();

  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };
  if (linkBukti && !isValidHttpUrl_(linkBukti)) {
    return { ok: false, message: 'Link bukti harus berupa URL valid diawali http:// atau https://' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus.' };
    if (current[COL_TUGAS.ID_PIC] !== session.idUser) {
      return { ok: false, message: 'Hanya PIC tugas ini yang dapat mengajukan konfirmasi ke Koordinator.' };
    }

    var st = current[COL_TUGAS.STATUS_KONFIRMASI];
    if (st !== STATUS_TUGAS.BELUM && st !== STATUS_TUGAS.REVISI) {
      return { ok: false, message: 'Tugas ini tidak berada pada status yang bisa diajukan ke Koor.' };
    }

    current[COL_TUGAS.CHECKLIST_SELESAI] = 'YA';
    current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.MENUNGGU_KOOR;
    current[COL_TUGAS.CATATAN_ANGGOTA] = sanitizeCell_(catatanAnggota);
    current[COL_TUGAS.LINK_BUKTI] = linkBukti;
    current[COL_TUGAS.DIPERBARUI_PADA] = formatNowWib_();

    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);
    appendLog_(
      idTugas,
      current[COL_TUGAS.ID_SIE],
      session,
      'AJUKAN_KOOR',
      'Mengajukan konfirmasi pekerjaan "' + current[COL_TUGAS.JUDUL_TUGAS] + '" ke Koordinator Sie' + (catatanAnggota ? ' — ' + catatanAnggota : '')
    );
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    var userMap = buildUserMap_();
    return {
      ok: true,
      message: 'Konfirmasi pekerjaan berhasil dikirim ke Koordinator Sie.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handleKoorReview_(session, data) {
  if (session.role !== 'Koor') {
    return { ok: false, message: 'Hanya Koordinator Sie yang dapat melakukan konfirmasi tahap 1.' };
  }

  var idTugas = String(data.idTugas || '').trim();
  var decision = String(data.decision || '').trim().toLowerCase();
  var catatanKoor = String(data.catatanKoor || '').trim();

  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };
  if (decision !== 'approve' && decision !== 'revise') {
    return { ok: false, message: 'Keputusan harus approve atau revise.' };
  }
  if (decision === 'revise' && !catatanKoor) {
    return { ok: false, message: 'Alasan revisi wajib diisi agar anggota tahu bagian yang harus diperbaiki.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus.' };
    if (current[COL_TUGAS.ID_SIE] !== session.idSie) {
      return { ok: false, message: 'Anda hanya dapat mengonfirmasi pekerjaan di sie yang Anda koordinir.' };
    }
    if (current[COL_TUGAS.STATUS_KONFIRMASI] !== STATUS_TUGAS.MENUNGGU_KOOR) {
      return { ok: false, message: 'Pekerjaan ini belum diajukan oleh anggota atau sudah diproses.' };
    }

    var nowStr = formatNowWib_();
    current[COL_TUGAS.CATATAN_KOOR] = sanitizeCell_(catatanKoor);
    current[COL_TUGAS.DIKONFIRMASI_KOOR_OLEH] = session.idUser;
    current[COL_TUGAS.DIKONFIRMASI_KOOR_PADA] = nowStr;
    current[COL_TUGAS.DIPERBARUI_PADA] = nowStr;

    if (decision === 'approve') {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.MENUNGGU_PENGINTI;
      appendLog_(
        idTugas,
        current[COL_TUGAS.ID_SIE],
        session,
        'KONFIRMASI_KOOR',
        'Mengonfirmasi pekerjaan "' + current[COL_TUGAS.JUDUL_TUGAS] + '" dan meneruskan ke Penginti' + (catatanKoor ? ' — ' + catatanKoor : '')
      );
    } else {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.REVISI;
      current[COL_TUGAS.CHECKLIST_SELESAI] = 'TIDAK';
      appendLog_(
        idTugas,
        current[COL_TUGAS.ID_SIE],
        session,
        'REVISI_KOOR',
        'Meminta revisi pekerjaan "' + current[COL_TUGAS.JUDUL_TUGAS] + '": ' + catatanKoor
      );
    }

    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    var userMap = buildUserMap_();
    return {
      ok: true,
      message: decision === 'approve'
        ? 'Pekerjaan dikonfirmasi dan diteruskan ke Pengurus Inti.'
        : 'Pekerjaan dikembalikan ke anggota untuk revisi.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

function handlePengintiReview_(session, data) {
  if (session.role !== 'Penginti') {
    return { ok: false, message: 'Hanya Pengurus Inti yang dapat melakukan konfirmasi lanjutan.' };
  }

  var idTugas = String(data.idTugas || '').trim();
  var decision = String(data.decision || '').trim().toLowerCase();
  var catatanPenginti = String(data.catatanPenginti || '').trim();

  if (!idTugas) return { ok: false, message: 'ID tugas wajib diisi.' };
  if (decision !== 'approve' && decision !== 'revise') {
    return { ok: false, message: 'Keputusan harus approve atau revise.' };
  }
  if (decision === 'revise' && !catatanPenginti) {
    return { ok: false, message: 'Catatan/alasan revisi wajib diisi oleh Penginti.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.TASKS);
    var rowNum = findTaskRowIndex_(sheet, idTugas);
    if (rowNum === -1) return { ok: false, message: 'Tugas tidak ditemukan.' };

    var current = sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).getDisplayValues()[0];
    if (current[COL_TUGAS.STATUS_RECORD] === 'Dihapus') return { ok: false, message: 'Tugas sudah dihapus.' };
    if (current[COL_TUGAS.STATUS_KONFIRMASI] !== STATUS_TUGAS.MENUNGGU_PENGINTI) {
      return { ok: false, message: 'Hanya pekerjaan yang sudah dikonfirmasi Koordinator (Menunggu Penginti) yang dapat diproses.' };
    }

    var nowStr = formatNowWib_();
    current[COL_TUGAS.CATATAN_PENGINTI] = sanitizeCell_(catatanPenginti);
    current[COL_TUGAS.DIKONFIRMASI_PENGINTI_OLEH] = session.idUser;
    current[COL_TUGAS.DIKONFIRMASI_PENGINTI_PADA] = nowStr;
    current[COL_TUGAS.DIPERBARUI_PADA] = nowStr;

    if (decision === 'approve') {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.SELESAI;
      appendLog_(
        idTugas,
        current[COL_TUGAS.ID_SIE],
        session,
        'KONFIRMASI_PENGINTI',
        'Memberikan konfirmasi akhir (Selesai) untuk "' + current[COL_TUGAS.JUDUL_TUGAS] + '"' + (catatanPenginti ? ' — ' + catatanPenginti : '')
      );
    } else {
      current[COL_TUGAS.STATUS_KONFIRMASI] = STATUS_TUGAS.REVISI;
      current[COL_TUGAS.CHECKLIST_SELESAI] = 'TIDAK';
      appendLog_(
        idTugas,
        current[COL_TUGAS.ID_SIE],
        session,
        'REVISI_PENGINTI',
        'Penginti meminta revisi pada "' + current[COL_TUGAS.JUDUL_TUGAS] + '": ' + catatanPenginti
      );
    }

    sheet.getRange(rowNum, 1, 1, SCHEMA_HEADERS.DaftarTugas.length).setValues([current]);
    SpreadsheetApp.flush();

    var sieMap = buildSieMap_();
    var userMap = buildUserMap_();
    return {
      ok: true,
      message: decision === 'approve'
        ? 'Konfirmasi akhir berhasil. Pekerjaan kini berstatus Selesai.'
        : 'Pekerjaan dikembalikan untuk revisi dengan catatan Penginti.',
      data: enrichTaskRow_(current, sieMap, userMap)
    };
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================================
 * LOG AKTIVITAS & LAPORAN
 * ============================================================================ */

function handleGetLogs_(session, data) {
  var search = String(data.search || '').trim().toLowerCase();
  var filterSie = String(data.sieId || '').trim();
  var filterAksi = String(data.aksi || '').trim();
  var limit = parseInt(data.limit, 10);
  var offset = parseInt(data.offset, 10);

  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 100) limit = 100;
  if (isNaN(offset) || offset < 0) offset = 0;

  if (session.role !== 'Penginti') {
    filterSie = session.idSie;
  }

  var sieMap = buildSieMap_();
  var rows = readAllRows_(SHEET_NAMES.LOGS);
  var filtered = [];

  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (!r[COL_LOG.ID_LOG]) continue;
    if (filterSie && r[COL_LOG.ID_SIE] !== filterSie) continue;
    if (filterAksi && r[COL_LOG.AKSI] !== filterAksi) continue;

    var sieObj = sieMap[r[COL_LOG.ID_SIE]] || { namaSie: '-', warnaAksen: '#64748B' };
    var item = {
      idLog: r[COL_LOG.ID_LOG],
      idTugas: r[COL_LOG.ID_TUGAS],
      idSie: r[COL_LOG.ID_SIE],
      namaSie: sieObj.namaSie,
      warnaSie: sieObj.warnaAksen,
      idAktor: r[COL_LOG.ID_AKTOR],
      namaAktor: r[COL_LOG.NAMA_AKTOR],
      roleAktor: r[COL_LOG.ROLE_AKTOR],
      aksi: r[COL_LOG.AKSI],
      detail: r[COL_LOG.DETAIL],
      waktu: r[COL_LOG.WAKTU]
    };

    if (search) {
      var hay = [item.idTugas, item.namaAktor, item.namaSie, item.aksi, item.detail].join(' ').toLowerCase();
      if (hay.indexOf(search) === -1) continue;
    }

    filtered.push(item);
  }

  var total = filtered.length;
  var sliced = filtered.slice(offset, offset + limit);
  return {
    ok: true,
    data: {
      items: sliced,
      total: total,
      limit: limit,
      offset: offset,
      hasMore: offset + sliced.length < total
    }
  };
}

function handleGetReport_(session, data) {
  if (session.role !== 'Penginti' && session.role !== 'Koor') {
    return { ok: false, message: 'Fitur laporan hanya tersedia untuk Penginti dan Koordinator Sie.' };
  }

  var filterSie = session.role === 'Penginti' ? String(data.sieId || '').trim() : session.idSie;
  var filterStatus = String(data.status || '').trim();
  var sieMap = buildSieMap_();
  var userMap = buildUserMap_();
  var rows = readAllRows_(SHEET_NAMES.TASKS);

  var tasks = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[COL_TUGAS.ID_TUGAS] || r[COL_TUGAS.STATUS_RECORD] === 'Dihapus') continue;
    if (filterSie && r[COL_TUGAS.ID_SIE] !== filterSie) continue;
    if (filterStatus && r[COL_TUGAS.STATUS_KONFIRMASI] !== filterStatus) continue;
    tasks.push(enrichTaskRow_(r, sieMap, userMap));
  }

  // Rekap per sie
  var sieSummaries = [];
  var sieKeys = Object.keys(sieMap);
  for (var s = 0; s < sieKeys.length; s++) {
    var sObj = sieMap[sieKeys[s]];
    if (sObj.statusAktif !== 'Aktif') continue;
    if (filterSie && sObj.idSie !== filterSie) continue;
    var scoped = [];
    for (var t = 0; t < tasks.length; t++) {
      if (tasks[t].idSie === sObj.idSie) scoped.push(tasks[t]);
    }
    if (session.role === 'Penginti' && !filterSie && sObj.namaSie.toLowerCase() === 'pengurus inti' && scoped.length === 0) {
      continue;
    }
    sieSummaries.push({
      idSie: sObj.idSie,
      namaSie: sObj.namaSie,
      warnaAksen: sObj.warnaAksen,
      stats: calcTaskStats_(scoped)
    });
  }

  return {
    ok: true,
    data: {
      generatedAtWib: formatNowWib_(),
      overall: calcTaskStats_(tasks),
      sieSummaries: sieSummaries,
      tasks: tasks
    }
  };
}

/* ============================================================================
 * KELOLA MASTER SIE & AKUN PANITIA (KHUSUS PENGINTI)
 * ============================================================================ */

function handleGetSieAll_(session) {
  if (session.role !== 'Penginti') {
    return { ok: false, message: 'Hanya Pengurus Inti yang dapat mengelola Master Sie.' };
  }

  var sieRows = readAllRows_(SHEET_NAMES.SIE);
  var userRows = readAllRows_(SHEET_NAMES.USERS);
  var taskRows = readAllRows_(SHEET_NAMES.TASKS);

  var items = [];
  for (var i = 0; i < sieRows.length; i++) {
    var r = sieRows[i];
    if (!r[COL_SIE.ID_SIE]) continue;
    var idSie = r[COL_SIE.ID_SIE];

    var jumlahPanitia = 0;
    for (var u = 0; u < userRows.length; u++) {
      if (userRows[u][COL_USER.ID_SIE] === idSie && userRows[u][COL_USER.STATUS_AKTIF] === 'Aktif') {
        jumlahPanitia++;
      }
    }

    var jumlahTugas = 0;
    for (var t = 0; t < taskRows.length; t++) {
      if (taskRows[t][COL_TUGAS.ID_SIE] === idSie && taskRows[t][COL_TUGAS.STATUS_RECORD] !== 'Dihapus') {
        jumlahTugas++;
      }
    }

    items.push({
      idSie: idSie,
      namaSie: r[COL_SIE.NAMA_SIE],
      deskripsi: r[COL_SIE.DESKRIPSI],
      warnaAksen: r[COL_SIE.WARNA_AKSEN] || '#0D9488',
      statusAktif: r[COL_SIE.STATUS_AKTIF],
      dibuatPada: r[COL_SIE.DIBUAT_PADA],
      jumlahPanitia: jumlahPanitia,
      jumlahTugas: jumlahTugas
    });
  }

  return { ok: true, data: { items: items } };
}

function handleSaveSie_(session, data) {
  if (session.role !== 'Penginti') {
    return { ok: false, message: 'Hanya Pengurus Inti yang dapat menambah atau mengubah Sie.' };
  }

  var idSie = String(data.idSie || '').trim();
  var namaSie = String(data.namaSie || '').trim();
  var deskripsi = String(data.deskripsi || '').trim();
  var warnaAksen = String(data.warnaAksen || '#0D9488').trim();
  var statusAktif = String(data.statusAktif || 'Aktif').trim() === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

  if (!namaSie || namaSie.length < 2) {
    return { ok: false, message: 'Nama Sie minimal 2 karakter.' };
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(warnaAksen)) {
    warnaAksen = '#0D9488';
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.SIE);
    var rows = readAllRows_(SHEET_NAMES.SIE);

    // Cek duplikasi nama sie
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][COL_SIE.NAMA_SIE].toLowerCase() === namaSie.toLowerCase() && rows[i][COL_SIE.ID_SIE] !== idSie) {
        return { ok: false, message: 'Nama Sie "' + namaSie + '" sudah terdaftar.' };
      }
    }

    if (!idSie) {
      var newId = generateNextId_(SHEET_NAMES.SIE, COL_SIE.ID_SIE, 'SIE');
      var nowStr = formatNowWib_();
      var newRow = [newId, sanitizeCell_(namaSie), sanitizeCell_(deskripsi), warnaAksen, statusAktif, nowStr];
      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      return {
        ok: true,
        message: 'Sie baru berhasil ditambahkan.',
        data: { idSie: newId, namaSie: namaSie, deskripsi: deskripsi, warnaAksen: warnaAksen, statusAktif: statusAktif, dibuatPada: nowStr }
      };
    }

    var targetRow = -1;
    for (var j = 0; j < rows.length; j++) {
      if (rows[j][COL_SIE.ID_SIE] === idSie) {
        targetRow = j + 2;
        break;
      }
    }
    if (targetRow === -1) return { ok: false, message: 'Sie tidak ditemukan.' };

    var existing = sheet.getRange(targetRow, 1, 1, SCHEMA_HEADERS.MasterSie.length).getDisplayValues()[0];
    existing[COL_SIE.NAMA_SIE] = sanitizeCell_(namaSie);
    existing[COL_SIE.DESKRIPSI] = sanitizeCell_(deskripsi);
    existing[COL_SIE.WARNA_AKSEN] = warnaAksen;
    existing[COL_SIE.STATUS_AKTIF] = statusAktif;
    sheet.getRange(targetRow, 1, 1, SCHEMA_HEADERS.MasterSie.length).setValues([existing]);
    SpreadsheetApp.flush();

    return {
      ok: true,
      message: 'Data Sie berhasil diperbarui.',
      data: { idSie: idSie, namaSie: namaSie, deskripsi: deskripsi, warnaAksen: warnaAksen, statusAktif: statusAktif, dibuatPada: existing[COL_SIE.DIBUAT_PADA] }
    };
  } finally {
    lock.releaseLock();
  }
}

function handleGetUsers_(session, data) {
  if (session.role !== 'Penginti') {
    return { ok: false, message: 'Hanya Pengurus Inti yang dapat mengakses daftar akun panitia.' };
  }

  var search = String(data.search || '').trim().toLowerCase();
  var filterRole = String(data.role || '').trim();
  var filterSie = String(data.sieId || '').trim();
  var limit = parseInt(data.limit, 10);
  var offset = parseInt(data.offset, 10);

  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 100) limit = 100;
  if (isNaN(offset) || offset < 0) offset = 0;

  var sieMap = buildSieMap_();
  var rows = readAllRows_(SHEET_NAMES.USERS);
  var filtered = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[COL_USER.ID_USER]) continue;
    if (filterRole && r[COL_USER.ROLE] !== filterRole) continue;
    if (filterSie && r[COL_USER.ID_SIE] !== filterSie) continue;

    var sieObj = sieMap[r[COL_USER.ID_SIE]] || { namaSie: '-', warnaAksen: '#64748B' };
    var item = {
      idUser: r[COL_USER.ID_USER],
      namaLengkap: r[COL_USER.NAMA_LENGKAP],
      username: r[COL_USER.USERNAME],
      role: r[COL_USER.ROLE],
      idSie: r[COL_USER.ID_SIE],
      namaSie: sieObj.namaSie,
      warnaSie: sieObj.warnaAksen,
      statusAktif: r[COL_USER.STATUS_AKTIF],
      dibuatPada: r[COL_USER.DIBUAT_PADA]
    };

    if (search) {
      var hay = [item.idUser, item.namaLengkap, item.username, item.role, item.namaSie].join(' ').toLowerCase();
      if (hay.indexOf(search) === -1) continue;
    }

    filtered.push(item);
  }

  var total = filtered.length;
  var sliced = filtered.slice(offset, offset + limit);
  return {
    ok: true,
    data: {
      items: sliced,
      total: total,
      limit: limit,
      offset: offset,
      hasMore: offset + sliced.length < total
    }
  };
}

function handleSaveUser_(session, data) {
  if (session.role !== 'Penginti') {
    return { ok: false, message: 'Hanya Pengurus Inti yang dapat mengelola akun panitia.' };
  }

  var idUser = String(data.idUser || '').trim();
  var namaLengkap = String(data.namaLengkap || '').trim();
  var username = String(data.username || '').trim().toLowerCase();
  var password = String(data.password || '').trim();
  var role = String(data.role || '').trim();
  var idSie = String(data.idSie || '').trim();
  var statusAktif = String(data.statusAktif || 'Aktif').trim() === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

  if (!namaLengkap || namaLengkap.length < 2) {
    return { ok: false, message: 'Nama lengkap minimal 2 karakter.' };
  }
  if (!username || !/^[a-z0-9._@-]{3,60}$/.test(username)) {
    return { ok: false, message: 'Username/Email 3–60 karakter (huruf kecil, angka, titik, @, _, atau -).' };
  }
  if (VALID_ROLES.indexOf(role) === -1) {
    return { ok: false, message: 'Role harus Penginti, Koor, atau Anggota.' };
  }
  if (!idSie) {
    return { ok: false, message: 'Sie panitia wajib dipilih.' };
  }

  var sieMap = buildSieMap_();
  if (!sieMap[idSie]) {
    return { ok: false, message: 'Sie yang dipilih tidak ditemukan.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheetOrThrow_(SHEET_NAMES.USERS);
    var rows = readAllRows_(SHEET_NAMES.USERS);

    // Cek duplikasi username
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][COL_USER.USERNAME].toLowerCase() === username && rows[i][COL_USER.ID_USER] !== idUser) {
        return { ok: false, message: 'Username "' + username + '" sudah dipakai panitia lain.' };
      }
    }

    if (!idUser) {
      if (!password || password.length < 4) {
        return { ok: false, message: 'Password/PIN akun baru minimal 4 karakter.' };
      }
      var newId = generateNextId_(SHEET_NAMES.USERS, COL_USER.ID_USER, 'USR');
      var nowStr = formatNowWib_();
      var newRow = [
        newId,
        sanitizeCell_(namaLengkap),
        username,
        hashPassword_(password),
        role,
        idSie,
        statusAktif,
        nowStr
      ];
      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      return {
        ok: true,
        message: 'Akun panitia berhasil ditambahkan.',
        data: {
          idUser: newId,
          namaLengkap: namaLengkap,
          username: username,
          role: role,
          idSie: idSie,
          namaSie: sieMap[idSie].namaSie,
          statusAktif: statusAktif,
          dibuatPada: nowStr
        }
      };
    }

    // Mode Edit Akun
    var targetRow = -1;
    var activePengintiCount = 0;
    for (var j = 0; j < rows.length; j++) {
      if (rows[j][COL_USER.ROLE] === 'Penginti' && rows[j][COL_USER.STATUS_AKTIF] === 'Aktif') {
        activePengintiCount++;
      }
      if (rows[j][COL_USER.ID_USER] === idUser) {
        targetRow = j + 2;
      }
    }

    if (targetRow === -1) return { ok: false, message: 'Akun panitia tidak ditemukan.' };

    var existing = sheet.getRange(targetRow, 1, 1, SCHEMA_HEADERS.AkunPanitia.length).getDisplayValues()[0];
    var wasActivePenginti = existing[COL_USER.ROLE] === 'Penginti' && existing[COL_USER.STATUS_AKTIF] === 'Aktif';
    var willBeActivePenginti = role === 'Penginti' && statusAktif === 'Aktif';

    // Proteksi agar sistem tidak kehilangan seluruh akun Penginti aktif
    if (wasActivePenginti && !willBeActivePenginti && activePengintiCount <= 1) {
      return { ok: false, message: 'Tidak dapat menonaktifkan atau mengubah role Penginti aktif terakhir.' };
    }

    if (password && password.length < 4) {
      return { ok: false, message: 'Password/PIN baru minimal 4 karakter.' };
    }

    existing[COL_USER.NAMA_LENGKAP] = sanitizeCell_(namaLengkap);
    existing[COL_USER.USERNAME] = username;
    if (password) {
      existing[COL_USER.PASSWORD_HASH] = hashPassword_(password);
    }
    existing[COL_USER.ROLE] = role;
    existing[COL_USER.ID_SIE] = idSie;
    existing[COL_USER.STATUS_AKTIF] = statusAktif;

    sheet.getRange(targetRow, 1, 1, SCHEMA_HEADERS.AkunPanitia.length).setValues([existing]);
    SpreadsheetApp.flush();

    return {
      ok: true,
      message: 'Data akun panitia berhasil diperbarui.',
      data: {
        idUser: idUser,
        namaLengkap: namaLengkap,
        username: username,
        role: role,
        idSie: idSie,
        namaSie: sieMap[idSie].namaSie,
        statusAktif: statusAktif,
        dibuatPada: existing[COL_USER.DIBUAT_PADA]
      }
    };
  } finally {
    lock.releaseLock();
  }
}
