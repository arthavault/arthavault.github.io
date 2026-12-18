/* ARTHAVAULT website counters: how many times the APK was downloaded and the web app was opened.
   They count taps on the buttons only. Nothing about the visitor is stored. A device is counted once a day. */
(function () {
  var P = 'arthavaultapp', K = 'AIzaSyBcoFiNgg0_uJcGcoHLm82sWaKRbWkS4_I';
  var B = 'https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/documents';
  var DOC = 'projects/' + P + '/databases/(default)/documents/stats/site';
  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function seen(k) { try { return localStorage.getItem('avc_' + k) === day(); } catch (e) { return false; } }
  function mark(k) { try { localStorage.setItem('avc_' + k, day()); } catch (e) {} }
  function num(f) { return f && f.integerValue != null ? parseInt(f.integerValue, 10) || 0 : 0; }
  var AVC = window.AVC = {
    hit: function (k) {
      if (k !== 'apk' && k !== 'web') return;
      if (seen(k)) return;
      mark(k);
      try {
        fetch(B + ':commit?key=' + K, {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ writes: [{ transform: { document: DOC, fieldTransforms: [{ fieldPath: k, increment: { integerValue: '1' } }] } }] })
        }).catch(function () {});
      } catch (e) {}
    },
    load: function (cb) {
      fetch(B + '/stats/site?key=' + K).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.fields) return;
        cb({ apk: num(d.fields.apk), web: num(d.fields.web) });
      }).catch(function () {});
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
