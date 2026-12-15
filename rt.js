/* Tiny realtime layer shared by the host and player pages.
   - Live mode: Firebase Realtime Database over its plain REST + server-sent-events API (no SDK, no sign-in).
   - Demo mode: browser storage, so two tabs of the same browser can talk to each other. */
(function () {
  var C = window.WRAPPED_CONFIG || {};
  var db = (C.firebaseDbUrl || "").replace(/\/+$/, "");
  var live = !!db;

  function getAt(obj, path) {
    var parts = path.split("/").filter(Boolean), o = obj;
    for (var i = 0; i < parts.length; i++) { if (o == null || typeof o !== "object") return null; o = o[parts[i]]; }
    return o === undefined ? null : o;
  }
  function setAt(root, path, val) {
    var parts = path.split("/").filter(Boolean);
    if (!parts.length) return val;
    root = (root && typeof root === "object") ? root : {};
    var o = root;
    for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null || typeof o[parts[i]] !== "object") o[parts[i]] = {}; o = o[parts[i]]; }
    var last = parts[parts.length - 1];
    if (val === null || val === undefined) delete o[last]; else o[last] = val;
    return root;
  }

  var RT;
  if (live) {
    RT = {
      live: true, mode: "firebase",
      set: function (path, val) {
        return fetch(db + "/" + path + ".json", { method: "PUT", body: JSON.stringify(val) }).catch(function () {});
      },
      on: function (path, cb) {
        var cache = null, timer = null, es = null, closed = false;
        function flush() { if (timer) return; timer = setTimeout(function () { timer = null; cb(cache); }, 40); }
        function connect() {
          if (closed) return;
          es = new EventSource(db + "/" + path + ".json");
          es.addEventListener("put", function (e) {
            try { var m = JSON.parse(e.data); cache = setAt(cache, m.path, m.data); flush(); } catch (x) {}
          });
          es.addEventListener("patch", function (e) {
            try {
              var m = JSON.parse(e.data);
              Object.keys(m.data || {}).forEach(function (k) { cache = setAt(cache, (m.path === "/" ? "" : m.path) + "/" + k, m.data[k]); });
              flush();
            } catch (x) {}
          });
          es.onerror = function () { if (es.readyState === 2 && !closed) setTimeout(connect, 2000); };
        }
        connect();
        return function () { closed = true; if (es) es.close(); };
      }
    };
  } else {
    var KEY = "wrapped-demo-db", listeners = [];
    var read = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (x) { return {}; } };
    var fire = function () { var data = read(); listeners.forEach(function (l) { l.cb(getAt(data, l.path)); }); };
    window.addEventListener("storage", function (e) { if (e.key === KEY) fire(); });
    RT = {
      live: false, mode: "demo",
      set: function (path, val) {
        var data = setAt(read(), path, val);
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (x) {}
        setTimeout(fire, 0);
        return Promise.resolve();
      },
      on: function (path, cb) {
        var l = { path: path, cb: cb }; listeners.push(l);
        setTimeout(function () { cb(getAt(read(), path)); }, 0);
        return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
      }
    };
  }
  window.RT = RT;
})();
