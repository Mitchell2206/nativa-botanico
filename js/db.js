/* ============================================================
   CAPA DE DATOS
   Usa Supabase si está configurado; si no, "modo demo" con
   localStorage (solo sirve para probar en tu navegador).
   ============================================================ */
(function () {
  const CFG = window.NATIVA_SUPABASE || {};
  const conSupabase = !!(CFG.url && CFG.anonKey);
  const CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

  let clientePromesa = null;
  function cliente() {
    if (!conSupabase) return Promise.resolve(null);
    if (!clientePromesa) {
      clientePromesa = new Promise((ok, mal) => {
        if (window.supabase?.createClient) return ok(window.supabase.createClient(CFG.url, CFG.anonKey));
        const s = document.createElement("script");
        s.src = CDN;
        s.onload = () => ok(window.supabase.createClient(CFG.url, CFG.anonKey));
        s.onerror = () => mal(new Error("No se pudo cargar Supabase"));
        document.head.appendChild(s);
      });
    }
    return clientePromesa;
  }

  // ---------- Modo demo (localStorage) ----------
  const LS_PEDIDOS = "nb-demo-pedidos";
  const LS_AJUSTES = "nb-demo-ajustes";
  const LS_SESION = "nb-demo-sesion";
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch (_) { return def; } };
  const escribir = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const demo = {
    async cargarAjustes() { return leer(LS_AJUSTES, {}); },
    async guardarPedido(p) {
      const lista = leer(LS_PEDIDOS, []);
      lista.unshift({ id: Date.now(), creado: new Date().toISOString(), estado: "nuevo", monto_final: null, notas_admin: "", ...p });
      escribir(LS_PEDIDOS, lista);
    },
    async sesion() { return leer(LS_SESION, null); },
    async login(email) { const s = { email: email || "demo@nativa" }; escribir(LS_SESION, s); return s; },
    async logout() { localStorage.removeItem(LS_SESION); },
    async listarPedidos() { return leer(LS_PEDIDOS, []); },
    async actualizarPedido(id, cambios) {
      const lista = leer(LS_PEDIDOS, []);
      const i = lista.findIndex((p) => p.id === id);
      if (i >= 0) { lista[i] = { ...lista[i], ...cambios }; escribir(LS_PEDIDOS, lista); }
    },
    async borrarPedido(id) { escribir(LS_PEDIDOS, leer(LS_PEDIDOS, []).filter((p) => p.id !== id)); },
    async guardarAjustes(clave, datos) {
      const a = leer(LS_AJUSTES, {}); a[clave] = datos; escribir(LS_AJUSTES, a);
    },
  };

  // ---------- Supabase ----------
  const sb = {
    async cargarAjustes() {
      const c = await cliente();
      const { data, error } = await c.from("ajustes").select("clave, datos");
      if (error) throw error;
      return Object.fromEntries((data || []).map((r) => [r.clave, r.datos]));
    },
    async guardarPedido(p) {
      const c = await cliente();
      const { error } = await c.from("pedidos").insert(p);
      if (error) throw error;
    },
    async sesion() {
      const c = await cliente();
      const { data } = await c.auth.getSession();
      return data.session ? { email: data.session.user.email } : null;
    },
    async login(email, password) {
      const c = await cliente();
      const { data, error } = await c.auth.signInWithPassword({ email, password });
      if (error) throw new Error("Email o contraseña incorrectos.");
      return { email: data.user.email };
    },
    async logout() { const c = await cliente(); await c.auth.signOut(); },
    async listarPedidos() {
      const c = await cliente();
      const { data, error } = await c.from("pedidos").select("*").order("creado", { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async actualizarPedido(id, cambios) {
      const c = await cliente();
      const { error } = await c.from("pedidos").update(cambios).eq("id", id);
      if (error) throw error;
    },
    async borrarPedido(id) {
      const c = await cliente();
      const { error } = await c.from("pedidos").delete().eq("id", id);
      if (error) throw error;
    },
    async guardarAjustes(clave, datos) {
      const c = await cliente();
      const { error } = await c.from("ajustes").upsert({ clave, datos, actualizado: new Date().toISOString() });
      if (error) throw error;
    },
  };

  window.NB_DB = { modo: conSupabase ? "supabase" : "demo", ...(conSupabase ? sb : demo) };
})();
