(function () {
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ne() { return document.documentElement.lang === 'ne'; }
  function fsz(n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(0) + ' KB'; }

  /* ---------- your device ---------- */
  var ua = navigator.userAgent || '', mt = navigator.maxTouchPoints || 0, me = '';
  if (/Android/i.test(ua)) me = 'android';
  else if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && mt > 1) || /Mac OS X/i.test(ua)) me = 'apple';
  else if (/Windows/i.test(ua)) me = 'windows';
  else if (/Linux|X11|CrOS/i.test(ua)) me = 'linux';
  var mine = me && document.querySelector('.dv[data-os="' + me + '"]');
  if (mine) { mine.classList.add('me'); mine.querySelector('.fy').hidden = false; }

  /* ---------- the Android APK ---------- */
  var V = null, btn = $('dl-apk'), st = document.querySelector('#android .stat');
  function setMeta() {
    if (!V) { $('ameta').textContent = ne() ? 'संस्करण लोड गर्न सकिएन। पृष्ठ रिफ्रेस गर्नुहोस्।' : 'The version could not be loaded. Reload this page.'; return; }
    $('ameta').textContent = (ne() ? 'संस्करण ' : 'Version ') + V.version + (V.size ? ' · ' + fsz(V.size) : '') + ' · ' + V.minAndroid;
  }
  fetch('versions.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    V = d.filter(function (x) { return x.status === 'Latest'; })[0];
    if (!V) throw 0;
    setMeta();
    if (V.sha256) { $('sha').textContent = V.sha256; $('shabox').hidden = false; }
    btn.disabled = false;
  }).catch(function () { V = null; setMeta(); });
  btn.addEventListener('click', function () {
    if (!V) return;
    btn.disabled = true; st.className = 'stat wait'; st.textContent = ne() ? 'फाइल उपलब्ध छ कि जाँच्दै...' : 'Checking that the file is available...';
    var ext = /^https?:\/\//.test(V.url) && V.url.indexOf(location.origin) !== 0;
    (ext ? Promise.resolve({ ok: true }) : fetch(V.url, { method: 'HEAD', cache: 'no-cache' })).then(function (r) {
      if (!r.ok) throw 0;
      var a = document.createElement('a'); a.href = V.url; a.download = V.url.split('/').pop(); a.setAttribute('data-nocount', '1');
      document.body.appendChild(a); a.click(); a.remove();
      if (window.AVC) AVC.hit('apk');
      st.className = 'stat ok'; st.textContent = (ne() ? 'डाउनलोड सुरु भयो: ' : 'Download started: ') + a.download + (ne() ? '। ब्राउजरको डाउनलोड हेर्नुहोस्।' : '. Check your browser downloads.');
    }).catch(function () {
      st.className = 'stat err'; st.textContent = ne() ? 'यो डाउनलोड अहिले उपलब्ध छैन। पछि फेरि प्रयास गर्नुहोस्।' : 'This download is not available right now. Please try again later.';
    }).then(function () { btn.disabled = false; });
  });

  /* ---------- counters ---------- */
  function countUp(el, to) {
    var t0 = performance.now(), dur = 900;
    (function f(t) { var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US'); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  if (window.AVC) AVC.load(function (c) {
    $('cn').hidden = false; $('cnnote').hidden = false;
    countUp($('c-apk'), c.apk); countUp($('c-web'), c.web);
  });

  /* ---------- how to download (English and Nepali) ---------- */
  var SH = { en: '<p class="note" style="margin-top:12px">Your records stay in this browser unless you sign in with Google for a cloud copy, so make a Backup in Settings often. Web reminders show while the app is open. Exact reminders with the app closed are only in the Android app.</p>',
             ne: '<p class="note" style="margin-top:12px">Google बाट साइन इन गरेर क्लाउड कपी नराखेसम्म रेकर्ड यही ब्राउजरमा रहन्छन्, त्यसैले Settings बाट बारम्बार Backup राख्नुहोस्। वेबमा रिमाइन्डर एप खुला हुँदा आउँछ। एप बन्द हुँदा ठ्याक्कै समयमा आउने रिमाइन्डर Android एपमा मात्र छन्।</p>' };
  var HOW = {
    android: {
      en: { t: 'Android and tablets: install the APK',
        h: '<ol class="steps"><li>Tap <b>Download APK</b>. The file is saved in your Downloads folder.</li><li>Open the file. If Android asks, allow your browser or the Files app to install apps, then tap <b>Install</b>.</li><li>Open ARTHAVAULT, accept the Terms and create your PIN. Signing in with Google is optional.</li></ol><p class="note">Version 3.5.0 installs over 2.4.0 and later without losing data (make a Backup in Settings first). From 2.3.0 or earlier: make a Backup, uninstall the old app, install this one, then Restore and set your PIN again. It needs Android 7.0 or newer.</p>' },
      ne: { t: 'Android र ट्याब: APK install गर्ने',
        h: '<ol class="steps"><li><b>APK डाउनलोड गर्नुहोस्</b> थिच्नुहोस्। फाइल Downloads फोल्डरमा सेभ हुन्छ।</li><li>फाइल खोल्नुहोस्। Android ले सोधे ब्राउजर वा Files एपलाई एप install गर्न अनुमति दिनुहोस्, अनि <b>Install</b> थिच्नुहोस्।</li><li>ARTHAVAULT खोलेर नियम तथा सर्त स्वीकार गर्नुहोस् र PIN बनाउनुहोस्। Google साइन इन ऐच्छिक हो।</li></ol><p class="note">संस्करण ३.५.० २.४.० वा त्यसपछिकामाथि डाटा नगुमाई install हुन्छ (पहिले Settings बाट Backup राख्नुहोस्)। २.३.० वा अघिको भए: Backup राख्नुहोस्, पुरानो एप uninstall गर्नुहोस्, यो install गर्नुहोस्, अनि Restore गरेर PIN फेरि राख्नुहोस्। Android ७.० वा नयाँ चाहिन्छ।</p>' }
    },
    apple: {
      en: { t: 'iPhone, iPad and MacBook: add the web app',
        h: '<p><b>iPhone and iPad (Safari)</b></p><ol class="steps"><li>Open <b>arthavault.sachin.info.np/app</b> in <b>Safari</b> (not the browser inside another app).</li><li>Tap <b>Share</b>, the square with an arrow pointing up. It is at the bottom of the screen, or at the top on an iPad.</li><li>Scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open ARTHAVAULT from your Home Screen. It opens full screen like an app.</li></ol><p><b>MacBook</b></p><ol class="steps"><li><b>Safari 17 or newer:</b> open the web app, then choose File, then <b>Add to Dock</b>.</li><li><b>Chrome or Edge:</b> click the install icon at the right end of the address bar, then <b>Install</b>.</li></ol><p class="note">To sign in with Google on an iPhone, sign in once in Safari first, then open the Home Screen app. If the sign-in window does not open, tap the button again after the page has loaded.</p>' },
      ne: { t: 'iPhone, iPad र MacBook: वेब एप थप्ने',
        h: '<p><b>iPhone र iPad (Safari)</b></p><ol class="steps"><li><b>Safari</b> मा <b>arthavault.sachin.info.np/app</b> खोल्नुहोस् (अर्को एपभित्रको ब्राउजर होइन)।</li><li><b>Share</b> (माथि तीर भएको वर्ग) थिच्नुहोस्। यो स्क्रिनको तल, iPad मा माथि हुन्छ।</li><li>तल सारेर <b>Add to Home Screen</b>, अनि <b>Add</b> थिच्नुहोस्।</li><li>Home Screen बाट ARTHAVAULT खोल्नुहोस्। एपजस्तै पूरै स्क्रिनमा खुल्छ।</li></ol><p><b>MacBook</b></p><ol class="steps"><li><b>Safari १७ वा नयाँ:</b> वेब एप खोलेर File, अनि <b>Add to Dock</b> छान्नुहोस्।</li><li><b>Chrome वा Edge:</b> एड्रेस बारको दायाँ छेउको install आइकन थिचेर <b>Install</b> थिच्नुहोस्।</li></ol><p class="note">iPhone मा Google बाट साइन इन गर्न पहिले Safari मै एकपटक साइन इन गर्नुहोस्, अनि Home Screen एप खोल्नुहोस्। साइन इन विन्डो नखुले पेज लोड भएपछि बटन फेरि थिच्नुहोस्।</p>' }
    },
    windows: {
      en: { t: 'Windows: install the web app',
        h: '<ol class="steps"><li>Open <b>arthavault.sachin.info.np/app</b> in <b>Google Chrome</b> or <b>Microsoft Edge</b>.</li><li><b>Chrome:</b> click the install icon at the right end of the address bar, or open the &#8942; menu, then Save and share, then <b>Install page as app</b>. <b>Edge:</b> open the &hellip; menu, then Apps, then <b>Install this site as an app</b>.</li><li>Click <b>Install</b>. ARTHAVAULT opens in its own window and is added to your Start menu.</li></ol>' },
      ne: { t: 'Windows: वेब एप install गर्ने',
        h: '<ol class="steps"><li><b>Google Chrome</b> वा <b>Microsoft Edge</b> मा <b>arthavault.sachin.info.np/app</b> खोल्नुहोस्।</li><li><b>Chrome:</b> एड्रेस बारको दायाँ छेउको install आइकन थिच्नुहोस्, वा &#8942; मेनु, Save and share, अनि <b>Install page as app</b> छान्नुहोस्। <b>Edge:</b> &hellip; मेनु, Apps, अनि <b>Install this site as an app</b> छान्नुहोस्।</li><li><b>Install</b> थिच्नुहोस्। ARTHAVAULT आफ्नै विन्डोमा खुल्छ र Start मेनुमा थपिन्छ।</li></ol>' }
    },
    linux: {
      en: { t: 'Linux: install the web app',
        h: '<ol class="steps"><li>Open <b>arthavault.sachin.info.np/app</b> in <b>Google Chrome, Chromium, Microsoft Edge or Brave</b>.</li><li>Click the install icon at the right end of the address bar. If you do not see it, open the browser menu and choose <b>Install page as app</b>.</li><li>Click <b>Install</b>. ARTHAVAULT opens in its own window and is added to your applications menu.</li></ol><p class="note">Firefox on Linux may not offer an install option. You can still use the web app in a normal tab or bookmark it.</p>' },
      ne: { t: 'Linux: वेब एप install गर्ने',
        h: '<ol class="steps"><li><b>Google Chrome, Chromium, Microsoft Edge</b> वा <b>Brave</b> मा <b>arthavault.sachin.info.np/app</b> खोल्नुहोस्।</li><li>एड्रेस बारको दायाँ छेउको install आइकन थिच्नुहोस्। नदेखिए ब्राउजर मेनुबाट <b>Install page as app</b> छान्नुहोस्।</li><li><b>Install</b> थिच्नुहोस्। ARTHAVAULT आफ्नै विन्डोमा खुल्छ र एप मेनुमा थपिन्छ।</li></ol><p class="note">Linux को Firefox ले install विकल्प नदिन सक्छ। साधारण ट्याबमा प्रयोग गर्न वा बुकमार्क गर्न सकिन्छ।</p>' }
    }
  };
  var cur = '';
  var dlg = $('how');
  function fill() {
    if (!cur) return;
    var l = ne() ? 'ne' : 'en', o = HOW[cur][l];
    $('how-t').textContent = o.t; $('how-b').innerHTML = o.h + (cur === 'android' ? '' : SH[l]);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-how]');
    if (!b) return;
    cur = b.getAttribute('data-how'); fill();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.querySelector('.insw').scrollTop = 0;
  });
  new MutationObserver(function () { if (V) setMeta(); if (dlg.open) fill(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  $('how-x').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
