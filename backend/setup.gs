/**
 * ============================================================================
 * VINATION 5 — Committee Hub Backend Setup (Safe Migration)
 * File: backend/setup.gs
 * ============================================================================
 * Jalankan fungsi `setupDatabase()` sekali di editor Google Apps Script.
 * Skrip ini bersifat IDEMPOTEN & NON-DESTRUKTIF (Safe Migration):
 * - Tidak menggunakan karakter underscore (_) pada nama tab sheet.
 * - Tidak pernah menghapus tab atau data pengguna yang sudah ada.
 * - Jika ada penambahan kolom baru, header ditambahkan di paling kanan.
 * - Data sampel awal HANYA diisi jika tab benar-benar baru / kosong.
 * ============================================================================
 */

var SHEET_NAMES = {
  SIE: 'MasterSie',
  USERS: 'AkunPanitia',
  TASKS: 'DaftarTugas',
  LOGS: 'LogAktivitas',
  SESSIONS: 'SesiLogin'
};

var SCHEMA_HEADERS = {
  MasterSie: [
    'IdSie',
    'NamaSie',
    'Deskripsi',
    'WarnaAksen',
    'StatusAktif',
    'DibuatPada'
  ],
  AkunPanitia: [
    'IdUser',
    'NamaLengkap',
    'Username',
    'PasswordHash',
    'Role',
    'IdSie',
    'StatusAktif',
    'DibuatPada'
  ],
  DaftarTugas: [
    'IdTugas',
    'IdSie',
    'JudulTugas',
    'Deskripsi',
    'IdPic',
    'Prioritas',
    'Deadline',
    'ChecklistSelesai',
    'StatusKonfirmasi',
    'CatatanAnggota',
    'LinkBukti',
    'CatatanKoor',
    'DikonfirmasiKoorOleh',
    'DikonfirmasiKoorPada',
    'CatatanPenginti',
    'DikonfirmasiPengintiOleh',
    'DikonfirmasiPengintiPada',
    'DibuatOleh',
    'DibuatPada',
    'DiperbaruiPada',
    'StatusRecord'
  ],
  LogAktivitas: [
    'IdLog',
    'IdTugas',
    'IdSie',
    'IdAktor',
    'NamaAktor',
    'RoleAktor',
    'Aksi',
    'Detail',
    'Waktu'
  ],
  SesiLogin: [
    'Token',
    'IdUser',
    'Role',
    'IdSie',
    'KadaluarsaPada',
    'DibuatPada'
  ]
};

/**
 * Fungsi utama inisialisasi / safe migration database VINATION 5.
 * Aman dijalankan berulang kali saat ada pembaruan skema.
 */
function setupDatabase() {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      throw new Error('Skrip ini harus terikat (bound) pada Google Sheets. Buka Extensions > Apps Script dari Google Sheets Anda.');
    }

    // Pastikan salt autentikasi tersedia di Script Properties (tidak di-hardcode)
    ensureAuthSalt_();

    // 1. Safe create / migrate seluruh tab sheet tanpa underscore
    var sieSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.SIE, SCHEMA_HEADERS.MasterSie);
    var userSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.USERS, SCHEMA_HEADERS.AkunPanitia);
    var taskSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.TASKS, SCHEMA_HEADERS.DaftarTugas);
    var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOGS, SCHEMA_HEADERS.LogAktivitas);
    ensureSheetWithHeaders_(ss, SHEET_NAMES.SESSIONS, SCHEMA_HEADERS.SesiLogin);

    // 2. Seed data awal HANYA jika sheet masih kosong (<= 1 baris header)
    var nowStr = formatNowWib_();
    var ym = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMM');

    if (sieSheet.getLastRow() <= 1) {
      var sieRows = [
        ['SIE-' + ym + '-001', 'Pengurus Inti', 'Ketua, Wakil, Sekretaris, dan Bendahara VINATION 5', '#0D9488', 'Aktif', nowStr],
        ['SIE-' + ym + '-002', 'Acara', 'Perancangan konsep, rundown, MC, dan jalannya panggung utama', '#0284C7', 'Aktif', nowStr],
        ['SIE-' + ym + '-003', 'PDD', 'Publikasi, Desain grafis, Dokumentasi foto/video, dan dekorasi', '#7C3AED', 'Aktif', nowStr],
        ['SIE-' + ym + '-004', 'Humas', 'Komunikasi eksternal, perizinan, media partner, dan tamu undangan', '#D97706', 'Aktif', nowStr],
        ['SIE-' + ym + '-005', 'Perlengkapan', 'Logistik venue, sound system, properti, dan kebutuhan teknis', '#E11D48', 'Aktif', nowStr],
        ['SIE-' + ym + '-006', 'Konsumsi', 'Pengadaan dan distribusi konsumsi panitia, pengisi acara, serta tamu', '#059669', 'Aktif', nowStr]
      ];
      sieSheet.getRange(2, 1, sieRows.length, SCHEMA_HEADERS.MasterSie.length).setValues(sieRows);
    }

    if (userSheet.getLastRow() <= 1) {
      var sieAcaraId = getFirstSieIdByName_(sieSheet, 'Acara', 'SIE-' + ym + '-002');
      var siePddId = getFirstSieIdByName_(sieSheet, 'PDD', 'SIE-' + ym + '-003');
      var sieIntiId = getFirstSieIdByName_(sieSheet, 'Pengurus Inti', 'SIE-' + ym + '-001');

      var defaultPin = 'vination5';
      var defaultHash = hashPassword_(defaultPin);

      var userRows = [
        ['USR-' + ym + '-001', 'Raka Pratama (Ketua)', 'penginti', defaultHash, 'Penginti', sieIntiId, 'Aktif', nowStr],
        ['USR-' + ym + '-002', 'Dina Maharani', 'koor.acara', defaultHash, 'Koor', sieAcaraId, 'Aktif', nowStr],
        ['USR-' + ym + '-003', 'Bagas Saputra', 'koor.pdd', defaultHash, 'Koor', siePddId, 'Aktif', nowStr],
        ['USR-' + ym + '-004', 'Nadia Putri', 'anggota.acara1', defaultHash, 'Anggota', sieAcaraId, 'Aktif', nowStr],
        ['USR-' + ym + '-005', 'Fajar Nugroho', 'anggota.acara2', defaultHash, 'Anggota', sieAcaraId, 'Aktif', nowStr],
        ['USR-' + ym + '-006', 'Salsa Azzahra', 'anggota.pdd1', defaultHash, 'Anggota', siePddId, 'Aktif', nowStr]
      ];
      userSheet.getRange(2, 1, userRows.length, SCHEMA_HEADERS.AkunPanitia.length).setValues(userRows);
    }

    if (taskSheet.getLastRow() <= 1) {
      var sieAcara = getFirstSieIdByName_(sieSheet, 'Acara', 'SIE-' + ym + '-002');
      var siePdd = getFirstSieIdByName_(sieSheet, 'PDD', 'SIE-' + ym + '-003');

      var plus2 = formatOffsetDateWib_(2);
      var plus5 = formatOffsetDateWib_(5);
      var plus7 = formatOffsetDateWib_(7);
      var minus1 = formatOffsetDateWib_(-1);

      var taskRows = [
        [
          'TSK-' + ym + '-001', sieAcara, 'Finalisasi Rundown Hari-H VINATION 5',
          'Susun susunan acara per menit dari open gate sampai closing lengkap dengan cue MC.',
          'USR-' + ym + '-004', 'Tinggi', plus2, 'YA', 'Menunggu Penginti',
          'Draft rundown versi final sudah disesuaikan dengan waktu bintang tamu.',
          'https://docs.google.com', 'Sudah dicek rapi, diteruskan ke Penginti untuk ACC.',
          'USR-' + ym + '-002', nowStr, '', '', '', 'USR-' + ym + '-002', nowStr, nowStr, 'Aktif'
        ],
        [
          'TSK-' + ym + '-002', sieAcara, 'Briefing & Cue Card MC Utama',
          'Siapkan naskah pembukaan, transisi sesi, dan daftar sponsor yang wajib disebutkan.',
          'USR-' + ym + '-005', 'Sedang', plus5, 'YA', 'Menunggu Koor',
          'Cue card sudah jadi, tinggal cek penyebutan nama tamu VIP.',
          'https://docs.google.com', '', '', '', '', '', '', 'USR-' + ym + '-002', nowStr, nowStr, 'Aktif'
        ],
        [
          'TSK-' + ym + '-003', sieAcara, 'Konfirmasi Jadwal Gladi Bersih Pengisi Acara',
          'Hubungi seluruh pengisi acara untuk memastikan jam kedatangan check sound.',
          'USR-' + ym + '-004', 'Tinggi', minus1, 'TIDAK', 'Belum Dikerjakan',
          '', '', '', '', '', '', '', '', 'USR-' + ym + '-002', nowStr, nowStr, 'Aktif'
        ],
        [
          'TSK-' + ym + '-004', siePdd, 'Desain Poster Utama & Feed Instagram Countdown',
          'Buat ukuran 4:5 dan Story 9:16 sesuai panduan warna VINATION 5.',
          'USR-' + ym + '-006', 'Tinggi', plus7, 'YA', 'Selesai',
          'Semua aset sudah diekspor resolusi tinggi.',
          'https://www.canva.com', 'Visual sangat rapi, siap publikasi.',
          'USR-' + ym + '-003', nowStr, 'Disetujui Penginti, silakan jadwalkan upload.',
          'USR-' + ym + '-001', nowStr, 'USR-' + ym + '-003', nowStr, nowStr, 'Aktif'
        ]
      ];
      taskSheet.getRange(2, 1, taskRows.length, SCHEMA_HEADERS.DaftarTugas.length).setValues(taskRows);

      if (logSheet.getLastRow() <= 1) {
        var logRows = [
          ['LOG-' + ym + '-001', 'TSK-' + ym + '-001', sieAcara, 'USR-' + ym + '-002', 'Dina Maharani', 'Koor', 'KONFIRMASI_KOOR', 'Menyetujui pekerjaan TSK-' + ym + '-001 dan meneruskan ke Penginti', nowStr],
          ['LOG-' + ym + '-002', 'TSK-' + ym + '-002', sieAcara, 'USR-' + ym + '-005', 'Fajar Nugroho', 'Anggota', 'AJUKAN_KOOR', 'Mengajukan konfirmasi pekerjaan TSK-' + ym + '-002 ke Koor', nowStr],
          ['LOG-' + ym + '-003', 'TSK-' + ym + '-004', siePdd, 'USR-' + ym + '-001', 'Raka Pratama (Ketua)', 'Penginti', 'KONFIRMASI_PENGINTI', 'Memberikan konfirmasi akhir (Selesai) untuk TSK-' + ym + '-004', nowStr]
        ];
        logSheet.getRange(2, 1, logRows.length, SCHEMA_HEADERS.LogAktivitas.length).setValues(logRows);
      }
    }

    SpreadsheetApp.flush();
    Logger.log('Setup & Safe Migration VINATION 5 selesai tanpa kendala.');
    return { ok: true, message: 'Setup database VINATION 5 berhasil dijalankan.' };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Memastikan sheet tersedia dan header kolom tersinkronisasi secara non-destruktif.
 * Kolom baru ditambahkan di sisi paling kanan tanpa menggeser indeks kolom lama.
 */
function ensureSheetWithHeaders_(ss, sheetName, expectedHeaders) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    styleHeaderRow_(sheet, expectedHeaders.length);
    sheet.setFrozenRows(1);
    return sheet;
  }

  var lastCol = sheet.getLastColumn();
  if (lastCol === 0 || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    styleHeaderRow_(sheet, expectedHeaders.length);
    sheet.setFrozenRows(1);
    return sheet;
  }

  // Safe migration: hanya tambah header baru di posisi kanan jika jumlah kolom bertambah
  if (expectedHeaders.length > lastCol) {
    var missingHeaders = expectedHeaders.slice(lastCol);
    sheet.getRange(1, lastCol + 1, 1, missingHeaders.length).setValues([missingHeaders]);
    styleHeaderRow_(sheet, expectedHeaders.length);
  }
  return sheet;
}

function styleHeaderRow_(sheet, colCount) {
  var range = sheet.getRange(1, 1, 1, colCount);
  range.setFontWeight('bold');
  range.setBackground('#0D9488');
  range.setFontColor('#FFFFFF');
}

function getFirstSieIdByName_(sieSheet, targetName, fallbackId) {
  var lastRow = sieSheet.getLastRow();
  if (lastRow <= 1) return fallbackId;
  var rows = sieSheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][1]).trim().toLowerCase() === targetName.toLowerCase()) {
      return rows[i][0];
    }
  }
  return fallbackId;
}

function ensureAuthSalt_() {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('VINATION5_AUTH_SALT');
  if (!salt) {
    salt = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty('VINATION5_AUTH_SALT', salt);
  }
  return salt;
}

function hashPassword_(plainPassword) {
  var salt = ensureAuthSalt_();
  var raw = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + '::' + String(plainPassword),
    Utilities.Charset.UTF_8
  );
  var hex = '';
  for (var i = 0; i < raw.length; i++) {
    var v = (raw[i] + 256) % 256;
    hex += ('0' + v.toString(16)).slice(-2);
  }
  return hex;
}

function formatNowWib_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
}

function formatOffsetDateWib_(dayOffset) {
  var d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return Utilities.formatDate(d, 'Asia/Jakarta', 'yyyy-MM-dd');
}
