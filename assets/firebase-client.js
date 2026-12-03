/* Shared Firebase Auth & Cloud Firestore REST client (strictly CSP-safe, zero external CDN scripts) */
(function () {
  'use strict';

  // Public Firebase Web App identifiers for dr-mujtaba-portfolio (not secret credentials;
  // write access is enforced server-side by firestore.rules and verified admin emails).
  var CONFIG = {
    projectId: 'dr-mujtaba-portfolio',
    apiKey: 'AIzaSyBmrJ-1pV62oJb3qBSyNd5iEDzGQsx-TVQ',
    databaseId: '(default)',
    docPath: 'portfolio/main'
  };

  var AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1/';
  var TOKEN_URL = 'https://securetoken.googleapis.com/v1/token';
  var FIRESTORE_DOC_URL =
    'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CONFIG.projectId) +
    '/databases/' +
    encodeURIComponent(CONFIG.databaseId) +
    '/documents/' +
    CONFIG.docPath;

  var AUTH_ERRORS = {
    INVALID_LOGIN_CREDENTIALS: 'Invalid email or password.',
    INVALID_PASSWORD: 'Invalid email or password.',
    EMAIL_NOT_FOUND: 'No admin account found for that email address.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    USER_DISABLED: 'This Firebase account has been disabled.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many failed attempts. Please wait a few minutes and try again.'
  };

  function toFirestoreValue(val) {
    if (val === null || val === undefined) {
      return { nullValue: null };
    }
    if (typeof val === 'boolean') {
      return { booleanValue: val };
    }
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return { nullValue: null };
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (typeof val === 'string') {
      return { stringValue: val };
    }
    if (Array.isArray(val)) {
      if (!val.length) return { arrayValue: {} };
      return { arrayValue: { values: val.map(toFirestoreValue) } };
    }
    if (typeof val === 'object') {
      return { mapValue: { fields: toFirestoreFields(val) } };
    }
    return { stringValue: String(val) };
  }

  function toFirestoreFields(obj) {
    var fields = {};
    if (!obj || typeof obj !== 'object') return fields;
    Object.keys(obj).forEach(function (key) {
      if (obj[key] !== undefined) {
        fields[key] = toFirestoreValue(obj[key]);
      }
    });
    return fields;
  }

  function fromFirestoreValue(val) {
    if (!val || typeof val !== 'object') return null;
    if (Object.prototype.hasOwnProperty.call(val, 'stringValue')) return val.stringValue;
    if (Object.prototype.hasOwnProperty.call(val, 'integerValue')) return Number(val.integerValue);
    if (Object.prototype.hasOwnProperty.call(val, 'doubleValue')) return Number(val.doubleValue);
    if (Object.prototype.hasOwnProperty.call(val, 'booleanValue')) return Boolean(val.booleanValue);
    if (Object.prototype.hasOwnProperty.call(val, 'nullValue')) return null;
    if (Object.prototype.hasOwnProperty.call(val, 'arrayValue')) {
      var arr = val.arrayValue && Array.isArray(val.arrayValue.values) ? val.arrayValue.values : [];
      return arr.map(fromFirestoreValue);
    }
    if (Object.prototype.hasOwnProperty.call(val, 'mapValue')) {
      var mapFields = val.mapValue && val.mapValue.fields ? val.mapValue.fields : {};
      return fromFirestoreFields(mapFields);
    }
    return null;
  }

  function fromFirestoreFields(fields) {
    var out = {};
    if (!fields || typeof fields !== 'object') return out;
    Object.keys(fields).forEach(function (key) {
      out[key] = fromFirestoreValue(fields[key]);
    });
    return out;
  }

  function authPost(endpoint, payload) {
    var url = AUTH_BASE + endpoint + '?key=' + encodeURIComponent(CONFIG.apiKey);
    return window.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (!res.ok) {
          var rawCode = body && body.error && body.error.message ? String(body.error.message).split(' : ')[0].trim() : '';
          var friendly = AUTH_ERRORS[rawCode] || ('Firebase Auth error (' + (rawCode || ('HTTP ' + res.status)) + ').');
          throw new Error(friendly);
        }
        return body;
      });
    });
  }

  function signIn(email, password) {
    return authPost('accounts:signInWithPassword', {
      email: email,
      password: password,
      returnSecureToken: true
    });
  }

  function lookupUser(idToken) {
    return authPost('accounts:lookup', { idToken: idToken }).then(function (body) {
      var user = body && Array.isArray(body.users) ? body.users[0] : null;
      if (!user) throw new Error('Unable to verify Firebase user session.');
      return {
        localId: user.localId || '',
        email: user.email || '',
        emailVerified: Boolean(user.emailVerified)
      };
    });
  }

  function sendVerificationEmail(idToken) {
    return authPost('accounts:sendOobCode', {
      requestType: 'VERIFY_EMAIL',
      idToken: idToken
    });
  }

  function sendPasswordReset(email) {
    return authPost('accounts:sendOobCode', {
      requestType: 'PASSWORD_RESET',
      email: email
    });
  }

  function refreshIdToken(refreshToken) {
    var url = TOKEN_URL + '?key=' + encodeURIComponent(CONFIG.apiKey);
    var body = 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refreshToken);
    return window.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body,
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.id_token) {
          throw new Error('Session expired. Please sign in again.');
        }
        return {
          idToken: data.id_token,
          refreshToken: data.refresh_token || refreshToken,
          expiresIn: Number(data.expires_in) || 3600
        };
      });
    });
  }

  function loadPortfolio() {
    return window.fetch(FIRESTORE_DOC_URL, {
      method: 'GET',
      cache: 'no-store'
    }).then(function (res) {
      if (res.status === 404) {
        return { exists: false, data: null, updateTime: '' };
      }
      if (!res.ok) {
        throw new Error('Failed to load portfolio from Firestore (HTTP ' + res.status + ').');
      }
      return res.json().then(function (doc) {
        if (!doc || !doc.fields) {
          return { exists: false, data: null, updateTime: '' };
        }
        return {
          exists: true,
          data: fromFirestoreFields(doc.fields),
          updateTime: doc.updateTime || ''
        };
      });
    });
  }

  function savePortfolio(idToken, data) {
    return window.fetch(FIRESTORE_DOC_URL, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer ' + idToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields: toFirestoreFields(data) }),
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (res.status === 403) {
          throw new Error('Permission denied by Firestore rules. Ensure your admin email is verified and authorized.');
        }
        if (res.status === 401) {
          throw new Error('Authentication expired. Please sign in again.');
        }
        if (!res.ok) {
          var msg = body && body.error && body.error.message ? body.error.message : ('HTTP ' + res.status);
          throw new Error('Firestore save failed: ' + msg);
        }
        return { updateTime: body.updateTime || '' };
      });
    });
  }

  window.PORTFOLIO_FIREBASE = {
    config: CONFIG,
    toFirestoreFields: toFirestoreFields,
    fromFirestoreFields: fromFirestoreFields,
    signIn: signIn,
    lookupUser: lookupUser,
    sendVerificationEmail: sendVerificationEmail,
    sendPasswordReset: sendPasswordReset,
    refreshIdToken: refreshIdToken,
    loadPortfolio: loadPortfolio,
    savePortfolio: savePortfolio
  };
})();
