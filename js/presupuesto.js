/* ============================================================
   PRESUPUESTADOR PASO A PASO
   Funciona como un checkout, pero termina enviando el pedido
   completo por WhatsApp para que lo presupuestes.
   ============================================================ */
(function () {
  const N = window.NATIVA;
  const { precio, escapar, ramoSVG, imagenProducto, linkWhatsApp } = window.NB;
  const CLAVE = "nb-presupuesto-v1";

  // ---------- Estado ----------
  const inicial = () => ({
    paso: 0,
    ocasion: null,
    modo: "catalogo",
    producto: null,
    tamano: "M",
    estilo: null,
    paleta: null,
    flores: [],
    extras: [],
    tarjeta: "",
    sinTarjeta: false,
    entrega: { tipo: "envio", fecha: "", franja: "", zona: "", direccion: "", indicaciones: "" },
    comprador: { nombre: "", tel: "", email: "" },
    destinatario: { nombre: "", tel: "" },
    anonimo: false,
    notas: "",
    evento: { tipo: "", fecha: "", lugar: "", invitados: "", items: [], paleta: null, presupuesto: "", notas: "" },
    acepta: false,
  });

  let E = cargar();
  let codigoEnviado = null;
  let errores = {};

  function cargar() {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE));
      if (g && typeof g === "object") return Object.assign(inicial(), g);
    } catch (_) {}
    return inicial();
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (_) {}
  }

  function get(ruta) { return ruta.split(".").reduce((o, k) => (o == null ? o : o[k]), E); }
  function set(ruta, v) {
    const ks = ruta.split(".");
    const ult = ks.pop();
    const obj = ks.reduce((o, k) => o[k], E);
    obj[ult] = v;
  }

  // ---------- Datos derivados ----------
  const ocasionSel = () => N.ocasiones.find((o) => o.id === E.ocasion);
  const esEvento = () => !!(ocasionSel() && ocasionSel().evento);
  const productoSel = () => N.productos.find((p) => p.id === E.producto);
  const tamanoSel = () => N.tamanos.find((t) => t.id === E.tamano) || N.tamanos[0];
  const paletaSel = () => N.armado.paletas.find((p) => p.id === E.paleta);
  const estiloSel = () => N.armado.estilos.find((s) => s.id === E.estilo);
  const zonaSel = () => N.zonas.find((z) => z.id === E.entrega.zona);
  const floresDisponibles = () => N.temporada.flores.filter((f) => f.disponible !== false);

  // ¿Se muestran precios en la web? (config.js o panel admin → Catálogo)
  const VP = () => N.mostrarPrecios === true;
  const MAX = () => N.maxFlores || 3;
  const MAX_G = () => N.maxFloresGrande || 5;
  const GRANDE = () => N.tamanos[N.tamanos.length - 1].id;
  // Flores del ramo de catálogo según el tamaño (Grande suma "floresGrande")
  const floresProducto = (p) => (p ? (E.tamano === GRANDE() ? [...(p.flores || []), ...(p.floresGrande || [])] : p.flores || []) : []);
  // Con más de 3 variedades elegidas, el ramo armado es Grande sí o sí
  const forzarGrande = () => E.modo === "armado" && E.flores.length > MAX();

  const ITEMS_EVENTO = [
    "Ramo de novia", "Ramitos / boutonnieres", "Centros de mesa", "Ambientación de ceremonia",
    "Arco o instalación floral", "Mesa principal", "Arreglos corporativos", "Decoración de torta",
  ];
  const TIPOS_EVENTO = ["Boda", "Civil", "Cumpleaños / fiesta", "Corporativo", "Bautismo / comunión", "Otro"];

  function pasos() {
    return esEvento()
      ? [
          { id: "ocasion", nombre: "Ocasión" },
          { id: "evento", nombre: "Tu evento" },
          { id: "datos", nombre: "Tus datos" },
          { id: "revision", nombre: "Revisión" },
        ]
      : [
          { id: "ocasion", nombre: "Ocasión" },
          { id: "diseno", nombre: "Diseño" },
          { id: "extras", nombre: "Extras y tarjeta" },
          { id: "entrega", nombre: "Entrega" },
          { id: "datos", nombre: "Tus datos" },
          { id: "revision", nombre: "Revisión" },
        ];
  }

  function calcular() {
    if (esEvento()) return { base: null, extras: 0, envio: 0, total: null, aCotizar: true };
    let base = null;
    const f = tamanoSel().factor;
    if (E.modo === "catalogo" && productoSel()) base = productoSel().desde * f;
    if (E.modo === "armado" && (E.estilo || E.paleta)) base = N.armado.base * f;
    const extras = E.extras.reduce((s, id) => s + (N.extras.find((x) => x.id === id)?.precio || 0), 0);
    let envio = 0, envioACotizar = false;
    if (E.entrega.tipo === "envio" && zonaSel()) {
      if (zonaSel().precio == null) envioACotizar = true;
      else envio = zonaSel().precio;
    }
    const total = base == null || !VP() ? null : base + extras + envio;
    return { base, extras, envio, envioACotizar, total };
  }

  function rango(total) {
    const r = N.rangoPresupuesto;
    return `${precio(total * (1 - r))} – ${precio(total * (1 + r))}`;
  }

  // ---------- Validación ----------
  const hoyISO = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };
  const telValido = (t) => (t || "").replace(/\D/g, "").length >= 8;
  const emailValido = (m) => !m || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);

  function validar(id) {
    const e = {};
    if (id === "ocasion" && !E.ocasion) e._ = "Elegí una ocasión para continuar.";
    if (id === "diseno") {
      if (E.modo === "catalogo" && !E.producto) e._ = "Elegí un diseño del catálogo o pasá a “Armá tu ramo”.";
      if (E.modo === "armado") {
        if (!E.estilo) e._ = "Elegí un estilo para tu ramo.";
        else if (!E.paleta) e._ = "Elegí una paleta de colores.";
      }
    }
    if (id === "extras" && !E.sinTarjeta && E.tarjeta.length > 250) e.tarjeta = "Máximo 250 caracteres.";
    if (id === "entrega") {
      if (!E.entrega.fecha) e["entrega.fecha"] = "Elegí una fecha.";
      else if (E.entrega.fecha < hoyISO()) e["entrega.fecha"] = "La fecha no puede ser anterior a hoy.";
      if (!E.entrega.franja) e["entrega.franja"] = "Elegí un horario.";
      if (E.entrega.tipo === "envio") {
        if (!E.entrega.zona) e["entrega.zona"] = "Elegí la zona de entrega.";
        if (E.entrega.direccion.trim().length < 5) e["entrega.direccion"] = "Ingresá la dirección completa.";
      }
    }
    if (id === "evento") {
      if (!E.evento.tipo) e["evento.tipo"] = "Elegí el tipo de evento.";
      if (!E.evento.fecha) e["evento.fecha"] = "Indicá la fecha del evento.";
      else if (E.evento.fecha < hoyISO()) e["evento.fecha"] = "La fecha no puede ser anterior a hoy.";
      if (!E.evento.lugar.trim()) e["evento.lugar"] = "Indicá la ciudad o el salón.";
      if (!E.evento.items.length) e._ = "Elegí al menos una cosa que necesites para el evento.";
    }
    if (id === "datos") {
      if (E.comprador.nombre.trim().length < 2) e["comprador.nombre"] = "Ingresá tu nombre.";
      if (!telValido(E.comprador.tel)) e["comprador.tel"] = "Ingresá un WhatsApp válido (con código de área).";
      if (!emailValido(E.comprador.email)) e["comprador.email"] = "El email no parece válido.";
      if (!esEvento() && E.entrega.tipo === "envio") {
        if (E.destinatario.nombre.trim().length < 2) e["destinatario.nombre"] = "¿Quién recibe las flores?";
        if (!telValido(E.destinatario.tel)) e["destinatario.tel"] = "Necesitamos un teléfono para coordinar la entrega.";
      }
    }
    if (id === "revision" && !E.acepta) e._ = "Confirmá que leíste cómo sigue el presupuesto.";
    return e;
  }

  // ---------- Componentes de formulario ----------
  function campo({ ruta, label, tipo = "text", opcional, ayuda, ancho, attrs = "", opciones }) {
    const v = get(ruta) ?? "";
    const err = errores[ruta];
    let control;
    if (tipo === "select") {
      control = `<select id="f-${ruta}" data-bind="${ruta}" ${attrs}>
        <option value="">Elegí una opción</option>
        ${opciones.map((o) => `<option value="${escapar(o.v)}" ${String(v) === String(o.v) ? "selected" : ""}>${escapar(o.t)}</option>`).join("")}
      </select>`;
    } else if (tipo === "textarea") {
      control = `<textarea id="f-${ruta}" data-bind="${ruta}" ${attrs}>${escapar(v)}</textarea>`;
    } else {
      control = `<input id="f-${ruta}" type="${tipo}" data-bind="${ruta}" value="${escapar(v)}" ${attrs}>`;
    }
    return `<div class="campo ${ancho ? "ancho" : ""} ${err ? "invalido" : ""}" data-campo="${ruta}">
      <label for="f-${ruta}">${label}${opcional ? ' <span class="opc">(opcional)</span>' : ""}</label>
      ${control}
      ${ayuda ? `<span class="ayuda">${ayuda}</span>` : ""}
      <span class="err">${err ? escapar(err) : ""}</span>
    </div>`;
  }

  // Panel "Este ramo lleva…" con la ilustración de cada flor del ramo elegido
  function floresDelRamo() {
    const p = productoSel();
    if (!p || !p.flores?.length) return "";
    const grande = E.tamano === GRANDE();
    const extra = p.floresGrande || [];
    const tarjeta = (n, plus) => `<div class="tarjeta-flor estatica">${plus ? '<span class="tf-plus">+ Grande</span>' : ""}<span class="tf-img">${NB.florSVG(n)}</span><span class="tf-nombre">${escapar(n)}</span></div>`;
    return `<div class="ramo-lleva" id="ramo-lleva">
        <h3 class="subtitulo" style="margin-top:0">🌸 El ${escapar(p.nombre)}${grande ? " Grande" : ""} lleva</h3>
        <div class="grilla-flores chica">
          ${p.flores.map((n) => tarjeta(n)).join("")}
          ${grande ? extra.map((n) => tarjeta(n, true)).join("") : ""}
        </div>
        ${!grande && extra.length ? `<p class="aviso-info" style="margin:.9rem 0 0">💐 En tamaño <b>Grande</b> se suma${extra.length > 1 ? "n" : ""}: <b>${escapar(extra.join(" y "))}</b>.</p>` : ""}
        <p class="muted" style="font-size:.82rem;margin:.8rem 0 0">Algún reemplazo puede variar según lo que llegue fresco ese día.</p>
      </div>`;
  }

  const opcion = (accion, valor, sel, inner, extra = "") =>
    `<button type="button" class="opcion" data-${accion}="${escapar(valor)}" aria-pressed="${sel}" ${extra}>${inner}</button>`;

  // ---------- Pasos ----------
  const vistas = {
    ocasion() {
      const p = productoSel();
      return `<h2>¿Para qué ocasión es?</h2>
        <p class="muted">Así adaptamos el diseño, el envoltorio y la tarjeta.</p>
        ${p && E.modo === "catalogo" ? `<div class="aviso-info" style="margin:-.6rem 0 1.4rem">Elegiste <b>${escapar(p.nombre)}</b>. Ahora contanos la ocasión.</div>` : ""}
        <div class="opciones">
          ${N.ocasiones.map((o) => opcion("ocasion", o.id, E.ocasion === o.id,
            `<span class="icono" aria-hidden="true">${o.icono}</span><strong>${escapar(o.nombre)}</strong>${o.evento ? "<small>Cotización a medida</small>" : ""}`)).join("")}
        </div>`;
    },

    diseno() {
      const cat = E.modo === "catalogo";
      const tamanos = `<h3 class="subtitulo">Tamaño</h3>
        <div class="segmentado">
          ${N.tamanos.map((t) => {
            const esG = t.id === GRANDE();
            const bloqueado = forzarGrande() && !esG;
            const det = VP()
              ? (cat && productoSel() ? precio(productoSel().desde * t.factor) : !cat ? precio(N.armado.base * t.factor) : "&nbsp;")
              : esG ? `Hasta ${MAX_G()} variedades` : `Hasta ${MAX()} variedades`;
            return opcion("tamano", t.id, E.tamano === t.id, `<strong>${escapar(t.nombre)}</strong><small>${det}</small>`,
              bloqueado ? 'disabled title="Con más de 3 variedades el ramo es Grande"' : "");
          }).join("")}
        </div>
        ${forzarGrande() ? `<p class="aviso-info">💐 Elegiste ${E.flores.length} variedades: tu ramo pasa a ser <b>Grande</b>.</p>` : ""}`;

      const catalogo = `<div class="catalogo-mini">
          ${N.productos.filter((p) => !p.oculto).map((p) => opcion("producto", p.id, E.producto === p.id,
            `<div class="mini-img">${imagenProducto(p)}</div><strong>${escapar(p.nombre)}</strong>${p.flores ? `<small>${escapar(p.flores.join(" · "))}</small>` : ""}${VP() ? `<small><b>desde ${precio(p.desde)}</b></small>` : ""}`)).join("")}
        </div>`;

      const armado = `
        <h3 class="subtitulo" style="margin-top:0">1. Estilo</h3>
        <div class="opciones">
          ${N.armado.estilos.map((s) => opcion("estilo", s.id, E.estilo === s.id,
            `<strong>${escapar(s.nombre)}</strong><small>${escapar(s.detalle)}</small>`)).join("")}
        </div>
        <h3 class="subtitulo">2. Paleta de colores</h3>
        <div class="opciones">
          ${N.armado.paletas.map((p) => opcion("paleta", p.id, E.paleta === p.id,
            `<span class="paleta-colores">${p.colores.map((c) => `<i style="background:${c}"></i>`).join("")}</span><strong>${escapar(p.nombre)}</strong>`)).join("")}
        </div>
        <h3 class="subtitulo">3. Elegí tus flores <span class="muted" style="font-weight:400">(opcional)</span></h3>
        <p class="muted" style="font-size:.85rem;margin-top:-.4rem">Flores de temporada · ${escapar(N.temporada.actualizado)}. Elegí <b>hasta ${MAX()} variedades</b>; con 4 o 5 tu ramo pasa a ser <b>Grande</b> (máximo ${MAX_G()}).</p>
        <div class="contador-flores" aria-live="polite">
          ${Array.from({ length: MAX_G() }, (_, i) => `<i class="${i < E.flores.length ? "lleno" : ""} ${i >= MAX() ? "g" : ""}"></i>`).join("")}
          <span>${E.flores.length} de ${MAX_G()}${E.flores.length >= MAX_G() ? " · llegaste al máximo" : ""}</span>
        </div>
        <div class="grilla-flores">
          ${floresDisponibles().map((f) => {
            const sel = E.flores.includes(f.nombre);
            const lleno = !sel && E.flores.length >= MAX_G();
            return `<button type="button" class="tarjeta-flor" data-flor="${escapar(f.nombre)}" aria-pressed="${sel}" ${lleno ? "disabled" : ""}>
              <span class="tf-img">${NB.florSVG(f.nombre)}</span><span class="tf-nombre">${escapar(f.nombre)}</span>
            </button>`;
          }).join("")}
        </div>`;

      return `<h2>Elegí tu diseño</h2>
        <p class="muted">Elegí un ramo del catálogo o diseñá uno a tu gusto.</p>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" data-modo="catalogo" aria-selected="${cat}">Del catálogo</button>
          <button type="button" role="tab" data-modo="armado" aria-selected="${!cat}">Armá tu ramo</button>
        </div>
        ${cat ? catalogo + floresDelRamo() : armado}
        ${tamanos}`;
    },

    extras() {
      const largo = E.tarjeta.length;
      return `<h2>Extras y tarjeta</h2>
        <p class="muted">Sumá un detalle y escribí el mensaje que va en la tarjeta.</p>
        <div class="lista-extras">
          ${N.extras.map((x) => `<label class="extra">
              <input type="checkbox" data-extra="${escapar(x.id)}" ${E.extras.includes(x.id) ? "checked" : ""}>
              <span>${escapar(x.nombre)}</span>${VP() ? `<em>+ ${precio(x.precio)}</em>` : ""}
            </label>`).join("")}
        </div>
        <div class="bloque-form">
          <h3 class="subtitulo">Mensaje para la tarjeta</h3>
          <label class="extra" style="margin-bottom:.8rem">
            <input type="checkbox" data-bind-check="sinTarjeta" ${E.sinTarjeta ? "checked" : ""}>
            <span>Sin tarjeta</span>
          </label>
          ${E.sinTarjeta ? "" : `
            ${campo({ ruta: "tarjeta", label: "Tu mensaje", tipo: "textarea", ancho: true, opcional: true,
              attrs: 'maxlength="250" placeholder="Ej: ¡Feliz cumple, Sofi! Que este año florezca todo lo lindo. Te quiero, Juli"' })}
            <div class="contador"><span id="contador">${largo}</span>/250</div>
            <label class="extra" style="margin-top:.6rem">
              <input type="checkbox" data-bind-check="anonimo" ${E.anonimo ? "checked" : ""}>
              <span>Enviar como anónimo (no firmamos la tarjeta)</span>
            </label>`}
        </div>`;
    },

    entrega() {
      const envio = E.entrega.tipo === "envio";
      return `<h2>¿Cómo y cuándo lo entregamos?</h2>
        <p class="muted">Armamos cada ramo el mismo día de la entrega.</p>
        <div class="segmentado" style="margin-bottom:1.4rem">
          ${opcion("tipo", "envio", envio, `<span class="icono">🚲</span><strong>Envío a domicilio</strong>`)}
          ${opcion("tipo", "retiro", !envio, `<span class="icono">🏡</span><strong>Retiro</strong><small>${escapar(N.negocio.retiro || N.negocio.direccion)}</small>`)}
        </div>
        <div class="campos">
          ${campo({ ruta: "entrega.fecha", label: "Fecha", tipo: "date", attrs: `min="${hoyISO()}"` })}
          ${campo({ ruta: "entrega.franja", label: "Horario", tipo: "select", opciones: N.franjas.map((f) => ({ v: f, t: f })) })}
          ${envio ? `
            ${campo({ ruta: "entrega.zona", label: "Zona de entrega", tipo: "select", ancho: true,
              opciones: N.zonas.map((z) => ({ v: z.id, t: `${z.nombre}${VP() && z.precio != null ? " · " + precio(z.precio) : ""}` })),
              ayuda: VP() ? "" : "El costo de envío te lo pasamos junto con el presupuesto." })}
            ${campo({ ruta: "entrega.direccion", label: "Dirección", ancho: true, attrs: 'autocomplete="street-address" placeholder="Calle, número, piso/depto, localidad"' })}
            ${campo({ ruta: "entrega.indicaciones", label: "Indicaciones para el repartidor", tipo: "textarea", ancho: true, opcional: true,
              attrs: 'placeholder="Ej: timbre B, es una sorpresa, dejar en portería…"' })}` : ""}
        </div>`;
    },

    evento() {
      return `<h2>Contanos sobre tu evento</h2>
        <p class="muted">Con esto preparamos una propuesta y un presupuesto a medida.</p>
        <h3 class="subtitulo" style="margin-top:0">Tipo de evento</h3>
        <div class="chips">
          ${TIPOS_EVENTO.map((t) => `<button type="button" class="chip" data-evtipo="${escapar(t)}" aria-pressed="${E.evento.tipo === t}">${escapar(t)}</button>`).join("")}
        </div>
        ${errores["evento.tipo"] ? `<p class="aviso-error visible">${escapar(errores["evento.tipo"])}</p>` : ""}
        <div class="campos" style="margin-top:1.4rem">
          ${campo({ ruta: "evento.fecha", label: "Fecha del evento", tipo: "date", attrs: `min="${hoyISO()}"` })}
          ${campo({ ruta: "evento.invitados", label: "Cantidad de invitados", tipo: "number", opcional: true, attrs: 'min="1" placeholder="Ej: 120"' })}
          ${campo({ ruta: "evento.lugar", label: "Ciudad o salón", ancho: true, attrs: 'placeholder="Ej: Estancia Los Álamos, Pilar"' })}
        </div>
        <h3 class="subtitulo">¿Qué necesitás?</h3>
        <div class="chips">
          ${ITEMS_EVENTO.map((t) => `<button type="button" class="chip" data-evitem="${escapar(t)}" aria-pressed="${E.evento.items.includes(t)}">${escapar(t)}</button>`).join("")}
        </div>
        <h3 class="subtitulo">Paleta de colores</h3>
        <div class="opciones">
          ${N.armado.paletas.map((p) => opcion("evpaleta", p.id, E.evento.paleta === p.id,
            `<span class="paleta-colores">${p.colores.map((c) => `<i style="background:${c}"></i>`).join("")}</span><strong>${escapar(p.nombre)}</strong>`)).join("")}
        </div>
        <div class="campos" style="margin-top:1.4rem">
          ${campo({ ruta: "evento.presupuesto", label: "Presupuesto aproximado para flores", tipo: "select", opcional: true,
            opciones: ["Hasta $300.000", "$300.000 – $700.000", "$700.000 – $1.500.000", "Más de $1.500.000", "Todavía no sé"].map((t) => ({ v: t, t })) })}
          ${campo({ ruta: "evento.notas", label: "Tu idea, estilo o inspiración", tipo: "textarea", ancho: true, opcional: true,
            attrs: 'placeholder="Contanos el estilo de la fiesta, flores que te gustan, links de Pinterest…"' })}
        </div>
        <div class="aviso-info">📸 Si tenés fotos de inspiración, podés mandarlas por WhatsApp después de enviar el pedido.</div>`;
    },

    datos() {
      const pideDestinatario = !esEvento() && E.entrega.tipo === "envio";
      return `<h2>Tus datos</h2>
        <p class="muted">Te enviamos el presupuesto a este WhatsApp.</p>
        <div class="campos">
          ${campo({ ruta: "comprador.nombre", label: "Nombre y apellido", attrs: 'autocomplete="name"' })}
          ${campo({ ruta: "comprador.tel", label: "WhatsApp", tipo: "tel", attrs: 'autocomplete="tel" placeholder="Ej: 11 2345 6789"' })}
          ${campo({ ruta: "comprador.email", label: "Email", tipo: "email", opcional: true, attrs: 'autocomplete="email"' })}
        </div>
        ${pideDestinatario ? `<div class="bloque-form">
          <h3 class="subtitulo">¿Quién recibe?</h3>
          <div class="campos">
            ${campo({ ruta: "destinatario.nombre", label: "Nombre de quien recibe" })}
            ${campo({ ruta: "destinatario.tel", label: "Teléfono de quien recibe", tipo: "tel", ayuda: "Solo lo usamos para coordinar la entrega." })}
          </div></div>` : ""}
        <div class="bloque-form">
          ${campo({ ruta: "notas", label: "¿Algo más que debamos saber?", tipo: "textarea", ancho: true, opcional: true,
            attrs: 'placeholder="Alergias, flores que no le gustan, colores a evitar…"' })}
        </div>`;
    },

    revision() {
      const ps = pasos();
      const ir = (id) => ps.findIndex((p) => p.id === id);
      const bloque = (titulo, pasoId, lineas) => `<div class="revision-bloque">
          <header><h4>${titulo}</h4><button type="button" data-ir="${ir(pasoId)}">Editar</button></header>
          <ul>${lineas.filter(Boolean).map((l) => `<li>${l}</li>`).join("")}</ul>
        </div>`;
      const r = lineasResumen();
      return `<h2>Revisá tu pedido</h2>
        <p class="muted">Si está todo bien, envialo y te respondemos con el presupuesto final.</p>
        <div class="revision">
          ${bloque("Ocasión", "ocasion", [escapar(ocasionSel()?.nombre)])}
          ${esEvento()
            ? bloque("Evento", "evento", r.evento.map(escaparLinea))
            : bloque("Diseño", "diseno", r.diseno.map(escaparLinea)) +
              bloque("Extras y tarjeta", "extras", r.extras.map(escaparLinea)) +
              bloque("Entrega", "entrega", r.entrega.map(escaparLinea))}
          ${bloque("Contacto", "datos", r.datos.map(escaparLinea))}
        </div>
        <label class="check-legal">
          <input type="checkbox" data-bind-check="acepta" ${E.acepta ? "checked" : ""}>
          <span>Entiendo que esto es un pedido de presupuesto: Nativa Botánico me confirmará por WhatsApp el precio, la disponibilidad de flores y la forma de pago.</span>
        </label>`;
    },
  };

  const escaparLinea = ([k, v]) => `<b>${escapar(k)}:</b> ${escapar(v)}`;

  function fechaLinda(iso) {
    if (!iso) return "";
    const [a, m, d] = iso.split("-").map(Number);
    return new Date(a, m - 1, d).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  }

  // Líneas [clave, valor] que se usan en la revisión y en el mensaje de WhatsApp
  function lineasResumen() {
    const c = calcular();
    const diseno = [];
    if (E.modo === "catalogo" && productoSel()) {
      diseno.push(["Diseño", productoSel().nombre]);
      if (productoSel().flores?.length) diseno.push(["Flores", floresProducto(productoSel()).join(", ")]);
    }
    if (E.modo === "armado") {
      diseno.push(["Diseño", "Ramo armado a medida"]);
      if (estiloSel()) diseno.push(["Estilo", estiloSel().nombre]);
      if (paletaSel()) diseno.push(["Paleta", paletaSel().nombre]);
      if (E.flores.length) diseno.push(["Flores preferidas", E.flores.join(", ")]);
    }
    diseno.push(["Tamaño", tamanoSel().nombre]);

    const extras = [];
    const exs = E.extras.map((id) => N.extras.find((x) => x.id === id)?.nombre).filter(Boolean);
    extras.push(["Extras", exs.length ? exs.join(", ") : "Ninguno"]);
    extras.push(["Tarjeta", E.sinTarjeta ? "Sin tarjeta" : E.tarjeta.trim() ? `"${E.tarjeta.trim()}"` : "Sin mensaje"]);
    if (!E.sinTarjeta && E.anonimo) extras.push(["Firma", "Anónimo"]);

    const entrega = [];
    entrega.push(["Modalidad", E.entrega.tipo === "envio" ? "Envío a domicilio" : (N.negocio.retiro || "Retiro")]);
    if (E.entrega.fecha) entrega.push(["Fecha", fechaLinda(E.entrega.fecha)]);
    if (E.entrega.franja) entrega.push(["Horario", E.entrega.franja]);
    if (E.entrega.tipo === "envio") {
      if (zonaSel()) entrega.push(["Zona", zonaSel().nombre]);
      if (E.entrega.direccion) entrega.push(["Dirección", E.entrega.direccion]);
      if (E.entrega.indicaciones) entrega.push(["Indicaciones", E.entrega.indicaciones]);
    }

    const evento = [];
    if (E.evento.tipo) evento.push(["Tipo", E.evento.tipo]);
    if (E.evento.fecha) evento.push(["Fecha", fechaLinda(E.evento.fecha)]);
    if (E.evento.lugar) evento.push(["Lugar", E.evento.lugar]);
    if (E.evento.invitados) evento.push(["Invitados", E.evento.invitados]);
    if (E.evento.items.length) evento.push(["Necesita", E.evento.items.join(", ")]);
    const evp = N.armado.paletas.find((p) => p.id === E.evento.paleta);
    if (evp) evento.push(["Paleta", evp.nombre]);
    if (E.evento.presupuesto) evento.push(["Presupuesto aprox.", E.evento.presupuesto]);
    if (E.evento.notas) evento.push(["Idea", E.evento.notas]);

    const datos = [];
    datos.push(["Nombre", E.comprador.nombre]);
    datos.push(["WhatsApp", E.comprador.tel]);
    if (E.comprador.email) datos.push(["Email", E.comprador.email]);
    if (!esEvento() && E.entrega.tipo === "envio") {
      datos.push(["Recibe", E.destinatario.nombre]);
      datos.push(["Tel. de quien recibe", E.destinatario.tel]);
    }
    if (E.notas) datos.push(["Notas", E.notas]);

    return { diseno, extras, entrega, evento, datos, calculo: c };
  }

  // ---------- Resumen lateral ----------
  function renderResumen() {
    const c = calcular();
    const p = productoSel();
    let arte;
    if (esEvento()) {
      const evp = N.armado.paletas.find((x) => x.id === E.evento.paleta);
      arte = ramoSVG(evp ? evp.colores : ["#f6f2ea", "#cfd8c4", "#e9dcc3"], "evento" + (evp?.id || ""));
    } else if (E.modo === "catalogo" && p) arte = imagenProducto(p);
    else if (E.modo === "armado" && E.flores.length) arte = NB.ramoConFlores(E.flores, E.flores.join("") + (E.estilo || ""));
    else if (E.modo === "armado" && paletaSel()) arte = ramoSVG(paletaSel().colores, paletaSel().id + (E.estilo || ""));
    else arte = ramoSVG(["#e9dcc3", "#d8ccb4", "#cfd8c4"], "vacio");

    const filas = [];
    if (ocasionSel()) filas.push(["Ocasión", ocasionSel().nombre]);
    if (esEvento()) {
      if (E.evento.tipo) filas.push(["Evento", E.evento.tipo]);
      if (E.evento.fecha) filas.push(["Fecha", E.evento.fecha.split("-").reverse().join("/")]);
      if (E.evento.items.length) filas.push(["Ítems", String(E.evento.items.length)]);
    } else {
      const vp = VP();
      const eligioDiseno = (E.modo === "catalogo" && p) || (E.modo === "armado" && (E.estilo || E.paleta || E.flores.length));
      if (E.modo === "catalogo" && p) filas.push([p.nombre, vp && c.base != null ? precio(c.base) : ""]);
      if (E.modo === "armado" && eligioDiseno) filas.push(["Ramo a medida", vp && c.base != null ? precio(c.base) : ""]);
      if (eligioDiseno) filas.push(["Tamaño", tamanoSel().nombre]);
      const fl = E.modo === "catalogo" ? floresProducto(p) : E.flores;
      if (eligioDiseno && fl.length) filas.push(["Flores", `${fl.length} variedad${fl.length > 1 ? "es" : ""}`]);
      E.extras.forEach((id) => {
        const x = N.extras.find((e) => e.id === id);
        if (x) filas.push([x.nombre, vp ? precio(x.precio) : "✓"]);
      });
      if (E.entrega.tipo === "retiro") filas.push(["Retiro en Nordic Coffee", "✓"]);
      else if (zonaSel()) filas.push(["Envío", vp && !c.envioACotizar ? precio(c.envio) : zonaSel().nombre.split(" · ")[0]]);
    }

    const totalHTML = esEvento()
      ? `<div class="monto">A medida</div><small>Te enviamos una propuesta personalizada.</small>`
      : c.total != null
        ? `<div class="muted" style="font-size:.8rem">Estimado</div><div class="monto">${rango(c.total)}</div>
           <small>Precio orientativo${c.envioACotizar ? " · envío a cotizar" : ""}. El final depende de las flores de estación.</small>`
        : !VP()
          ? `<div class="monto" style="font-size:1.2rem">Precio a presupuestar</div><small>Te lo enviamos por WhatsApp según las flores frescas del día.</small>`
          : `<div class="resumen-vacio">Elegí un diseño para ver el estimado.</div>`;

    document.getElementById("resumen").innerHTML = `
      <h3>Tu pedido</h3>
      <div class="resumen-arte">${arte}</div>
      ${filas.length ? `<dl>${filas.map(([k, v]) => `<div><dt>${escapar(k)}</dt><dd>${escapar(v)}</dd></div>`).join("")}</dl>`
        : `<p class="resumen-vacio">Todavía no elegiste nada.</p>`}
      <div class="resumen-total">${totalHTML}</div>`;

    document.getElementById("movil-label").textContent = c.total != null ? "Estimado" : "Tu pedido";
    document.getElementById("movil-total").textContent =
      esEvento() ? "Evento a medida"
      : c.total != null ? rango(c.total)
      : E.modo === "catalogo" && p ? `${p.nombre} · ${tamanoSel().nombre}`
      : E.modo === "armado" && (E.estilo || E.flores.length) ? `Ramo a medida · ${tamanoSel().nombre}`
      : "—";
  }

  // ---------- Render principal ----------
  function render(enfocar) {
    const ps = pasos();
    if (E.paso >= ps.length) E.paso = ps.length - 1;
    const actual = ps[E.paso];

    document.getElementById("progreso").innerHTML = ps.map((p, i) =>
      `<li class="${i < E.paso ? "hecho" : i === E.paso ? "activo" : ""}" ${i < E.paso ? `data-ir="${i}"` : ""} ${i === E.paso ? 'aria-current="step"' : ""}>${i + 1}. ${p.nombre}</li>`).join("");

    const ultimo = E.paso === ps.length - 1;
    const animar = render._ultimo !== E.paso;
    render._ultimo = E.paso;
    document.getElementById("paso").innerHTML = `
      <div class="tarjeta-paso ${animar ? "animar" : ""}">
        ${vistas[actual.id]()}
        <p class="aviso-error ${errores._ ? "visible" : ""}" role="alert">${escapar(errores._ || "")}</p>
        <div class="acciones-paso">
          ${E.paso > 0 ? `<button type="button" class="btn btn-texto" data-accion="atras">← Volver</button>` : "<span></span>"}
          ${ultimo
            ? `<button type="button" class="btn btn-wa btn-grande" data-accion="enviar">Solicitar presupuesto por WhatsApp</button>`
            : `<button type="button" class="btn btn-primario btn-grande" data-accion="siguiente">Continuar →</button>`}
        </div>
      </div>`;

    renderResumen();
    guardar();

    if (enfocar) {
      const primero = Object.keys(errores).find((k) => k !== "_");
      const el = primero && document.querySelector(`[data-campo="${primero}"] input, [data-campo="${primero}"] select, [data-campo="${primero}"] textarea`);
      if (el) el.focus();
      else document.querySelector(".progreso").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function irA(i) {
    errores = {};
    E.paso = i;
    render(true);
  }

  function siguiente() {
    const id = pasos()[E.paso].id;
    errores = validar(id);
    if (Object.keys(errores).length) return render(true);
    irA(E.paso + 1);
  }

  // ---------- Envío ----------
  function generarCodigo() {
    const d = new Date();
    const f = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const r = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `NB-${f}-${r}`;
  }

  function armarMensaje(codigo) {
    const r = lineasResumen();
    const sec = (titulo, lineas) => lineas.length ? `\n*${titulo}*\n${lineas.map(([k, v]) => `• ${k}: ${v}`).join("\n")}\n` : "";
    let t = `¡Hola ${N.negocio.nombre}! 🌿 Quiero pedir un presupuesto.\n\n*Pedido:* ${codigo}\n*Ocasión:* ${ocasionSel()?.nombre}\n`;
    if (esEvento()) {
      t += sec("Evento", r.evento);
    } else {
      t += sec("Diseño", r.diseno);
      t += sec("Extras y tarjeta", r.extras);
      t += sec("Entrega", r.entrega);
      if (r.calculo.total != null) {
        t += `\n*Estimado web:* ${rango(r.calculo.total)}${r.calculo.envioACotizar ? " (envío a cotizar)" : ""}\n`;
      }
    }
    t += sec("Contacto", r.datos);
    t += `\n¡Gracias!`;
    return t;
  }

  // Guarda el pedido en la base para verlo en el panel admin (no bloquea al cliente)
  function registrarPedido(codigo, mensaje) {
    if (!window.NB_DB) return;
    const r = lineasResumen();
    const evento = esEvento();
    const secciones = evento
      ? { Evento: r.evento }
      : { "Diseño": r.diseno, "Extras y tarjeta": r.extras, "Entrega": r.entrega };
    secciones.Contacto = r.datos;
    const pedido = {
      codigo,
      ocasion: ocasionSel()?.nombre || "",
      es_evento: evento,
      cliente_nombre: E.comprador.nombre.trim(),
      cliente_tel: E.comprador.tel.trim(),
      cliente_email: E.comprador.email.trim() || null,
      fecha_entrega: (evento ? E.evento.fecha : E.entrega.fecha) || null,
      total_estimado: r.calculo.total != null ? Math.round(r.calculo.total) : null,
      detalle: { secciones, producto: E.modo === "catalogo" ? E.producto : null, flores: E.modo === "armado" ? E.flores : floresProducto(productoSel()), tamano: E.tamano },
      mensaje,
    };
    window.NB_DB.guardarPedido(pedido).catch((e) => console.error("No se pudo guardar el pedido", e));
  }

  function enviar() {
    errores = validar("revision");
    if (Object.keys(errores).length) return render(true);
    const codigo = generarCodigo();
    const mensaje = armarMensaje(codigo);
    const url = linkWhatsApp(mensaje);
    window.open(url, "_blank", "noopener");
    registrarPedido(codigo, mensaje);
    codigoEnviado = { codigo, mensaje, url, nombre: E.comprador.nombre.split(" ")[0] };
    try { localStorage.removeItem(CLAVE); } catch (_) {}
    renderConfirmacion();
  }

  function renderConfirmacion() {
    const { codigo, url, nombre } = codigoEnviado;
    document.getElementById("wizard-encabezado").hidden = true;
    document.getElementById("barra-movil").style.display = "none";
    document.querySelector(".wizard-layout").outerHTML = `
      <div class="confirmacion" role="status">
        <div class="sello" aria-hidden="true">🌷</div>
        <h1 style="font-size:2.2rem">¡Gracias${nombre ? ", " + escapar(nombre) : ""}!</h1>
        <p>Se abrió WhatsApp con tu pedido completo. <b>Tocá “Enviar” en WhatsApp</b> para que nos llegue.</p>
        <div class="codigo">${escapar(codigo)}</div>
        <p class="muted">${escapar(N.negocio.respuesta)}.</p>
        <div class="acciones">
          <a class="btn btn-wa" href="${escapar(url)}" target="_blank" rel="noopener">Abrir WhatsApp de nuevo</a>
          <button type="button" class="btn btn-borde" id="copiar">Copiar pedido</button>
        </div>
        <div class="linea-tiempo">
          <strong>¿Cómo sigue?</strong>
          <ol>
            <li>Revisamos la disponibilidad de flores para tu fecha.</li>
            <li>Te enviamos el presupuesto final por WhatsApp.</li>
            <li>Confirmás y pagás con el link que te mandamos.</li>
            <li>Armamos tu pedido y lo entregamos. 🌿</li>
          </ol>
        </div>
        <p style="margin-top:2rem"><a href="index.html">← Volver al inicio</a></p>
      </div>`;
    document.getElementById("copiar").addEventListener("click", async (ev) => {
      try {
        await navigator.clipboard.writeText(codigoEnviado.mensaje);
        ev.target.textContent = "¡Copiado!";
      } catch (_) {
        ev.target.textContent = "No se pudo copiar";
      }
    });
    window.scrollTo({ top: 0 });
  }

  // ---------- Eventos (delegación) ----------
  function alternar(lista, v) {
    const i = lista.indexOf(v);
    if (i >= 0) lista.splice(i, 1); else lista.push(v);
  }

  function conectar() {
    const cont = document.getElementById("paso");

    cont.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      let cambio = true;
      if (d.accion === "siguiente") return siguiente();
      if (d.accion === "atras") return irA(E.paso - 1);
      if (d.accion === "enviar") return enviar();
      if (d.ir !== undefined) return irA(Number(d.ir));

      if (d.ocasion !== undefined) {
        E.ocasion = d.ocasion;
        errores = {};
        render();
        return setTimeout(siguiente, 180);
      }
      if (d.modo) E.modo = d.modo;
      else if (d.producto) E.producto = d.producto;
      else if (d.tamano) E.tamano = d.tamano;
      else if (d.estilo) E.estilo = d.estilo;
      else if (d.paleta) E.paleta = d.paleta;
      else if (d.flor) {
        if (!E.flores.includes(d.flor) && E.flores.length >= MAX_G()) return;
        alternar(E.flores, d.flor);
        if (forzarGrande()) E.tamano = GRANDE();
      }
      else if (d.tipo) E.entrega.tipo = d.tipo;
      else if (d.evtipo) E.evento.tipo = d.evtipo;
      else if (d.evitem) alternar(E.evento.items, d.evitem);
      else if (d.evpaleta) E.evento.paleta = d.evpaleta;
      else cambio = false;
      if (cambio) {
        errores = {};
        render();
        if (d.producto) document.getElementById("ramo-lleva")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    cont.addEventListener("input", (ev) => {
      const el = ev.target;
      if (el.dataset.bind) {
        set(el.dataset.bind, el.value);
        const c = el.closest(".campo");
        if (c && c.classList.contains("invalido")) c.classList.remove("invalido");
        if (el.dataset.bind === "tarjeta") {
          const k = document.getElementById("contador");
          if (k) k.textContent = el.value.length;
        }
        renderResumen();
        guardar();
      }
    });

    cont.addEventListener("change", (ev) => {
      const el = ev.target;
      if (el.dataset.extra) {
        alternar(E.extras, el.dataset.extra);
        renderResumen(); guardar();
      } else if (el.dataset.bindCheck) {
        E[el.dataset.bindCheck] = el.checked;
        errores = {};
        if (el.dataset.bindCheck === "acepta") { renderResumen(); guardar(); document.querySelector(".aviso-error")?.classList.remove("visible"); }
        else render();
      } else if (el.tagName === "SELECT" && el.dataset.bind) {
        set(el.dataset.bind, el.value);
        renderResumen(); guardar();
      }
    });

    document.getElementById("progreso").addEventListener("click", (ev) => {
      const li = ev.target.closest("[data-ir]");
      if (li) irA(Number(li.dataset.ir));
    });

    document.getElementById("movil-ver").addEventListener("click", () => {
      document.body.classList.toggle("resumen-abierto");
      document.getElementById("movil-ver").textContent =
        document.body.classList.contains("resumen-abierto") ? "Cerrar" : "Ver resumen";
    });
  }

  // ---------- Parámetros de la URL ----------
  function aplicarURL() {
    const q = new URLSearchParams(location.search);
    if (![...q.keys()].length) return;
    const prod = q.get("producto");
    if (prod && N.productos.some((p) => p.id === prod)) {
      E.modo = "catalogo"; E.producto = prod;
      E.paso = E.ocasion && !esEvento() ? 1 : 0;
      if (esEvento()) E.ocasion = null;
    }
    if (q.get("modo") === "armado") {
      E.modo = "armado";
      if (esEvento()) E.ocasion = null;
      E.paso = E.ocasion ? 1 : 0;
    }
    if (q.get("ocasion") && N.ocasiones.some((o) => o.id === q.get("ocasion"))) {
      E.ocasion = q.get("ocasion"); E.paso = 1;
    }
    history.replaceState(null, "", location.pathname);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await NB.listo;
    aplicarURL();
    conectar();
    render();
  });
})();
