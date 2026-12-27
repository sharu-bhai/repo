// Lets the shop owner set an exact shop location (otherwise the app sends an IP-based estimate).
(function () {
  var KEY = 'khata-shop-location';
  if (!window.supabase) return;
  var create = window.supabase.createClient;
  window.supabase.createClient = function () {
    var client = create.apply(this, arguments);
    var rpc = client.rpc;
    client.rpc = function (name, args, opts) {
      if (name === 'publish_shop') {
        try {
          var loc = JSON.parse(localStorage.getItem(KEY));
          if (loc) args = Object.assign({}, args, { p_lat: loc.lat, p_lng: loc.lng });
        } catch (e) {}
      }
      return rpc.call(this, name, args, opts);
    };
    return client;
  };

  var b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Set shop location';
  b.style.cssText = 'position:fixed;left:16px;bottom:90px;z-index:40;padding:10px 14px;border:0;border-radius:20px;background:var(--accent,#4aa8e8);color:#fff;font:600 13px Inter,sans-serif';
  b.onclick = function () {
    if (!confirm('Are you at your shop now? This location will be shown to customers.')) return;
    if (!navigator.geolocation) return alert('Location is not supported.');
    navigator.geolocation.getCurrentPosition(function (p) {
      localStorage.setItem(KEY, JSON.stringify({ lat: p.coords.latitude, lng: p.coords.longitude }));
      alert('Saved. It will be sent with the next shop sync.');
    }, function () { alert('Could not get your location.'); }, { enableHighAccuracy: true, timeout: 15000 });
  };
  document.body.appendChild(b);
})();
