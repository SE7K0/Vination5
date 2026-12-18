/**
 * ============================================================================
 * VINATION 5 — Committee Hub Configuration
 * File: frontend/config.js
 * ============================================================================
 * Tempelkan URL Web App Google Apps Script Anda pada DEFAULT_API_URL di bawah
 * setelah melakukan Deploy Web App di Google Apps Script.
 * Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
 * ============================================================================
 */

(function (global) {
  'use strict';

  var STORAGE_API_KEY = 'vination5_api_url';
  var DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycby-IqwcPVAPpcOxG178Bdm99rvoQU6ci6HaxRGS2kudz3hwlqhb9VjvIe2cKjslQ9QeMQ/exec';

  function getApiUrl() {
    try {
      var saved = global.localStorage.getItem(STORAGE_API_KEY);
      if (saved && saved.trim()) {
        return saved.trim();
      }
    } catch (e) {
      // Abaikan jika storage diblokir browser
    }
    return DEFAULT_API_URL.trim();
  }

  function setApiUrl(url) {
    var clean = String(url || '').trim();
    try {
      if (clean) {
        global.localStorage.setItem(STORAGE_API_KEY, clean);
      } else {
        global.localStorage.removeItem(STORAGE_API_KEY);
      }
    } catch (e) {
      // Abaikan jika storage diblokir browser
    }
    return clean;
  }

  function isValidGasUrl(url) {
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/i.test(String(url || '').trim());
  }

  global.VINATION_CONFIG = {
    APP_NAME: 'VINATION 5 Committee Hub',
    DEFAULT_API_URL: DEFAULT_API_URL,
    PAGE_LIMIT_TASKS: 12,
    PAGE_LIMIT_LOGS: 15,
    PAGE_LIMIT_USERS: 15,
    REQUEST_TIMEOUT_MS: 25000,
    getApiUrl: getApiUrl,
    setApiUrl: setApiUrl,
    isValidGasUrl: isValidGasUrl
  };
})(window);
