/* M. G. Kodandaram — site behaviour.
   Every block is null-guarded so this file can be shared by all pages. */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Display settings (theme / text size) ---------- */
  var store = {
    get: function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  var theme = store.get('theme', 'light');

  function press(name, value) {
    document.querySelectorAll('button[data-' + name + ']').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset[name] === value ? 'true' : 'false');
    });
  }
  function applyTheme() {
    root.classList.toggle('dark', theme === 'dark' || (theme === 'auto' && systemDark.matches));
    press('theme', theme);
  }
  function applySize(s) { root.dataset.text = s; press('size', s); }

  applyTheme();
  applySize(store.get('fontSize', 'medium'));
  systemDark.addEventListener('change', applyTheme);
  document.querySelectorAll('button[data-theme]').forEach(function (b) {
    b.addEventListener('click', function () { theme = b.dataset.theme; store.set('theme', theme); applyTheme(); });
  });
  document.querySelectorAll('button[data-size]').forEach(function (b) {
    b.addEventListener('click', function () { store.set('fontSize', b.dataset.size); applySize(b.dataset.size); });
  });

  /* ---------- Scroll lock ---------- */
  var locks = {};
  function syncScrollLock() {
    var any = Object.keys(locks).some(function (k) { return locks[k]; });
    root.classList.toggle('scroll-locked', any);
  }
  function setLock(name, on) { locks[name] = on; syncScrollLock(); }

  /* ---------- Menu on small screens ---------- */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  function setNav(open) {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  navToggle.addEventListener('click', function () { setNav(!navLinks.classList.contains('open')); });
  navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('click', function (e) { if (!e.target.closest('#navbar')) setNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* ---------- Underline the section being read ---------- */
  var sections = [].slice.call(navLinks.querySelectorAll('a[href^="#"]')).map(function (a) {
    return { link: a, target: document.querySelector(a.getAttribute('href')) };
  });
  function markSection() {
    var current = null;
    sections.forEach(function (s) { if (s.target.getBoundingClientRect().top <= 130) current = s; });
    sections.forEach(function (s) { s.link.classList.toggle('active', s === current); });
  }
  if (sections.length) {
    window.addEventListener('scroll', markSection, { passive: true });
    markSection();
  }

  /* ---------- Photo lightbox with keyboard / swipe navigation ---------- */
  var lightbox = document.getElementById('lightbox');
  var items = [].slice.call(document.querySelectorAll('.photo'));
  if (lightbox && items.length) {
    var lbImg = document.getElementById('lightboxImg');
    var lbCap = document.getElementById('lightboxCap');
    var lbCount = document.getElementById('lightboxCount');
    var idx = 0, lastFocus = null;

    function show(i) {
      idx = (i + items.length) % items.length;
      var item = items[idx];
      var img = item.querySelector('img');
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      if (lbCap) lbCap.textContent = item.dataset.cap || '';
      if (lbCount) lbCount.textContent = (idx + 1) + ' / ' + items.length;
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lightbox.classList.add('open');
      setLock('modal', true);
      var c = document.getElementById('lightboxClose');
      if (c) c.focus();
    }
    function close() {
      lightbox.classList.remove('open');
      setLock('modal', false);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    items.forEach(function (item, i) {
      item.addEventListener('click', function () { open(i); });
    });
    ['lightboxClose'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', close);
    });
    var prev = document.getElementById('lightboxPrev');
    var next = document.getElementById('lightboxNext');
    if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    if (next) next.addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });

    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });

    var x0 = null;
    lightbox.addEventListener('touchstart', function (e) { x0 = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) show(dx < 0 ? idx + 1 : idx - 1);
      x0 = null;
    }, { passive: true });
  }

  /* ---------- Query pop-up ---------- */
  var queryDialog = document.getElementById('queryDialog');
  if (queryDialog && queryDialog.showModal) {
    var openQuery = function () {
      if (queryDialog.open) return;
      setNav(false);
      document.getElementById('queryStatus').textContent = '';
      queryDialog.showModal();
      setLock('query', true);
    };
    document.querySelectorAll('[data-ask]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openQuery(); });
    });
    document.getElementById('queryClose').addEventListener('click', function () { queryDialog.close(); });
    // Only a press on the backdrop closes it; anything typed is kept for next time.
    queryDialog.addEventListener('mousedown', function (e) {
      var r = queryDialog.getBoundingClientRect();
      if (e.target === queryDialog && (e.clientX < r.left || e.clientX > r.right ||
          e.clientY < r.top || e.clientY > r.bottom)) queryDialog.close();
    });
    queryDialog.addEventListener('close', function () { setLock('query', false); });
    if (window.location.hash === '#ask') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      openQuery();
    }
  }

  /* ---------- Query form ---------- */
  var queryForm = document.getElementById('queryForm');
  if (queryForm) {
    var queryStatus = document.getElementById('queryStatus');
    var queryBtn = queryForm.querySelector('.submit-btn');
    var mailTo = queryForm.dataset.email;

    queryForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = queryForm.elements;
      var sender = f.namedItem('name').value.trim();
      var from = f.namedItem('email').value.trim();
      var subject = f.namedItem('subject').value.trim() || 'Website query from ' + sender;
      var message = f.namedItem('message').value.trim();
      var key = queryForm.dataset.accessKey;

      if (!sender || !message) {
        queryStatus.textContent = 'Please enter your name and your query.';
        return;
      }

      if (!key) {
        var body = message + '\n\n' + sender + '\n' + from;
        window.location.href = 'mailto:' + mailTo +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body.replace(/\r?\n/g, '\r\n'));
        queryStatus.textContent = 'Your email app should open with your query. Please press Send there. ' +
          'If it does not open, write to ' + mailTo + '.';
        return;
      }

      queryBtn.disabled = true;
      queryStatus.textContent = 'Sending…';
      var data = new FormData(queryForm);
      data.set('access_key', key);
      data.set('subject', subject);
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data
      }).then(function (res) {
        return res.json().then(function (reply) {
          if (!res.ok || !reply.success) throw new Error('not sent');
          queryForm.reset();
          queryStatus.textContent = 'Thank you. Your query has been sent.';
        });
      }).catch(function () {
        queryStatus.textContent = 'Sorry, your query could not be sent. Please write to ' + mailTo + '.';
      }).then(function () { queryBtn.disabled = false; });
    });
  }

})();
