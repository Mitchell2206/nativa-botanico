/* Utilidades compartidas por todas las páginas */
(function () {
  const N = window.NATIVA;

  function precio(n) {
    if (n === null || n === undefined || isNaN(n)) return "a cotizar";
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: N.negocio.moneda,
      maximumFractionDigits: 0,
    }).format(Math.round(n / 100) * 100);
  }

  function escapar(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  // Generador simple de números pseudoaleatorios (siempre igual para una misma semilla)
  function rng(semilla) {
    let h = 2166136261;
    for (const ch of String(semilla)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ilustración de ramo en SVG a partir de una paleta (se usa si no hay foto)
  function ramoSVG(colores, semilla) {
    const r = rng(semilla || colores.join(""));
    const verdes = ["#5f7d4e", "#7f9a6a", "#3f5a3c", "#a3b88c"];
    let tallos = "", hojas = "", flores = "";
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = 60 + r() * 80, y = 45 + r() * 60;
      tallos += `<path d="M100 190 Q ${(x + 100) / 2} ${150} ${x} ${y}" stroke="#6b7f55" stroke-width="2" fill="none"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const x = 45 + r() * 110, y = 55 + r() * 70, rot = r() * 360;
      hojas += `<ellipse cx="${x}" cy="${y}" rx="16" ry="6" fill="${verdes[i % 4]}" transform="rotate(${rot} ${x} ${y})" opacity=".9"/>`;
    }
    for (let i = 0; i < n; i++) {
      const x = 58 + r() * 84, y = 45 + r() * 62, rad = 10 + r() * 9;
      const c = colores[i % colores.length];
      let petalos = "";
      const np = 6 + Math.floor(r() * 3);
      for (let p = 0; p < np; p++) {
        const a = (p / np) * Math.PI * 2;
        const px = x + Math.cos(a) * rad * 0.55, py = y + Math.sin(a) * rad * 0.55;
        petalos += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(rad * 0.55).toFixed(1)}" fill="${c}"/>`;
      }
      flores += `<g>${petalos}<circle cx="${x}" cy="${y}" r="${(rad * 0.32).toFixed(1)}" fill="rgba(60,40,20,.35)"/></g>`;
    }
    return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      ${tallos}${hojas}${flores}
      <path d="M66 146 L100 208 L134 146 Q100 158 66 146Z" fill="#ff8a6a"/>
      <path d="M72 150 L100 205 L128 150 Q100 162 72 150Z" fill="#d9c3f3"/>
      <circle cx="100" cy="176" r="9" fill="#fff"/><path d="M96 179 v-5 a4 4 0 0 1 8 0 v5" stroke="#4e1430" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  function imagenProducto(p) {
    if (p.imagen) return `<img src="${escapar(p.imagen)}" alt="${escapar(p.nombre)}" loading="lazy">`;
    if (p.flores?.length && window.NB.ramoConFlores) return window.NB.ramoConFlores(p.flores, p.id);
    return ramoSVG(p.colores, p.id);
  }

  function linkWhatsApp(texto) {
    return `https://wa.me/${N.negocio.whatsapp}?text=${encodeURIComponent(texto)}`;
  }

  // Rellena datos del negocio en elementos con data-negocio="campo"
  function rellenarNegocio() {
    document.querySelectorAll("[data-negocio]").forEach((el) => {
      const v = N.negocio[el.dataset.negocio];
      if (v) el.textContent = v;
    });
    document.querySelectorAll("[data-wa]").forEach((el) => {
      el.href = linkWhatsApp(el.dataset.wa || `Hola ${N.negocio.nombre}! Quería hacer una consulta.`);
      el.target = "_blank";
      el.rel = "noopener";
    });
    document.querySelectorAll("[data-ig]").forEach((el) => {
      el.href = `https://instagram.com/${N.negocio.instagram}`;
      el.target = "_blank";
      el.rel = "noopener";
    });
    const anio = document.getElementById("anio");
    if (anio) anio.textContent = new Date().getFullYear();

    const menu = document.querySelector(".menu-toggle");
    if (menu) menu.addEventListener("click", () => document.body.classList.toggle("menu-abierto"));
  }

  // ---------- Ajustes guardados desde el panel admin ----------
  // Pisan los valores de config.js (precios, productos activos, flores disponibles).
  function aplicarAjustes(aj) {
    if (!aj) return;
    const p = aj.precios;
    if (p) {
      if (typeof p.mostrar === "boolean") N.mostrarPrecios = p.mostrar;
      N.productos.forEach((x) => {
        if (p.productos?.[x.id] != null) x.desde = Number(p.productos[x.id]);
        if (p.activos && p.activos[x.id] === false) x.oculto = true; else delete x.oculto;
      });
      if (p.armadoBase != null) N.armado.base = Number(p.armadoBase);
      N.tamanos.forEach((t) => { if (p.tamanos?.[t.id] != null) t.factor = Number(p.tamanos[t.id]); });
      N.extras.forEach((e) => { if (p.extras?.[e.id] != null) e.precio = Number(p.extras[e.id]); });
      N.zonas.forEach((z) => { if (p.zonas && z.id in p.zonas) z.precio = p.zonas[z.id] === null ? null : Number(p.zonas[z.id]); });
    }
    const t = aj.temporada;
    if (t) {
      if (t.actualizado) N.temporada.actualizado = t.actualizado;
      N.temporada.flores.forEach((f) => { if (t.disponibles && f.nombre in t.disponibles) f.disponible = !!t.disponibles[f.nombre]; });
    }
  }

  const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const listo = (async () => {
    if (!window.NB_DB) return;
    try {
      const aj = await Promise.race([window.NB_DB.cargarAjustes(), esperar(3500).then(() => null)]);
      aplicarAjustes(aj);
    } catch (e) {
      console.warn("No se pudieron cargar los ajustes; uso config.js", e);
    }
  })();

  window.NB = { precio, escapar, ramoSVG, imagenProducto, linkWhatsApp, rellenarNegocio, rng, aplicarAjustes, listo };
  document.addEventListener("DOMContentLoaded", rellenarNegocio);
})();
