/* ARTHAVAULT web app: account, cloud copy and Pro for browsers.
   It speaks the same small interface the Android app uses (window.AndroidBridge.cloud*), so the app screens do not change.
   It is switched on only when firebase-config.js holds a Firebase web config. Without it the web app stays free and offline-only.
   Google's Firebase code is loaded from gstatic.com only when you were signed in before or you tap Continue with Google. */
(function () {
  'use strict';
  var CFG = window.AV_FIREBASE;
  if (!CFG || !CFG.apiKey || !CFG.projectId) return;
  if (window.AndroidBridge) return;                       /* inside the Android app: the native code does this */

  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var DOMAIN = 'users.arthavault.app';
  var CHUNK = 700000, MAX_CHUNKS = 14;
  var KEY = 'av_ws';
  var auth = null, db = null, fb = null, initP = null;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  var S = { 'in': false };
  try { var c = JSON.parse(lsGet(KEY) || 'null'); if (c && c['in'] && c.uid) S = c; } catch (e) { }

  function emit(o) { try { if (window.__cloud) window.__cloud(JSON.stringify(o)); } catch (e) { } }
  function ev(name, ok, err) { var o = { ev: name, ok: !!ok }; if (err) o.err = err; return o; }
  function code(e) {
    var c = (e && (e.code || e.message)) || '';
    c = String(c);
    if (/popup-closed|cancelled-popup|user-cancelled|redirect-cancelled/.test(c)) return 'cancelled';
    if (/popup-blocked/.test(c)) return 'popup';
    if (/timeout/.test(c)) return 'timeout';
    if (/unauthorized-domain|operation-not-allowed|invalid-api-key|api-key-not-valid|app-not-authorized/.test(c)) return 'domain';
    if (/requires-recent-login/.test(c)) return 'recent';
    if (/weak-password/.test(c)) return 'weak';
    if (/email-already|credential-already/.test(c)) return 'exists';
    if (/invalid-credential|wrong-password/.test(c)) return 'badcred';
    if (/user-not-found|user-disabled/.test(c)) return 'nouser';
    if (/network|unavailable|offline|failed to fetch/i.test(c)) return 'network';
    if (/too-many/.test(c)) return 'toomany';
    if (/permission-denied|PERMISSION_DENIED/.test(c)) return 'denied';
    return 'unknown';
  }

  /* All files download at the same time; async=false keeps them running in the written order (app before auth and firestore). */
  function loadScripts(list) {
    return Promise.all(list.map(function (src) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = src; s.async = false;
        s.onload = res; s.onerror = function () { rej(new Error('network')); };
        document.head.appendChild(s);
      });
    }));
  }
  function loadScript(src) { return loadScripts([src]); }
  function stateOf(u) {
    if (!u) return { 'in': false };
    var email = u.email || '', prov = (u.providerData || []).map(function (p) { return p.providerId; });
    var mine = email.slice(-('@' + DOMAIN).length) === '@' + DOMAIN;
    return { 'in': true, uid: u.uid, email: mine ? '' : email, username: mine ? email.split('@')[0] : '', name: u.displayName || '', verified: !!u.emailVerified, provider: prov.indexOf('google.com') >= 0 ? 'google' : (prov.indexOf('apple.com') >= 0 ? 'apple' : 'password') };
  }
  function setState(next, quietIfSame) {
    var same = JSON.stringify(S) === JSON.stringify(next);
    var wasIn = S['in'];
    S = next; lsSet(KEY, JSON.stringify(S));
    return { same: same, wasIn: wasIn };
  }

  function init() {
    if (initP) return initP;
    initP = (function () {
      var have = window.firebase && window.firebase.auth && window.firebase.firestore;
      return (have ? Promise.resolve() : loadScripts([SDK + 'firebase-app-compat.js', SDK + 'firebase-auth-compat.js', SDK + 'firebase-firestore-compat.js']))
        .then(function () {
          fb = window.firebase;
          if (!fb.apps.length) fb.initializeApp(CFG);
          auth = fb.auth(); db = fb.firestore();
          return new Promise(function (res) {
            var first = true;
            auth.onAuthStateChanged(function (u) {
              var next = stateOf(u), r = setState(next);
              if (first) { first = false; res(); if (!r.same) emit(next['in'] ? ev('auth', true) : ev('out', true)); return; }
              if (!r.same) emit(next['in'] ? ev('auth', true) : ev('out', true));
            });
          });
        });
    })();
    initP.catch(function () { initP = null; });
    return initP;
  }
  function run(tag, fn) {
    init().then(fn).catch(function (e) { emit(ev(tag, false, code(e))); });
  }
  function need(tag) { if (!auth || !auth.currentUser) { emit(ev(tag, false, 'unknown')); return null; } return auth.currentUser; }
  function col(path) { var p = path.split('/'), r = db; for (var i = 0; i < p.length; i++) r = (i % 2 === 0) ? r.collection(p[i]) : r.doc(p[i]); return r; }
  var SERVER = { source: 'server' };

  /* ---- gzip + base64, the same format the Android app writes ---- */
  function b64(u8) { var s = '', n = 0x8000; for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s); }
  function gz(text) {
    var st = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(st).arrayBuffer().then(function (b) { return b64(new Uint8Array(b)); });
  }
  function gunz(s) {
    var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var st = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(st).text();
  }

  function memJson(d) {
    var x = d.data() || {};
    var o = { plan: x.plan || 'free', status: x.status || 'revoked', accessType: x.accessType || 'free', startedAt: x.startedAt || 0, updatedAt: x.updatedAt || 0 };
    if (x.expiresAt != null) o.expiresAt = x.expiresAt;
    return o;
  }
  function reqJson(d) {
    var x = d.data() || {};
    return { id: d.id, uid: x.uid || '', email: x.email || '', method: x.method || '', plan: x.plan || '', amount: x.amount || 0, txn: x.txn || '', status: x.status || 'pending', createdAt: x.createdAt || 0, decidedAt: x.decidedAt || 0 };
  }

  /* An iPhone Home Screen app cannot receive the result of a Google sign-in pop-up window. There the whole page goes to Google and comes back
     to /app/ with a signed id_token in the address; that token is then given to Firebase. The Web client below must list
     https://arthavault.sachin.info.np/app/ as an authorized redirect URI in Google Cloud. */
  function iosHome() { return window.navigator.standalone === true; }
  var GCID = '1042110364444-4vkqagg6n9h6ppa4uskrjt5t1ug6obk3.apps.googleusercontent.com';
  function rnd() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function startRedirect() {
    var st = rnd(), nn = rnd();
    lsSet('av_oauth', JSON.stringify({ s: st, n: nn, t: Date.now() }));
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + GCID + '&redirect_uri=' + encodeURIComponent(location.origin + '/app/') +
      '&response_type=id_token&scope=' + encodeURIComponent('openid email profile') + '&nonce=' + nn + '&state=' + st + '&prompt=select_account';
  }
  var RET = null;
  try {
    var hh = location.hash || '';
    if (hh.indexOf('id_token=') >= 0 || hh.indexOf('error=') >= 0) {
      RET = {}; hh.replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) RET[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
      history.replaceState(null, '', location.pathname + location.search);
    }
  } catch (e) { }
  function finishRedirect() {
    if (!RET) return;
    var R = RET; RET = null;
    var saved = null; try { saved = JSON.parse(lsGet('av_oauth') || 'null'); } catch (e) { } lsSet('av_oauth', '');
    function bad(c) { emit(ev('auth', false, c || 'unknown')); }
    if (R.error) { bad(R.error === 'access_denied' ? 'cancelled' : 'unknown'); return; }
    if (!R.id_token || !saved || saved.s !== R.state) { bad('unknown'); return; }
    try { var pl = JSON.parse(atob(R.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); if (pl.nonce !== saved.n) { bad('unknown'); return; } } catch (e) { bad('unknown'); return; }
    try { if (window.AU) window.AU.busy = true; } catch (e) { }
    init().then(function () {
      return auth.signInWithCredential(fb.auth.GoogleAuthProvider.credential(R.id_token));
    }).then(function (r) {
      var u = r && r.user;
      if (!u || !u.emailVerified || !u.email) { return auth.signOut().then(function () { bad('unverified'); }); }
      setState(stateOf(u)); baseProfile(u); emit(ev('auth', true));
    }).catch(function (e) { emit(ev('auth', false, code(e))); });
  }
  if (document.readyState === 'complete') setTimeout(finishRedirect, 500); else window.addEventListener('load', function () { setTimeout(finishRedirect, 500); });
  function popupWith(p) {
    return Promise.race([auth.signInWithPopup(p), new Promise(function (_, rej) { setTimeout(function () { rej({ code: 'x/timeout', message: 'timeout' }); }, 90000); })]);
  }

  var api = {
    cloudState: function () { return JSON.stringify(S); },

    /* Safari only opens the sign-in window if it is requested inside the tap itself, so the Firebase files must be ready BEFORE the tap.
       When they are ready the window is requested right here, with nothing asynchronous in between. */
    cloudGoogle: function () {
      if (iosHome()) { startRedirect(); return; }
      if (!(auth && fb)) { init().then(function () { emit(ev('auth', false, 'wait')); }).catch(function (e) { emit(ev('auth', false, code(e))); }); return; }
      var p = new fb.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      popupWith(p).then(function (r) {
        var u = r && r.user;
        if (!u || !u.emailVerified || !u.email) { return auth.signOut().then(function () { emit(ev('auth', false, 'unverified')); }); }
        setState(stateOf(u)); baseProfile(u); emit(ev('auth', true));
      }).catch(function (e) { emit(ev('auth', false, code(e))); });
    },
    cloudApple: function () {
      if (iosHome()) { emit(ev('auth', false, 'homescreen')); return; }
      if (!(auth && fb)) { init().then(function () { emit(ev('auth', false, 'wait')); }).catch(function (e) { emit(ev('auth', false, code(e))); }); return; }
      var p = new fb.auth.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name');
      popupWith(p).then(function (r) {
        var u = r && r.user;
        if (!u || !u.email) { return auth.signOut().then(function () { emit(ev('auth', false, 'unverified')); }); }
        setState(stateOf(u)); baseProfile(u); emit(ev('auth', true));
      }).catch(function (e) { emit(ev('auth', false, code(e))); });
    },
    cloudReload: function () { run('auth', function () { var u = auth.currentUser; if (!u) return; return u.reload().then(function () { setState(stateOf(u)); emit(ev('auth', true)); }); }); },
    cloudVerify: function () { run('misc', function () { var u = need('misc'); if (!u) return; return u.sendEmailVerification().then(function () { emit({ ev: 'misc', ok: true, msg: 'Verification email sent. Check your inbox.' }); }); }); },
    cloudSignOut: function () { run('out', function () { return auth.signOut().then(function () { setState({ 'in': false }); emit(ev('out', true)); }); }); },
    cloudChangePw: function () { emit(ev('misc', false, 'unknown')); },
    cloudDelete: function () {
      run('del', function () {
        var u = need('del'); if (!u) return;
        var base = 'users/' + u.uid + '/data/', b = db.batch();
        b.delete(col(base + 'state')); b.delete(col('profiles/' + u.uid)); b.delete(col('users/' + u.uid + '/membership/current'));
        for (var i = 0; i < MAX_CHUNKS; i++) b.delete(col(base + 'c' + i));
        function doDelete() { return b.commit().then(function () { return u.delete(); }).then(function () { setState({ 'in': false }); emit(ev('del', true)); }); }
        return doDelete().catch(function (e) {
          if (code(e) !== 'recent') throw e;
          var p = new fb.auth.GoogleAuthProvider();
          return u.reauthenticateWithPopup(p).then(function () { b = db.batch(); b.delete(col(base + 'state')); b.delete(col('profiles/' + u.uid)); b.delete(col('users/' + u.uid + '/membership/current')); for (var i = 0; i < MAX_CHUNKS; i++) b.delete(col(base + 'c' + i)); return doDelete(); });
        });
      });
    },

    cloudPush: function (json, t) {
      run('push', function () {
        var u = need('push'); if (!u) return;
        return gz(String(json)).then(function (z) {
          var chunks = z.match(new RegExp('[\\s\\S]{1,' + CHUNK + '}', 'g')) || [''];
          if (chunks.length > MAX_CHUNKS) { emit(ev('push', false, 'toolarge')); return; }
          var base = 'users/' + u.uid + '/data/', b = db.batch();
          b.set(col(base + 'state'), { t: +t, n: chunks.length, v: 1, device: 'Web' });
          chunks.forEach(function (c, i) { b.set(col(base + 'c' + i), { d: c }); });
          for (var i = chunks.length; i < MAX_CHUNKS; i++) b.delete(col(base + 'c' + i));
          return b.commit().then(function () { var o = ev('push', true); o.t = +t; emit(o); });
        });
      });
    },
    cloudPull: function () {
      run('pull', function () {
        var u = need('pull'); if (!u) return;
        var base = 'users/' + u.uid + '/data/';
        return col(base + 'state').get().then(function (s) {
          if (!s.exists) { var o = ev('pull', true); o.exists = false; emit(o); return; }
          var d = s.data() || {}, n = d.n | 0, t = d.t || 0, ps = [];
          for (var i = 0; i < n; i++) ps.push(col(base + 'c' + i).get());
          return Promise.all(ps).then(function (docs) {
            var z = docs.map(function (x) { return (x.data() || {}).d || ''; }).join('');
            return gunz(z).then(function (json) { var o = ev('pull', true); o.exists = true; o.t = t; o.json = json; emit(o); }, function () { emit(ev('pull', false, 'corrupt')); });
          });
        });
      });
    },

    cloudMembership: function () {
      run('mem', function () {
        var u = need('mem'); if (!u) return;
        var mt = col('users/' + u.uid + '/membership/current').get(SERVER);
        var at = col('admins/' + u.uid).get(SERVER).then(function (x) { return x.exists; }, function () { return false; });
        return Promise.all([mt, at]).then(function (r) {
          var o = ev('mem', true); o.uid = u.uid; o.admin = r[1]; o.exists = r[0].exists;
          if (r[0].exists) o.m = memJson(r[0]);
          emit(o);
        });
      });
    },
    cloudProfile: function (notify, ver) { saveProfile(notify, ver, false); },
    cloudLogin: function (notify, ver) { saveProfile(notify, ver, true); },

    adminEmails: function () {
      run('aemails', function () {
        return db.collection('profiles').where('notify', '==', true).limit(1000).get(SERVER).then(function (r) {
          var a = []; r.docs.forEach(function (d) { var e = (d.data() || {}).email; if (e) a.push(e); });
          var o = ev('aemails', true); o.emails = a; emit(o);
        });
      });
    },
    adminUsers: function () {
      run('ausers', function () {
        return db.collection('profiles').orderBy('updatedAt', 'desc').limit(500).get(SERVER).then(function (r) {
          var docs = r.docs;
          if (!docs.length) { var o0 = ev('ausers', true); o0.users = []; emit(o0); return; }
          return Promise.all(docs.map(function (d) { return col('users/' + d.id + '/membership/current').get(SERVER).then(function (m) { return m; }, function () { return null; }); })).then(function (ms) {
            var arr = docs.map(function (d, i) {
              var x = d.data() || {}, o = { uid: d.id, email: x.email || '', username: x.username || '', notify: !!x.notify, ver: x.ver || '', at: x.updatedAt || 0 };
              if (ms[i] && ms[i].exists) o.m = memJson(ms[i]);
              return o;
            });
            var o = ev('ausers', true); o.users = arr; emit(o);
          });
        });
      });
    },
    adminLookup: function (q) {
      run('alook', function () {
        var query = String(q || '').trim();
        if (!query) { emit(ev('alook', false, 'empty')); return; }
        function load(uid, email, username) {
          var base = 'users/' + uid;
          return col(base + '/membership/current').get(SERVER).then(function (m) {
            return db.collection(base + '/proHistory').get(SERVER).then(function (h) {
              var arr = h.docs.map(function (x) { return x.data() || {}; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 30).map(function (x) {
                var r = { action: x.action || '', at: x.at || 0, accessType: x.accessType || '', note: x.note || '' }; if (x.expiresAt != null) r.expiresAt = x.expiresAt; return r;
              });
              var o = ev('alook', true); o.uid = uid; o.email = email || ''; o.username = username || ''; o.exists = m.exists; o.hist = arr;
              if (m.exists) o.m = memJson(m);
              emit(o);
            });
          });
        }
        if (query.indexOf('@') >= 0) {
          return db.collection('profiles').where('email', '==', query).limit(1).get(SERVER).then(function (r) {
            var d = r.docs[0]; if (!d) { emit(ev('alook', false, 'notfound')); return; }
            var x = d.data() || {}; return load(d.id, x.email, x.username);
          });
        }
        return col('profiles/' + query).get(SERVER).then(function (p) { var x = p.data() || {}; return load(query, x.email, x.username); }, function () { return load(query, null, null); });
      });
    },
    adminSet: function (uid, action, accessType, expiresAt, note) {
      run('aset', function () {
        var a = need('aset'); if (!a) return;
        var now = Date.now(), revoke = action === 'revoke';
        var mem = { plan: revoke ? 'free' : 'pro', status: revoke ? 'revoked' : 'active', accessType: revoke ? 'free' : accessType, startedAt: now, expiresAt: (revoke || expiresAt < 0) ? null : +expiresAt, grantedBy: a.uid, updatedAt: now };
        var hist = { action: action, by: a.uid, at: now };
        if (!revoke) { hist.accessType = accessType; hist.expiresAt = expiresAt < 0 ? null : +expiresAt; }
        if (note) hist.note = String(note).slice(0, 200);
        var b = db.batch(), base = 'users/' + uid;
        b.set(col(base + '/membership/current'), mem);
        b.set(db.collection(base + '/proHistory').doc(), hist);
        return b.commit().then(function () { var o = ev('aset', true); o.uid = uid; emit(o); });
      });
    },

    payRequest: function (method, plan, amount, txn, ver) {
      run('preq', function () {
        var u = need('preq'); if (!u) return;
        var m = { uid: u.uid, email: (u.email || '').slice(0, 200), method: method, plan: plan, amount: +amount, txn: txn, status: 'pending', createdAt: Date.now() };
        if (ver) m.ver = String(ver).slice(0, 20);
        return col('payRequests/' + method + '_' + txn).set(m).then(function () { emit(ev('preq', true)); });
      });
    },
    payMine: function () {
      run('pmine', function () {
        var u = need('pmine'); if (!u) return;
        return db.collection('payRequests').where('uid', '==', u.uid).limit(30).get(SERVER).then(function (r) { var o = ev('pmine', true); o.list = r.docs.map(reqJson); emit(o); });
      });
    },
    payAll: function () {
      run('pall', function () {
        return db.collection('payRequests').orderBy('createdAt', 'desc').limit(100).get(SERVER).then(function (r) { var o = ev('pall', true); o.list = r.docs.map(reqJson); emit(o); });
      });
    },
    payDecide: function (id, uid, plan, approve) {
      run('pdec', function () {
        var a = need('pdec'); if (!a) return;
        var now = Date.now(), reqRef = col('payRequests/' + id);
        var upd = { status: approve ? 'approved' : 'rejected', decidedAt: now, decidedBy: a.uid };
        if (!approve) return reqRef.update(upd).then(function () { var o = ev('pdec', true); o.id = id; emit(o); });
        var days = { month: 30, '3m': 90, '6m': 180, year: 365, life: -1 }[plan] || 0;
        if (!days) { emit(ev('pdec', false, 'invalid')); return; }
        var base = 'users/' + uid;
        return col(base + '/membership/current').get(SERVER).then(function (m) {
          var x = m.exists ? (m.data() || {}) : {}, exp = null;
          var active = m.exists && x.plan === 'pro' && x.status === 'active';
          if (days > 0) {
            var start = now;
            if (active && x.expiresAt != null && x.expiresAt > now) start = x.expiresAt;
            exp = start + days * 86400000;
            if (active && x.expiresAt == null) { emit(ev('pdec', false, 'alreadylife')); return; }
          }
          var mem = { plan: 'pro', status: 'active', accessType: days < 0 ? 'lifetime' : 'paid', startedAt: now, expiresAt: exp, grantedBy: a.uid, updatedAt: now, paymentReference: String(id).slice(0, 128) };
          var hist = { action: 'grant', by: a.uid, at: now, accessType: days < 0 ? 'lifetime' : 'paid', expiresAt: exp, note: ('Payment ' + id).slice(0, 200) };
          var b = db.batch();
          b.set(col(base + '/membership/current'), mem);
          b.set(db.collection(base + '/proHistory').doc(), hist);
          b.update(reqRef, upd);
          return b.commit().then(function () { var o = ev('pdec', true); o.id = id; o.uid = uid; emit(o); });
        });
      });
    },
    cloudPayments: function () {
      run('pays', function () {
        var u = need('pays'); if (!u) return;
        return db.collection('users/' + u.uid + '/payments').orderBy('at', 'desc').limit(30).get(SERVER).then(function (r) {
          var o = ev('pays', true); o.items = r.docs.map(function (d) { var x = d.data() || {}; return { id: d.id, provider: x.provider || '', plan: x.plan || '', amount: x.amount || 0, status: x.status || '', at: x.at || 0 }; }); emit(o);
        });
      });
    },
    cloudFn: function (name, json, tag) {
      var allowed = ['startPayment', 'verifyPayment', 'redeemGift', 'adminCreateGifts', 'adminRevokeGift', 'adminListGifts', 'otpSend', 'otpVerify', 'adminNotify'];
      function fail(c, m) { var o = ev('fn', false, c); o.tag = tag; if (m) o.msg = m; emit(o); }
      if (allowed.indexOf(name) < 0) { fail('invalid-argument'); return; }
      var data; try { data = JSON.parse(json); } catch (e) { fail('invalid-argument'); return; }
      init().then(function () {
        if (!auth.currentUser) { fail('unauthenticated'); return; }
        var have = fb.functions ? Promise.resolve() : loadScript(SDK + 'firebase-functions-compat.js');
        return have.then(function () { return fb.app().functions('us-central1').httpsCallable(name)(data); }).then(function (r) { var o = ev('fn', true); o.tag = tag; o.data = r.data || {}; emit(o); });
      }).catch(function (e) { fail((e && e.code ? String(e.code).replace(/^functions\//, '') : 'network'), String((e && e.message) || '').slice(0, 200)); });
    },

    payMarkSeen: function () { }, proSeen: function () { },

    /* public data files (settings and prices) are read with fetch */
    netGet: function (url, tag) {
      var o = { tag: tag, ok: false, err: 'net' };
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.text().then(function (t) { o.ok = r.ok; o.body = t; o.err = r.ok ? '' : 'http' + r.status; }); })
        .catch(function () { o.ok = false; o.err = 'net'; })
        .then(function () { if (window.__net) window.__net(JSON.stringify(o)); });
    }
  };
  /* Written right at sign-in so the admin list sees every account even if the page's own profile call never runs. */
  function baseProfile(u) {
    try {
      var m = { updatedAt: Date.now() }, em = u.email || '';
      if (em && em.slice(-('@' + DOMAIN).length) !== '@' + DOMAIN) m.email = em; else if (em) m.username = em.split('@')[0];
      col('profiles/' + u.uid).set(m, { merge: true }).catch(function () { });
    } catch (e) { }
  }
  function saveProfile(notify, ver, login) {
    /* quiet on purpose, like the Android app: a failed profile save must not show an error */
    init().then(function () {
      var u = auth.currentUser; if (!u) return;
      var m = { updatedAt: Date.now(), notify: !!notify };
      if (login) m.loginAt = Date.now();
      if (/^[0-9A-Za-z.\-]{1,20}$/.test(String(ver || ''))) m.ver = String(ver);
      var em = u.email || '';
      if (em && em.slice(-('@' + DOMAIN).length) !== '@' + DOMAIN) m.email = em; else if (em) m.username = em.split('@')[0];
      return col('profiles/' + u.uid).set(m, { merge: true });
    }).catch(function () { });
  }

  /* ---- Reminders in the browser. They show while the app is open (a tab or the installed app). A reminder that came
     due while it was closed shows the next time it is opened. Exact-time reminders with the app closed need the Android app. ---- */
  var RK = 'av_web_rem', FK = 'av_web_fired', rlist = [], rtimers = [];
  function rget(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function rset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function rperm() { return ('Notification' in window) ? Notification.permission : 'unsupported'; }
  function rshow(title, text, tag) {
    var o = { body: text, icon: 'icon-192.png', badge: 'icon-192.png', tag: tag || undefined };
    try { new Notification(title, o); return; } catch (e) {}
    try { navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, o); }); } catch (e2) {}
  }
  function rtick() {
    if (rperm() !== 'granted') return;
    var now = Date.now(), f = rget(FK) || {}, ch = false;
    rlist.forEach(function (x) {
      var k = x.t + '|' + x.title;
      if (x.t <= now + 1000 && now - x.t < 12 * 3600e3 && !f[k]) { f[k] = now; ch = true; rshow(x.title, x.text, k); }
    });
    if (ch) { Object.keys(f).forEach(function (k) { if (now - f[k] > 3 * 86400e3) delete f[k]; }); rset(FK, f); }
  }
  function rsched() {
    rtimers.forEach(clearTimeout); rtimers = [];
    var now = Date.now();
    rlist.forEach(function (x) { var d = x.t - now; if (d > 0 && d < 24 * 3600e3) rtimers.push(setTimeout(rtick, d + 300)); });
  }
  rlist = rget(RK) || [];
  setInterval(rtick, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) rtick(); });
  window.addEventListener('load', function () { setTimeout(rtick, 1500); });
  api.notifState = function () { var p = rperm(); return p === 'granted' ? 'granted' : p === 'denied' || p === 'unsupported' ? 'denied' : 'ask'; };
  api.exactState = function () { return 'yes'; };
  api.askExact = function () {};
  api.batterySettings = function () {};
  api.askNotif = function () {
    if (!('Notification' in window)) { alert('This browser cannot show notifications. On an iPhone, add ARTHAVAULT to the Home Screen first (iOS 16.4 or newer).'); return; }
    try { Notification.requestPermission().then(function () { if (window.__notif) window.__notif(); }); } catch (e) { Notification.requestPermission(function () { if (window.__notif) window.__notif(); }); }
  };
  api.notifSettings = function () { alert('To allow notifications: tap the lock icon next to the address, open Site settings, then set Notifications to Allow.'); };
  api.setReminders = function (json) {
    try { var a = JSON.parse(json); rtick(); rlist = a; rset(RK, a); rsched(); return true; } catch (e) { return false; }
  };
  api.notifyNow = function (title, text) { if (rperm() === 'granted') rshow(title, text); };
  api.testIn = function (sec) {
    if (rperm() !== 'granted') { api.askNotif(); return; }
    setTimeout(function () { rshow('ARTHAVAULT', 'Test reminder. Your reminders work.'); }, Math.max(5, Math.min(600, sec | 0)) * 1000);
  };

  window.AndroidBridge = api;
  window.__AVWEB = true;
  if (S['in']) { /* signed in before: restore the session and check it in the background */ setTimeout(function () { init(); }, 0); }
  else {
    /* Not signed in: load and start Firebase once the page is idle, so the sign-in window can open straight from the tap (Safari needs that). */
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 800); })(function () { try { init(); } catch (e) {} }, { timeout: 2500 }); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
})();
