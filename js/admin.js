/* ============================================================
   PANEL ADMINISTRATIVO · Nativa Botánico
   Pedidos recibidos, precios y flores de temporada.
   ============================================================ */
(function () {
  const N = window.NATIVA;
  const DB = window.NB_DB;
  const { precio, escapar } = window.NB;
  const app = () => document.getElementById("app");

  const ESTADOS = [
    { id: "nuevo", nombre: "Nuevo", color: "#ff5a36" },
    { id: "cotizado", nombre: "Cotizado", color: "#b58ae0" },
    { id: "confirmado", nombre: "Confirmado", color: "#2f8f5b" },
    { id: "entregado", nombre: "Entregado", color: "#6f5e6a" },
    { id: "cancelado", nombre: "Cancelado", color: "#b9aab5" },
  ];
  const estadoInfo = (id) => ESTADOS.find((e) => e.id === id) || ESTADOS[0];

  const S = { sesion: null, tab: "pedidos", pedidos: [], filtro: "activos", busqueda: "", abierto: null, cargando: false };

  // ---------- Utilidades ----------
  function toast(msg, error) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "toast visible" + (error ? " error" : "");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.className = "toast"), 2800);
  }
  const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const fechaCorta = (iso) => {
    if (!iso) return "—";
    const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
    return new Date(a, m - 1, d).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
  };
  const haceCuanto = (iso) => {
    const min = Math.round((Date.now() - new Date(iso)) / 60000);
    if (min < 1) return "recién";
    if (min < 60) return `hace ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `hace ${h} h`;
    return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
  };
  // Convierte el teléfono del cliente al formato de WhatsApp (Argentina por defecto)
  function telWA(t) {
    let d = String(t || "").replace(/\D/g, "");
    if (d.startsWith("0")) d = d.slice(1);
    if (d.startsWith("54")) return d.startsWith("549") ? d : "549" + d.slice(2);
    if (d.length === 10) return "549" + d;
    return d;
  }

  // ---------- Login ----------
  function vistaLogin(error) {
    const demo = DB.modo === "demo";
    app().innerHTML = `
      <div class="login">
        <img src="img/logo-nativa.png" alt="Nativa Botánico" class="login-logo">
        <h1>Panel administrativo</h1>
        ${demo ? `<div class="aviso-demo"><b>Modo demo.</b> Supabase todavía no está conectado: los pedidos y precios se guardan solo en este navegador. Sirve para probar.</div>` : ""}
        <form id="form-login" class="login-form">
          ${demo ? "" : `
          <div class="campo"><label for="l-email">Email</label><input id="l-email" type="email" autocomplete="username" required></div>
          <div class="campo"><label for="l-pass">Contraseña</label><input id="l-pass" type="password" autocomplete="current-password" required></div>`}
          ${error ? `<p class="aviso-error visible">${escapar(error)}</p>` : ""}
          <button class="btn btn-primario btn-grande" type="submit">${demo ? "Entrar en modo demo" : "Entrar"}</button>
        </form>
        <a href="index.html" class="volver-sitio">← Ir al sitio</a>
      </div>`;
    document.getElementById("form-login").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const b = ev.target.querySelector("button");
      b.disabled = true; b.textContent = "Entrando…";
      try {
        S.sesion = await DB.login(document.getElementById("l-email")?.value, document.getElementById("l-pass")?.value);
        await iniciarPanel();
      } catch (e) {
        vistaLogin(e.message || "No se pudo entrar.");
      }
    });
  }

  // ---------- Estructura del panel ----------
  function marco(contenido) {
    const nuevos = S.pedidos.filter((p) => p.estado === "nuevo").length;
    return `
      <header class="admin-header">
        <div class="admin-header-in">
          <a href="admin.html" class="logo"><img src="img/logo-nativa.png" alt="Nativa Botánico" class="logo-img"></a>
          <nav class="admin-tabs" role="tablist">
            <button role="tab" data-tab="pedidos" aria-selected="${S.tab === "pedidos"}">Pedidos${nuevos ? ` <span class="badge">${nuevos}</span>` : ""}</button>
            <button role="tab" data-tab="precios" aria-selected="${S.tab === "precios"}">Catálogo</button>
            <button role="tab" data-tab="temporada" aria-selected="${S.tab === "temporada"}">Temporada</button>
          </nav>
          <div class="admin-user">
            <span>${escapar(S.sesion?.email || "")}</span>
            <button class="btn btn-texto btn-chico" data-accion="salir">Salir</button>
          </div>
        </div>
        ${DB.modo === "demo" ? `<div class="franja-demo">Modo demo: los datos se guardan solo en este navegador. Conectá Supabase para usarlo de verdad.</div>` : ""}
      </header>
      <main class="admin-main">${contenido}</main>`;
  }

  function render() {
    const vistas = { pedidos: vistaPedidos, precios: vistaPrecios, temporada: vistaTemporada };
    app().innerHTML = marco(vistas[S.tab]());
  }

  // ---------- PEDIDOS ----------
  function pedidosFiltrados() {
    const q = S.busqueda.trim().toLowerCase();
    return S.pedidos.filter((p) => {
      if (S.filtro === "activos" && ["entregado", "cancelado"].includes(p.estado)) return false;
      if (!["activos", "todos"].includes(S.filtro) && p.estado !== S.filtro) return false;
      if (!q) return true;
      return [p.codigo, p.cliente_nombre, p.cliente_tel, p.ocasion].join(" ").toLowerCase().includes(q);
    });
  }

  function vistaPedidos() {
    const hoy = hoyISO();
    const manana = new Date(Date.now() + 864e5); manana.setMinutes(manana.getMinutes() - manana.getTimezoneOffset());
    const mananaISO = manana.toISOString().slice(0, 10);
    const activos = S.pedidos.filter((p) => !["entregado", "cancelado"].includes(p.estado));
    const stats = [
      ["Nuevos sin responder", S.pedidos.filter((p) => p.estado === "nuevo").length, "nuevo"],
      ["Para hoy", activos.filter((p) => p.fecha_entrega === hoy).length, null],
      ["Para mañana", activos.filter((p) => p.fecha_entrega === mananaISO).length, null],
      ["Confirmados", S.pedidos.filter((p) => p.estado === "confirmado").length, "confirmado"],
    ];
    const lista = pedidosFiltrados();
    const filtros = [["activos", "Activos"], ["todos", "Todos"], ...ESTADOS.map((e) => [e.id, e.nombre])];

    return `
      <div class="admin-titulo">
        <h1>Pedidos</h1>
        <button class="btn btn-borde btn-chico" data-accion="refrescar">${S.cargando ? "Actualizando…" : "↻ Actualizar"}</button>
      </div>
      <div class="stats">
        ${stats.map(([t, n, f]) => `<button class="stat" ${f ? `data-filtro="${f}"` : "disabled"}><strong>${n}</strong><span>${t}</span></button>`).join("")}
      </div>
      <div class="barra-filtros">
        <div class="chips">
          ${filtros.map(([id, t]) => `<button class="chip" data-filtro="${id}" aria-pressed="${S.filtro === id}">${t}</button>`).join("")}
        </div>
        <input type="search" id="buscar" placeholder="Buscar por código, nombre o teléfono" value="${escapar(S.busqueda)}">
      </div>
      <div class="lista-pedidos">
        ${lista.length ? lista.map(filaPedido).join("") : `<div class="vacio">
          <p><b>No hay pedidos ${S.filtro === "todos" ? "todavía" : "con este filtro"}.</b></p>
          <p class="muted">Cuando alguien complete el presupuestador en la web, aparece acá.</p></div>`}
      </div>`;
  }

  function filaPedido(p) {
    const e = estadoInfo(p.estado);
    const abierto = S.abierto === p.id;
    const hoy = hoyISO();
    const urgente = p.fecha_entrega && p.fecha_entrega <= hoy && !["entregado", "cancelado"].includes(p.estado);
    return `
      <article class="pedido ${abierto ? "abierto" : ""}" data-id="${p.id}">
        <button class="pedido-fila" data-abrir="${p.id}" aria-expanded="${abierto}">
          <span class="estado-pill" style="--c:${e.color}">${e.nombre}</span>
          <span class="pedido-cliente"><b>${escapar(p.cliente_nombre)}</b><small>${escapar(p.codigo)} · ${haceCuanto(p.creado)}</small></span>
          <span class="pedido-ocasion">${p.es_evento ? "💍 " : ""}${escapar(p.ocasion || "")}</span>
          <span class="pedido-fecha ${urgente ? "urgente" : ""}">📅 ${fechaCorta(p.fecha_entrega)}</span>
          <span class="pedido-monto">${p.monto_final != null ? `<b>${precio(p.monto_final)}</b>` : p.total_estimado != null ? `<small>est.</small> ${precio(p.total_estimado)}` : "<small>A presupuestar</small>"}</span>
          <span class="chev" aria-hidden="true">${abierto ? "▴" : "▾"}</span>
        </button>
        ${abierto ? detallePedido(p) : ""}
      </article>`;
  }

  function detallePedido(p) {
    const sec = p.detalle?.secciones || {};
    const flores = p.detalle?.flores || [];
    return `
      <div class="pedido-detalle">
        <div class="pd-col">
          ${Object.entries(sec).map(([titulo, lineas]) => `
            <div class="pd-bloque"><h4>${escapar(titulo)}</h4>
              <ul>${(lineas || []).map(([k, v]) => `<li><span>${escapar(k)}</span><b>${escapar(v)}</b></li>`).join("")}</ul>
            </div>`).join("")}
          ${flores.length ? `<div class="pd-bloque"><h4>Flores</h4>
            <div class="grilla-flores chica">${flores.map((n) => `<div class="tarjeta-flor estatica"><span class="tf-img">${NB.florSVG(n)}</span><span class="tf-nombre">${escapar(n)}</span></div>`).join("")}</div></div>` : ""}
        </div>
        <div class="pd-col pd-acciones">
          <div class="campo"><label>Estado</label>
            <select data-campo-pedido="estado">${ESTADOS.map((e) => `<option value="${e.id}" ${p.estado === e.id ? "selected" : ""}>${e.nombre}</option>`).join("")}</select>
          </div>
          <div class="campo"><label>Precio final del presupuesto</label>
            <input type="number" min="0" step="100" data-campo-pedido="monto_final" value="${p.monto_final ?? ""}" placeholder="${p.total_estimado ? "Estimado web: " + Math.round(p.total_estimado) : "Ej: 45000 (envío incluido)"}">
          </div>
          <div class="campo"><label>Notas internas</label>
            <textarea data-campo-pedido="notas_admin" placeholder="Ej: cambiar girasoles por gerberas, pagó seña…">${escapar(p.notas_admin || "")}</textarea>
          </div>
          <button class="btn btn-primario" data-accion="guardar-pedido">Guardar cambios</button>
          <button class="btn btn-wa" data-accion="enviar-presupuesto">Enviar presupuesto por WhatsApp</button>
          <a class="btn btn-borde" href="https://wa.me/${telWA(p.cliente_tel)}" target="_blank" rel="noopener">Abrir chat con ${escapar(p.cliente_nombre.split(" ")[0])}</a>
          <div class="pd-mini">
            <button class="btn btn-texto btn-chico" data-accion="copiar">Copiar pedido</button>
            <button class="btn btn-texto btn-chico peligro" data-accion="borrar">Eliminar</button>
          </div>
        </div>
      </div>`;
  }

  function leerFormPedido(art) {
    const v = (c) => art.querySelector(`[data-campo-pedido="${c}"]`).value;
    const monto = v("monto_final");
    return { estado: v("estado"), monto_final: monto === "" ? null : Number(monto), notas_admin: v("notas_admin") };
  }

  async function cargarPedidos(silencioso) {
    S.cargando = true;
    if (!silencioso && S.tab === "pedidos") render();
    try {
      S.pedidos = await DB.listarPedidos();
    } catch (e) {
      toast("No se pudieron cargar los pedidos: " + (e.message || e), true);
    }
    S.cargando = false;
    if (S.tab === "pedidos") render();
  }

  // ---------- PRECIOS ----------
  const filaNum = (grupo, id, etiqueta, valor, extra = "", placeholder = "") => `
    <label class="fila-precio">
      <span>${etiqueta}</span>
      <span class="input-precio"><i>$</i><input type="number" min="0" step="100" data-grupo="${grupo}" data-id="${escapar(id)}" value="${valor ?? ""}" placeholder="${placeholder}"></span>
      ${extra}
    </label>`;

  function vistaPrecios() {
    const mp = N.mostrarPrecios === true;
    return `
      <div id="catalogo-admin" class="${mp ? "" : "sin-precios"}">
      <div class="admin-titulo"><h1>Catálogo</h1>
        <button class="btn btn-acento" data-accion="guardar-precios">Guardar cambios</button></div>

      <section class="panel interruptor">
        <label class="switch-fila">
          <input type="checkbox" id="mostrar-precios" ${mp ? "checked" : ""}>
          <span class="switch" aria-hidden="true"></span>
          <span><b>Mostrar precios en la web</b>
            <small>Apagado: los clientes solo piden presupuesto y vos les pasás el precio por WhatsApp. Encendido: ven precios orientativos “desde $”.</small></span>
        </label>
      </section>

      <section class="panel">
        <h2>Ramos del catálogo</h2>
        <p class="muted" style="font-size:.85rem;margin-top:-.4rem">Cada ramo lleva 3 variedades; en Grande se suman hasta 2 más (máx. 5).</p>
        <div class="tabla-precios">
          ${N.productos.map((p) => filaNum("productos", p.id,
            `<b>${escapar(p.nombre)}</b><small>${escapar((p.flores || []).join(" · "))}${p.floresGrande?.length ? ` <em class="mas-grande">Grande: + ${escapar(p.floresGrande.join(", "))}</em>` : ""}</small>`, p.desde,
            `<label class="activo"><input type="checkbox" data-grupo="activos" data-id="${escapar(p.id)}" ${p.oculto ? "" : "checked"}> Visible</label>`)).join("")}
        </div>
      </section>

      <div class="dos-col solo-precios">
        <section class="panel">
          <h2>Armá tu ramo</h2>
          ${filaNum("armado", "base", "<b>Precio base</b><small>Ramo chico a medida</small>", N.armado.base)}
          <h2 style="margin-top:1.6rem">Tamaños</h2>
          <div class="tabla-precios">
            ${N.tamanos.map((t) => `<label class="fila-precio"><span><b>${escapar(t.nombre)}</b><small>Multiplica el precio del chico</small></span>
              <span class="input-precio"><i>×</i><input type="number" min="0.5" step="0.05" data-grupo="tamanos" data-id="${t.id}" value="${t.factor}" ${t.id === "S" ? "readonly" : ""}></span></label>`).join("")}
          </div>
        </section>
        <section class="panel">
          <h2>Extras</h2>
          <div class="tabla-precios">${N.extras.map((x) => filaNum("extras", x.id, `<b>${escapar(x.nombre)}</b>`, x.precio)).join("")}</div>
          <h2 style="margin-top:1.6rem">Envíos</h2>
          <div class="tabla-precios">${N.zonas.map((z) => filaNum("zonas", z.id, `<b>${escapar(z.nombre)}</b>`, z.precio, "", "a cotizar")).join("")}</div>
          <p class="muted" style="font-size:.8rem">Dejá un envío vacío para que figure “a cotizar”.</p>
        </section>
      </div>
      </div>`;
  }

  async function guardarPrecios() {
    const cont = app();
    const val = (g) => Object.fromEntries([...cont.querySelectorAll(`input[data-grupo="${g}"]`)].map((i) => [i.dataset.id, i.value === "" ? null : Number(i.value)]));
    const datos = {
      mostrar: document.getElementById("mostrar-precios").checked,
      productos: val("productos"),
      activos: Object.fromEntries([...cont.querySelectorAll('input[data-grupo="activos"]')].map((i) => [i.dataset.id, i.checked])),
      armadoBase: val("armado").base,
      tamanos: val("tamanos"),
      extras: val("extras"),
      zonas: val("zonas"),
    };
    const faltan = Object.entries(datos.productos).filter(([, v]) => v == null || v <= 0);
    if (datos.mostrar && faltan.length) return toast("Para mostrar precios, completá el precio de todos los ramos.", true);
    try {
      await DB.guardarAjustes("precios", datos);
      NB.aplicarAjustes({ precios: datos });
      toast("✓ Catálogo guardado");
    } catch (e) {
      toast("No se pudo guardar: " + (e.message || e), true);
    }
  }

  // ---------- TEMPORADA ----------
  function vistaTemporada() {
    const disp = N.temporada.flores.filter((f) => f.disponible !== false).length;
    return `
      <div class="admin-titulo"><h1>Flores de temporada</h1>
        <button class="btn btn-acento" data-accion="guardar-temporada">Guardar temporada</button></div>
      <p class="muted">Marcá las flores que conseguiste en el mercado. Las que apagues desaparecen de la web y del “Armá tu ramo”.</p>
      <section class="panel">
        <div class="fila-temporada">
          <div class="campo"><label for="t-mes">Temporada (se muestra en la web)</label>
            <input id="t-mes" value="${escapar(N.temporada.actualizado)}" placeholder="Ej: Enero 2027"></div>
          <div class="acciones-temp">
            <span class="muted"><b id="t-cuenta">${disp}</b> de ${N.temporada.flores.length} disponibles</span>
            <button class="btn btn-texto btn-chico" data-accion="todas">Marcar todas</button>
            <button class="btn btn-texto btn-chico" data-accion="ninguna">Ninguna</button>
          </div>
        </div>
        <div class="grilla-flores" id="t-flores">
          ${N.temporada.flores.map((f) => `<button type="button" class="tarjeta-flor" data-flor-temp="${escapar(f.nombre)}" aria-pressed="${f.disponible !== false}">
            <span class="tf-img">${NB.florSVG(f.nombre)}</span><span class="tf-nombre">${escapar(f.nombre)}</span></button>`).join("")}
        </div>
        <p class="muted" style="font-size:.8rem;margin-top:1rem">¿Llegó una flor nueva que no está en la lista? Pedímela y la agrego con su dibujo o foto.</p>
      </section>`;
  }

  async function guardarTemporada() {
    const datos = {
      actualizado: document.getElementById("t-mes").value.trim() || N.temporada.actualizado,
      disponibles: Object.fromEntries([...document.querySelectorAll("[data-flor-temp]")].map((b) => [b.dataset.florTemp, b.getAttribute("aria-pressed") === "true"])),
    };
    try {
      await DB.guardarAjustes("temporada", datos);
      NB.aplicarAjustes({ temporada: datos });
      toast("✓ Temporada guardada");
    } catch (e) {
      toast("No se pudo guardar: " + (e.message || e), true);
    }
  }

  // ---------- Eventos ----------
  function conectar() {
    app().addEventListener("click", async (ev) => {
      const b = ev.target.closest("button, [data-abrir]");
      if (!b) return;
      const d = b.dataset;
      if (d.tab) { S.tab = d.tab; render(); if (d.tab === "pedidos") cargarPedidos(true); return; }
      if (d.filtro) { S.filtro = d.filtro; S.abierto = null; render(); return; }
      if (d.abrir) { const id = isNaN(d.abrir) ? d.abrir : Number(d.abrir); S.abierto = S.abierto === id ? null : id; render(); return; }
      if (d.florTemp) {
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
        document.getElementById("t-cuenta").textContent = document.querySelectorAll('[data-flor-temp][aria-pressed="true"]').length;
        return;
      }
      const art = b.closest(".pedido");
      const ped = art && S.pedidos.find((p) => String(p.id) === art.dataset.id);
      switch (d.accion) {
        case "salir": await DB.logout(); S.sesion = null; vistaLogin(); break;
        case "refrescar": cargarPedidos(); break;
        case "guardar-precios": guardarPrecios(); break;
        case "guardar-temporada": guardarTemporada(); break;
        case "todas": case "ninguna":
          document.querySelectorAll("[data-flor-temp]").forEach((x) => x.setAttribute("aria-pressed", d.accion === "todas"));
          document.getElementById("t-cuenta").textContent = d.accion === "todas" ? N.temporada.flores.length : 0;
          break;
        case "guardar-pedido": {
          const cambios = leerFormPedido(art);
          try { await DB.actualizarPedido(ped.id, cambios); Object.assign(ped, cambios); toast("✓ Pedido actualizado"); render(); }
          catch (e) { toast("No se pudo guardar: " + (e.message || e), true); }
          break;
        }
        case "enviar-presupuesto": {
          const cambios = leerFormPedido(art);
          if (cambios.monto_final == null) return toast("Primero cargá el precio final.", true);
          const nombre = ped.cliente_nombre.split(" ")[0];
          const fecha = ped.fecha_entrega ? ` para el ${fechaCorta(ped.fecha_entrega)}` : "";
          const txt = `¡Hola ${nombre}! 🌿 Te escribimos de ${N.negocio.nombre} por tu pedido *${ped.codigo}*${fecha}.\n\nEl presupuesto final es de *${precio(cambios.monto_final)}*.\n\n¿Te lo confirmamos? Si te parece bien, te enviamos el link de pago. ¡Gracias por elegirnos! 💐`;
          window.open(`https://wa.me/${telWA(ped.cliente_tel)}?text=${encodeURIComponent(txt)}`, "_blank", "noopener");
          if (cambios.estado === "nuevo") cambios.estado = "cotizado";
          try { await DB.actualizarPedido(ped.id, cambios); Object.assign(ped, cambios); render(); toast("✓ Presupuesto enviado y pedido marcado como cotizado"); }
          catch (e) { toast("Se abrió WhatsApp, pero no se pudo guardar: " + (e.message || e), true); }
          break;
        }
        case "copiar":
          try { await navigator.clipboard.writeText(ped.mensaje || ""); toast("✓ Pedido copiado"); } catch (_) { toast("No se pudo copiar", true); }
          break;
        case "borrar":
          if (!confirm(`¿Eliminar el pedido ${ped.codigo} de ${ped.cliente_nombre}? No se puede deshacer.`)) return;
          try { await DB.borrarPedido(ped.id); S.pedidos = S.pedidos.filter((p) => p !== ped); render(); toast("Pedido eliminado"); }
          catch (e) { toast("No se pudo eliminar: " + (e.message || e), true); }
          break;
      }
    });
    app().addEventListener("change", (ev) => {
      if (ev.target.id === "mostrar-precios") document.getElementById("catalogo-admin").classList.toggle("sin-precios", !ev.target.checked);
    });
    app().addEventListener("input", (ev) => {
      if (ev.target.id === "buscar") {
        S.busqueda = ev.target.value;
        const pos = ev.target.selectionStart;
        render();
        const i = document.getElementById("buscar"); i.focus(); i.setSelectionRange(pos, pos);
      }
    });
  }

  async function iniciarPanel() {
    render();
    await cargarPedidos(true);
    // refresca cada 60 s mientras la pestaña está abierta
    clearInterval(iniciarPanel._t);
    iniciarPanel._t = setInterval(() => { if (S.tab === "pedidos" && !S.abierto && !document.hidden) cargarPedidos(true); }, 60000);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await NB.listo;
    conectar();
    try { S.sesion = await DB.sesion(); } catch (_) { S.sesion = null; }
    if (S.sesion) iniciarPanel(); else vistaLogin();
  });
})();
