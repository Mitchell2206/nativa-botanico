/* ============================================================
   ILUSTRACIONES DE FLORES
   Cada flor se dibuja según su "forma". Si una flor de la lista
   de temporada tiene imagen: "img/flores/x.jpg", se usa la foto.
   ============================================================ */
(function () {
  const N = window.NATIVA;

  // Forma por defecto de cada flor (se puede pisar con "forma" en config.js)
  const FORMAS = {
    "Gerbera": "margarita", "Girasol": "margarita", "Crisantemo": "margarita", "Reina margarita": "margarita",
    "Zinnia": "margarita", "Siempreviva": "margarita",
    "Rosa": "rosa", "Lisianthus": "rosa",
    "Clavel": "clavel", "Clavelina": "clavel", "Dianthus": "clavel",
    "Lilium": "estrella", "Alstroemeria": "estrella", "Ornithogalum": "estrella", "Jazmín": "estrella",
    "Hortensia": "pompon", "Gonfrena": "pompon", "Cardo": "pompon", "Agapanthus": "pompon", "Gypsophila": "nube",
    "Gladiolo": "espiga", "Solidago": "espiga", "Nardo": "espiga", "Statice": "espiga", "Limonium": "espiga",
    "Caspia": "espiga", "Heliconia": "espiga",
    "Flor de repollo": "repollo",
  };
  const CENTROS = { "Girasol": "#6b3e1f", "Gerbera": "#4a2a14", "Zinnia": "#c9a227", "Reina margarita": "#f2c230", "Siempreviva": "#c97a10", "Crisantemo": "#e0b040" };

  function tono(hex, f) {
    // f > 0 aclara, f < 0 oscurece
    const n = parseInt(hex.replace("#", ""), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return `rgb(${r},${g},${b})`;
  }
  const f1 = (n) => n.toFixed(1);

  // Dibuja la "cabeza" de una flor centrada en (x, y) con radio r
  function cabeza(forma, x, y, r, color, nombre) {
    const osc = tono(color, -0.25), clr = tono(color, 0.35);
    let s = "";
    switch (forma) {
      case "margarita": {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 360;
          s += `<ellipse cx="${f1(x)}" cy="${f1(y - r * 0.55)}" rx="${f1(r * 0.2)}" ry="${f1(r * 0.5)}" fill="${i % 2 ? color : clr}" transform="rotate(${a} ${f1(x)} ${f1(y)})"/>`;
        }
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.32)}" fill="${CENTROS[nombre] || "#e8b33a"}"/>`;
        break;
      }
      case "rosa": {
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${color}"/>`;
        s += `<path d="M${f1(x - r * 0.7)} ${f1(y + r * 0.1)} a${f1(r * 0.7)} ${f1(r * 0.7)} 0 0 1 ${f1(r * 1.3)} -${f1(r * 0.3)}" stroke="${osc}" stroke-width="${f1(r * 0.09)}" fill="none" stroke-linecap="round"/>`;
        s += `<path d="M${f1(x + r * 0.5)} ${f1(y + r * 0.3)} a${f1(r * 0.5)} ${f1(r * 0.5)} 0 0 1 -${f1(r * 0.9)} ${f1(r * 0.05)}" stroke="${osc}" stroke-width="${f1(r * 0.09)}" fill="none" stroke-linecap="round"/>`;
        s += `<path d="M${f1(x - r * 0.25)} ${f1(y - r * 0.15)} a${f1(r * 0.25)} ${f1(r * 0.25)} 0 1 1 ${f1(r * 0.3)} ${f1(r * 0.25)}" stroke="${osc}" stroke-width="${f1(r * 0.09)}" fill="none" stroke-linecap="round"/>`;
        break;
      }
      case "clavel": {
        const n = 16;
        let d = "";
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI * 2, rr = i % 2 ? r : r * 0.82;
          d += `${i ? "L" : "M"}${f1(x + Math.cos(a) * rr)} ${f1(y + Math.sin(a) * rr)} `;
        }
        s += `<path d="${d}Z" fill="${color}"/>`;
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.55)}" fill="${clr}" opacity=".55"/>`;
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.22)}" fill="${osc}" opacity=".6"/>`;
        break;
      }
      case "estrella": {
        for (let i = 0; i < 6; i++) {
          const a = i * 60;
          s += `<path d="M${f1(x)} ${f1(y)} Q${f1(x - r * 0.35)} ${f1(y - r * 0.6)} ${f1(x)} ${f1(y - r)} Q${f1(x + r * 0.35)} ${f1(y - r * 0.6)} ${f1(x)} ${f1(y)}Z" fill="${i % 2 ? color : clr}" transform="rotate(${a} ${f1(x)} ${f1(y)})"/>`;
        }
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.14)}" fill="${osc}"/>`;
        for (let i = 0; i < 3; i++) {
          const a = (-90 + (i - 1) * 25) * Math.PI / 180;
          s += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x + Math.cos(a) * r * 0.55)}" y2="${f1(y + Math.sin(a) * r * 0.55)}" stroke="${osc}" stroke-width="${f1(r * 0.05)}"/>`;
        }
        break;
      }
      case "pompon": {
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.9)}" fill="${osc}"/>`;
        const pts = [[0, 0], [0.5, 0], [-0.5, 0], [0.25, 0.45], [-0.25, 0.45], [0.25, -0.45], [-0.25, -0.45], [0.6, 0.35], [-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35]];
        pts.forEach(([dx, dy], i) => {
          s += `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * 0.3)}" fill="${i % 3 ? color : clr}"/>`;
        });
        if (nombre === "Cardo") {
          s += `<path d="M${f1(x - r * 0.8)} ${f1(y + r * 0.6)} L${f1(x)} ${f1(y + r * 1.3)} L${f1(x + r * 0.8)} ${f1(y + r * 0.6)}Z" fill="#7f9a6a"/>`;
        }
        break;
      }
      case "nube": {
        for (let i = 0; i < 22; i++) {
          const a = i * 2.4, rr = r * Math.sqrt(i / 22);
          s += `<circle cx="${f1(x + Math.cos(a) * rr)}" cy="${f1(y + Math.sin(a) * rr)}" r="${f1(r * 0.13)}" fill="${i % 4 ? "#ffffff" : "#efe9dc"}" stroke="#d9d2c3" stroke-width=".4"/>`;
        }
        break;
      }
      case "espiga": {
        const alto = r * 2.2;
        for (let i = 0; i < 7; i++) {
          const t = i / 6, yy = y + alto / 2 - t * alto, rr = r * (0.42 - t * 0.22);
          const lado = i % 2 ? 1 : -1;
          s += `<ellipse cx="${f1(x + lado * rr * 0.6)}" cy="${f1(yy)}" rx="${f1(rr)}" ry="${f1(rr * 0.8)}" fill="${i % 2 ? color : clr}"/>`;
        }
        break;
      }
      case "repollo": {
        for (let i = 0; i < 8; i++) {
          s += `<ellipse cx="${f1(x)}" cy="${f1(y - r * 0.45)}" rx="${f1(r * 0.45)}" ry="${f1(r * 0.6)}" fill="${i % 2 ? "#8fae7e" : "#a8c49a"}" transform="rotate(${i * 45} ${f1(x)} ${f1(y)})"/>`;
        }
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.45)}" fill="#f2c6d6"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.2)}" fill="#e39bb6"/>`;
        break;
      }
      default:
        s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${color}"/>`;
    }
    return s;
  }

  function datosFlor(nombre) {
    const f = (N.temporada?.flores || []).find((x) => x.nombre === nombre) || { nombre, color: "#c9a0e8" };
    return { ...f, forma: f.forma || FORMAS[nombre] || "margarita" };
  }

  // Ilustración individual de una flor con tallo (para las tarjetas)
  function florSVG(nombre) {
    const f = datosFlor(nombre);
    if (f.imagen) return `<img src="${f.imagen}" alt="${nombre}" loading="lazy">`;
    const y = f.forma === "espiga" ? 46 : 40;
    return `<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M50 108 Q48 80 50 ${y + 10}" stroke="#6b8f55" stroke-width="3" fill="none"/>
      <ellipse cx="40" cy="86" rx="11" ry="4.5" fill="#7f9a6a" transform="rotate(-30 40 86)"/>
      <ellipse cx="60" cy="76" rx="11" ry="4.5" fill="#8fae7e" transform="rotate(30 60 76)"/>
      ${cabeza(f.forma, 50, y, f.forma === "espiga" ? 20 : 26, f.color, nombre)}
    </svg>`;
  }

  // Ramo compuesto con flores concretas (lista de nombres)
  function ramoConFlores(nombres, semilla) {
    const r = window.NB.rng(semilla || nombres.join(""));
    const lista = nombres.map(datosFlor);
    const total = Math.max(9, lista.length * 2);
    let tallos = "", hojas = "", cabezas = [];
    for (let i = 0; i < 8; i++) {
      const x = 45 + r() * 110, y = 60 + r() * 65, rot = r() * 360;
      hojas += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="16" ry="6" fill="${["#5f7d4e", "#7f9a6a", "#3f5a3c", "#a3b88c"][i % 4]}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})" opacity=".9"/>`;
    }
    for (let i = 0; i < total; i++) {
      const fl = lista[i % lista.length];
      const x = 56 + r() * 88, y = 42 + r() * 66;
      tallos += `<path d="M100 190 Q ${f1((x + 100) / 2)} 150 ${f1(x)} ${f1(y)}" stroke="#6b7f55" stroke-width="2" fill="none"/>`;
      cabezas.push({ y, svg: cabeza(fl.forma, x, y, fl.forma === "espiga" ? 9 + r() * 3 : 11 + r() * 6, fl.color, fl.nombre) });
    }
    // las espigas detrás, el resto adelante
    cabezas.sort((a, b) => a.y - b.y);
    return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${tallos}${hojas}${cabezas.map((c) => c.svg).join("")}
      <path d="M66 146 L100 208 L134 146 Q100 158 66 146Z" fill="#ff8a6a"/>
      <path d="M72 150 L100 205 L128 150 Q100 162 72 150Z" fill="#d9c3f3"/>
      <circle cx="100" cy="176" r="9" fill="#fff"/><path d="M96 179 v-5 a4 4 0 0 1 8 0 v5" stroke="#4e1430" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  Object.assign(window.NB, { florSVG, ramoConFlores, datosFlor });
})();
