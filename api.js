/**
 * ============================================================================
 * VINATION 5 — API Client & In-Memory Cache Layer
 * File: frontend/api.js
 * ============================================================================
 * - Komunikasi CORS-safe ke Google Apps Script (POST text/plain;charset=utf-8).
 * - Safe Preview Mode: mengecek google.script.run bila dibuka di lingkungan GAS.
 * - Client-Side In-Memory Cache agar perpindahan menu instan (0 detik).
 * - Invalidasi cache otomatis setiap kali terjadi mutasi data.
 * ============================================================================
 */

(function (global) {
  'use strict';

  var TOKEN_STORAGE_KEY = 'vination5_session_token';
  var memoryCache = {};
  var unauthorizedHandler = null;

  function getToken() {
    try {
      return global.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setToken(token) {
    try {
      if (token) {
        global.localStorage.setItem(TOKEN_STORAGE_KEY, String(token));
      } else {
        global.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch (e) {
      // Abaikan jika localStorage diblokir
    }
  }

  function onUnauthorized(fn) {
    unauthorizedHandler = typeof fn === 'function' ? fn : null;
  }

  function buildCacheKey(bucket, params) {
    return bucket + '::' + JSON.stringify(params || {});
  }

  function getCache(bucket, params) {
    var key = buildCacheKey(bucket, params);
    if (Object.prototype.hasOwnProperty.call(memoryCache, key)) {
      return memoryCache[key];
    }
    return null;
  }

  function setCache(bucket, params, value) {
    var key = buildCacheKey(bucket, params);
    memoryCache[key] = value;
  }

  function invalidateCache(buckets) {
    if (!buckets || !buckets.length) {
      memoryCache = {};
      return;
    }
    var keys = Object.keys(memoryCache);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      for (var b = 0; b < buckets.length; b++) {
        if (k.indexOf(buckets[b] + '::') === 0) {
          delete memoryCache[k];
          break;
        }
      }
    }
  }

  function clearAllCache() {
    memoryCache = {};
  }

  function isGasIframeEnvironment() {
    return (
      typeof global.google !== 'undefined' &&
      global.google &&
      global.google.script &&
      global.google.script.run
    );
  }

  /**
   * Mengirim permintaan ke backend GAS dengan timeout & error handling aman.
   */
  function request(action, data, options) {
    var opts = options || {};
    var apiUrl = opts.overrideUrl || global.VINATION_CONFIG.getApiUrl();
    var token = opts.skipAuth ? '' : getToken();

    // Safe Preview Mode bila suatu saat dibuka di dalam iframe GAS
    if (!apiUrl && isGasIframeEnvironment()) {
      return Promise.reject(new Error('Mode iframe GAS aktif namun endpoint URL belum diatur. Tempelkan URL Web App GAS di Pengaturan Server.'));
    }

    if (!apiUrl) {
      return Promise.reject(new Error('URL Server Google Apps Script belum diatur. Klik "Atur URL Server" untuk menyambungkan database.'));
    }

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeoutId = null;
    if (controller) {
      timeoutId = global.setTimeout(function () {
        controller.abort();
      }, global.VINATION_CONFIG.REQUEST_TIMEOUT_MS);
    }

    var payload = {
      action: String(action),
      token: String(token),
      data: data && typeof data === 'object' ? data : {}
    };

    return global.fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller ? controller.signal : undefined
    })
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error('Server merespons status HTTP ' + resp.status + '. Pastikan Web App GAS sudah dideploy dengan akses Anyone.');
        }
        return resp.text();
      })
      .then(function (rawText) {
        var json;
        try {
          json = JSON.parse(rawText);
        } catch (parseErr) {
          throw new Error('Respons server bukan JSON valid. Pastikan URL berakhiran /exec dan izin Web App diatur ke "Anyone".');
        }

        if (!json || json.ok !== true) {
          if (json && json.code === 'UNAUTHORIZED' && !opts.skipAuth) {
            setToken('');
            clearAllCache();
            if (unauthorizedHandler) {
              unauthorizedHandler(json.message || 'Sesi berakhir. Silakan login kembali.');
            }
          }
          throw new Error((json && json.message) ? json.message : 'Permintaan gagal diproses server.');
        }

        return json;
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') {
          throw new Error('Koneksi ke server melebihi batas waktu (timeout). Periksa internet atau coba lagi.');
        }
        if (err && err.message === 'Failed to fetch') {
          throw new Error('Gagal menghubungi server Google Apps Script. Pastikan URL benar dan akses deployment diatur ke "Anyone".');
        }
        throw err;
      })
      .finally(function () {
        if (timeoutId !== null) {
          global.clearTimeout(timeoutId);
        }
      });
  }

  /**
   * Request dengan Client-Side In-Memory Cache (0ms saat kembali ke menu sebelumnya).
   */
  function cachedRequest(bucket, action, data, forceRefresh) {
    if (!forceRefresh) {
      var cached = getCache(bucket, data);
      if (cached !== null) {
        return Promise.resolve({ ok: true, data: cached, fromCache: true });
      }
    }

    return request(action, data).then(function (res) {
      setCache(bucket, data, res.data);
      return res;
    });
  }

  global.VinationApi = {
    getToken: getToken,
    setToken: setToken,
    onUnauthorized: onUnauthorized,
    getCache: getCache,
    setCache: setCache,
    invalidateCache: invalidateCache,
    clearAllCache: clearAllCache,
    request: request,
    cachedRequest: cachedRequest
  };
})(window);
