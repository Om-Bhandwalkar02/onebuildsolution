/* Minimal Supabase client (PostgREST, Auth and Storage over fetch).
 *
 * The site only needs a handful of calls, so this avoids shipping the full
 * supabase-js bundle. Shared by the public site and the admin page.
 */
(function () {
  "use strict";

  var cfg = window.OBS_CONFIG || {};
  var OBS = (window.OBS = window.OBS || {});
  var base = (cfg.supabaseUrl || "").replace(/\/+$/, "");
  var key = cfg.supabaseAnonKey || "";
  var TOKEN_KEY = "obs.session";

  function enabled() {
    return !!(base && key);
  }

  function headers(token, extra) {
    var h = { apikey: key };
    if (token) h.Authorization = "Bearer " + token;
    for (var k in extra || {}) h[k] = extra[k];
    return h;
  }

  async function request(url, options) {
    var res = await fetch(url, options);
    if (!res.ok) {
      var detail = "";
      try {
        var body = await res.json();
        detail = body.message || body.error_description || body.msg || body.error || "";
      } catch (e) {}
      var err = new Error(detail || "Request failed (" + res.status + ")");
      err.status = res.status;
      throw err;
    }
    if (res.status === 204) return null;
    var text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /* ---------------------------------------------------------------- data -- */

  function rest(path) {
    return base + "/rest/v1/" + path;
  }

  function select(table, query, token) {
    return request(rest(table + "?" + (query || "select=*")), { headers: headers(token) });
  }

  function insert(table, row, token) {
    return request(rest(table), {
      method: "POST",
      headers: headers(token, { "Content-Type": "application/json", Prefer: "return=minimal" }),
      body: JSON.stringify(row),
    });
  }

  function insertReturning(table, row, token) {
    return request(rest(table), {
      method: "POST",
      headers: headers(token, { "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(row),
    });
  }

  function upsert(table, rows, token) {
    return request(rest(table + "?on_conflict=key"), {
      method: "POST",
      headers: headers(token, { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify(rows),
    });
  }

  function removeKeys(table, keys, token) {
    var list = keys
      .map(function (k) {
        return '"' + String(k).replace(/"/g, "") + '"';
      })
      .join(",");
    return request(rest(table + "?key=in.(" + encodeURIComponent(list) + ")"), {
      method: "DELETE",
      headers: headers(token),
    });
  }

  function changePassword(password, token) {
    return request(base + "/auth/v1/user", {
      method: "PUT",
      headers: headers(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({ password: password }),
    });
  }

  function update(table, id, row, token) {
    return request(rest(table + "?id=eq." + encodeURIComponent(id)), {
      method: "PATCH",
      headers: headers(token, { "Content-Type": "application/json", Prefer: "return=minimal" }),
      body: JSON.stringify(row),
    });
  }

  function remove(table, id, token) {
    return request(rest(table + "?id=eq." + encodeURIComponent(id)), {
      method: "DELETE",
      headers: headers(token),
    });
  }

  function rpc(fn, token) {
    return request(rest("rpc/" + fn), {
      method: "POST",
      headers: headers(token, { "Content-Type": "application/json" }),
      body: "{}",
    });
  }

  /* ---------------------------------------------------------------- auth -- */

  function readSession() {
    try {
      return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function saveSession(data) {
    var session = data
      ? {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
          email: data.user && data.user.email,
        }
      : null;
    try {
      if (session) localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
    return session;
  }

  async function signIn(email, password) {
    var data = await request(base + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: headers(null, { "Content-Type": "application/json" }),
      body: JSON.stringify({ email: email, password: password }),
    });
    return saveSession(data);
  }

  async function signOut() {
    var session = readSession();
    saveSession(null);
    if (!session) return;
    try {
      await request(base + "/auth/v1/logout", { method: "POST", headers: headers(session.access_token) });
    } catch (e) {}
  }

  // Returns a valid access token, refreshing it shortly before expiry.
  async function accessToken() {
    var session = readSession();
    if (!session) return null;
    if (session.expires_at - 60 > Math.floor(Date.now() / 1000)) return session.access_token;
    try {
      var data = await request(base + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: headers(null, { "Content-Type": "application/json" }),
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
      return saveSession(data).access_token;
    } catch (e) {
      saveSession(null);
      return null;
    }
  }

  /* ------------------------------------------------------------- storage -- */

  function publicUrl(path) {
    return base + "/storage/v1/object/public/" + (cfg.storageBucket || "media") + "/" + path;
  }

  async function upload(file, token) {
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    var path =
      new Date().getFullYear() + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + "." + ext;
    await request(base + "/storage/v1/object/" + (cfg.storageBucket || "media") + "/" + path, {
      method: "POST",
      headers: headers(token, { "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }),
      body: file,
    });
    return publicUrl(path);
  }

  OBS.api = {
    enabled: enabled,
    select: select,
    insert: insert,
    insertReturning: insertReturning,
    update: update,
    upsert: upsert,
    removeKeys: removeKeys,
    changePassword: changePassword,
    remove: remove,
    rpc: rpc,
    signIn: signIn,
    signOut: signOut,
    session: readSession,
    accessToken: accessToken,
    upload: upload,
  };
})();
