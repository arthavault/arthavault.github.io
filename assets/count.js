/* ARTHAVAULT website counters: how many times the APK was downloaded and the web app was opened.
   They count taps on the buttons only. Nothing about the visitor is stored. A device is counted once a day. */
(function () {
  var P = 'arthavaultapp', K = 'AIzaSyBcoFiNgg0_uJcGcoHLm82sWaKRbWkS4_I';
  var B = 'https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/documents';
  var DOC = 'projects/' + P + '/databases/(default)/documents/stats/site';
  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function seen(k) { try { return localStorage.getItem('avc_' + k) === day(); } catch (e) { return false; } }
  function mark(k) { try { localStorage.setItem('avc_' + k, day()); } catch (e) {} }
  function num(f) { if (!f) return 0; if (f.integerValue != null) return parseInt(f.integerValue, 10) || 0; if (f.doubleValue != null) return Math.round(Number(f.doubleValue)) || 0; return 0; }
  var DBG = /[?&]dbg=1/.test(location.search), pend = {};
  function say(t) {
    if (!DBG) return;
    var el = document.getElementById('avdbg');
    if (!el) { el = document.createElement('pre'); el.id = 'avdbg'; el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;max-height:45vh;overflow:auto;z-index:99999;margin:0;padding:10px;background:#111;color:#9f9;font:12px/1.4 monospace;white-space:pre-wrap;border-radius:8px'; document.body.appendChild(el); }
    el.textContent += t + '\n';
  }
  var AVC = window.AVC = {
    hit: function (k) {
      if (k !== 'apk' && k !== 'web') return;
      if (pend[k]) return;
      if (seen(k) && !DBG) return;
      mark(k); pend[k] = 1;
      var undo = function () { pend[k] = 0; try { localStorage.removeItem('avc_' + k); } catch (e) {} };
      try {
        fetch(B + ':commit?key=' + K, {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ writes: [{ transform: { document: DOC, fieldTransforms: [{ fieldPath: k, increment: { integerValue: '1' } }] } }] })
        }).then(function (r) {
          pend[k] = 0;
          if (r.ok) { say('count ' + k + ': OK ' + r.status); return; }
          undo(); return r.text().then(function (t) { say('count ' + k + ': FAILED ' + r.status + ' ' + t.slice(0, 400)); });
        }).catch(function (e) { undo(); say('count ' + k + ': network error ' + e); });
      } catch (e) { undo(); say('count ' + k + ': error ' + e); }
    },
    load: function (cb) {
      fetch(B + '/stats/site?key=' + K).then(function (r) {
        if (!r.ok) { say('read: FAILED ' + r.status); return null; }
        return r.json();
      }).then(function (d) {
        if (!d || !d.fields) { if (d) say('read: document has no fields'); return; }
        say('read: OK ' + JSON.stringify(d.fields));
        cb({ apk: num(d.fields.apk), web: num(d.fields.web) });
      }).catch(function (e) { say('read: network error ' + e); });
    }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (a.getAttribute('data-count') === 'web' || /(^|\/)app\/?$/.test(h)) AVC.hit('web');
    else if (/\.apk(\?|$)/i.test(h)) AVC.hit('apk');
  }, true);
})();
