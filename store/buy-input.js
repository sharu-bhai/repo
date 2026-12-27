// Custom inputs instead of native prompt(), optional location, and a shop map.
(function () {
  var KEY = 'khata-location';
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function el(tag, props, parent) {
    var n = Object.assign(document.createElement(tag), props || {});
    if (parent) parent.appendChild(n);
    return n;
  }

  var css = el('style', {}, document.head);
  css.textContent =
    '.ci{border:0;border-radius:16px;padding:20px;width:min(92vw,360px);background:#fff;color:#111;font:15px Inter,sans-serif}' +
    '[data-theme=dark] .ci{background:#1d1f23;color:#f2f2f2}.ci::backdrop{background:rgba(0,0,0,.5)}' +
    '.ci h3{margin:0 0 12px}.ci input:not([type=checkbox]){box-sizing:border-box;width:100%;padding:12px;font:inherit;border:1px solid #888;border-radius:10px;background:transparent;color:inherit}' +
    '.ci label{display:flex;gap:8px;margin:14px 0 6px}.ci p{margin:6px 0;font-size:13px}.ci a{color:var(--accent,#4aa8e8)}' +
    '.ci .row{display:flex;gap:8px;margin-top:16px}.ci button{flex:1;padding:11px;border:1px solid #888;border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}' +
    '.ci button[type=submit]{background:var(--accent,#4aa8e8);border-color:transparent;color:#fff}';

  // opts: {title, value, type, location, shop}. done(value) runs only on OK.
  function ask(opts, done) {
    var d = el('dialog', { className: 'ci' }, document.body);
    var f = el('form', {}, d);
    el('h3', { textContent: opts.title }, f);
    var input = el('input', { type: opts.type || 'text', value: opts.value || '', required: true }, f);
    if (opts.type === 'number') Object.assign(input, { min: 1, max: 1000, step: 1 });
    else input.maxLength = 60;

    var box, status;
    if (opts.location) {
      var label = el('label', {}, f);
      box = el('input', { type: 'checkbox' }, label);
      el('span', { textContent: 'Save my current location on this device (optional)' }, label);
      status = el('p', {}, f);
      var old = saved();
      if (old) {
        var p = el('p', {}, f);
        el('a', { href: old.url, target: '_blank', rel: 'noopener', textContent: 'View saved location' }, p);
        p.append(' · ');
        el('a', { href: '#', textContent: 'Delete', onclick: function (e) { e.preventDefault(); localStorage.removeItem(KEY); p.remove(); } }, p);
      }
    }

    if (opts.shop) el('button', { type: 'button', textContent: 'Show shop and my location on map',
      onclick: function () { window.showShopMap(opts.shop); } }, el('div', { className: 'row' }, f));

    var row = el('div', { className: 'row' }, f);
    el('button', { type: 'button', textContent: 'Cancel', onclick: function () { d.close(); } }, row);
    var ok = el('button', { type: 'submit', textContent: 'OK' }, row);

    d.addEventListener('close', function () { d.remove(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value;
      function finish() { if (!d.open) return; d.close(); done(value); }
      if (!box || !box.checked) return finish();
      if (!navigator.geolocation) { box.checked = false; status.textContent = 'Location is not supported. Press OK again to continue.'; return; }
      ok.disabled = true;
      status.textContent = 'Getting your location…';
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (!d.open) return; // cancelled
        var lat = pos.coords.latitude.toFixed(6), lon = pos.coords.longitude.toFixed(6);
        try {
          localStorage.setItem(KEY, JSON.stringify({ lat: lat, lon: lon, time: new Date().toISOString(),
            url: 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lon + '#map=17/' + lat + '/' + lon }));
        } catch (err) {}
        finish();
      }, function () {
        ok.disabled = false; box.checked = false;
        status.textContent = 'Could not get your location. Press OK to continue without it.';
      }, { timeout: 10000 });
    });
    d.showModal();
    input.select();
  }

  // Catch Buy and "Change name" first, ask, then run the original handler.
  var passing = false;
  document.addEventListener('click', function (e) {
    var btn = !passing && e.target.closest('[data-buy],[data-name]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var buy = btn.hasAttribute('data-buy'), opts;
    if (buy) {
      var item = JSON.parse(btn.dataset.buy);
      opts = { title: item[1] + ' — how many?', value: '1', type: 'number', location: true, shop: item[0] };
    } else {
      opts = { title: 'Your name', value: '' };
    }
    ask(opts, function (value) {
      // The app redraws the list every few seconds, so find the new button
      var attr = buy ? 'data-buy' : 'data-name', key = btn.getAttribute(attr);
      if (!btn.isConnected) btn = Array.from(document.querySelectorAll('[' + attr + ']'))
        .find(function (b) { return b.getAttribute(attr) === key; });
      if (!btn) return alert('The list changed. Please try again.');
      var native = window.prompt;
      window.prompt = function () { return value; };
      passing = true;
      try { btn.click(); } finally { passing = false; window.prompt = native; }
    });
  }, true);
})();
