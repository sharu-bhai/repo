// Map of shop locations and the customer's own location (Leaflet + OpenStreetMap).
(function () {
  var BASE = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
  var loading;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    return loading || (loading = new Promise(function (ok, fail) {
      document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: BASE + 'leaflet.css' }));
      var s = Object.assign(document.createElement('script'), { src: BASE + 'leaflet.js', onload: ok,
        onerror: function () { loading = null; s.remove(); fail(); } });
      document.head.appendChild(s);
    }));
  }
  function text(tag, value, parent) {
    var n = document.createElement(tag);
    n.textContent = value;
    if (parent) parent.appendChild(n);
    return n;
  }

  window.showShopMap = function (shopId) {
    var d = document.createElement('dialog');
    d.style.cssText = 'width:min(94vw,600px);border:0;border-radius:16px;padding:12px';
    var status = text('p', 'Loading map…', d);
    var box = document.createElement('div');
    box.style.height = '60vh';
    d.appendChild(box);
    text('button', 'Close', d).onclick = function () { d.close(); };
    document.body.appendChild(d);
    var map;
    d.addEventListener('close', function () { if (map) map.remove(); map = null; d.remove(); });
    d.showModal();

    loadLeaflet().then(function () {
      if (!d.open) return;
      map = L.map(box).setView([30.3753, 69.3451], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
      var points = [], notes = {};
      function note(k, v) { notes[k] = v; status.textContent = Object.values(notes).join(' '); }
      function pin(lat, lng, label, color) {
        var at = [Number(lat), Number(lng)];
        L.circleMarker(at, { radius: 9, color: color, fillOpacity: 0.8 }).addTo(map).bindTooltip(text('span', label), { permanent: true });
        points.push(at);
        map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
      }
      note('shop', 'Loading shops…');

      var client = window.KHPortal && window.KHPortal.client;
      Promise.resolve(client ? client.rpc('public_shops') : { error: true }).then(function (res) {
        if (!map) return;
        if (res.error) return note('shop', 'Could not load shops.');
        var found = (res.data || []).filter(function (s) {
          return (!shopId || String(s.username).toLowerCase() === String(shopId).toLowerCase()) && s.lat != null && s.lng != null;
        });
        found.forEach(function (s) { pin(s.lat, s.lng, s.shop_name || s.username, '#d63b3b'); });
        note('shop', found.length ? 'Red: shop.' : 'No shop location is available yet.');
      }).catch(function () { if (map) note('shop', 'Could not load shops.'); });

      if (!navigator.geolocation) return note('me', 'Your browser does not support location.');
      navigator.geolocation.getCurrentPosition(function (p) {
        if (!map) return;
        pin(p.coords.latitude, p.coords.longitude, 'You', '#1f6fe5');
        note('me', 'Blue: you.');
      }, function () { if (map) note('me', 'Your location is off or not allowed.'); }, { timeout: 10000 });
    }).catch(function () { status.textContent = 'Could not load the map. Check your internet connection.'; });
  };

  var b = text('button', 'Map', document.body);
  b.type = 'button';
  b.style.cssText = 'position:fixed;right:16px;bottom:90px;z-index:40;padding:12px 18px;border:0;border-radius:24px;background:var(--accent,#4aa8e8);color:#fff;font:600 15px Inter,sans-serif';
  b.onclick = function () { window.showShopMap(); };
})();
