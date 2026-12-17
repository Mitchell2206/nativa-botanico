/* ============================================================
   NATIVA BOTÁNICO · CONFIGURACIÓN
   Este es el único archivo que necesitás editar para cambiar
   tu número de WhatsApp, productos, precios, extras y zonas.
   ============================================================ */

window.NATIVA = {
  negocio: {
    nombre: "Nativa Botánico",
    lema: "Flores que conectan",
    // Tu WhatsApp con código de país, sin +, espacios ni guiones.
    // Ejemplo Argentina: 54 9 11 1234-5678 -> "5491112345678"
    whatsapp: "5491133217779",
    instagram: "nativabotanico",
    email: "nativabotanico@gmail.com",
    direccion: "Juramento 4979, Villa Urquiza (CABA)",
    // Punto de retiro de pedidos (no es local de venta)
    retiro: "Retiro en Nordic Coffee · Juramento 4979, Villa Urquiza",
    horario: "Lun a Sáb · 9 a 19 h",
    respuesta: "Te respondemos en menos de 2 horas hábiles",
    moneda: "ARS",
  },

  // Ocasiones del paso 1. "evento: true" abre el formulario de eventos.
  // Mostrar precios en la web. Con false, todo se presupuesta por WhatsApp
  // (se puede cambiar desde el panel admin → Catálogo).
  mostrarPrecios: false,

  // Variedades de flores por ramo: hasta 3; con 4 o 5 el ramo pasa a ser Grande.
  maxFlores: 3,
  maxFloresGrande: 5,

  ocasiones: [
    { id: "cumple", nombre: "Cumpleaños", icono: "🎂" },
    { id: "amor", nombre: "Amor y aniversario", icono: "💌" },
    { id: "gracias", nombre: "Agradecimiento", icono: "🌿" },
    { id: "nacimiento", nombre: "Nacimiento", icono: "🍼" },
    { id: "condolencias", nombre: "Condolencias", icono: "🕊️" },
    { id: "empresa", nombre: "Empresas", icono: "🏢" },
    { id: "porque-si", nombre: "Porque sí", icono: "✨" },
    { id: "evento", nombre: "Bodas y eventos", icono: "💍", evento: true },
  ],

  // Tamaños: el precio del producto se multiplica por "factor".
  tamanos: [
    { id: "S", nombre: "Chico", factor: 1 },
    { id: "M", nombre: "Mediano", factor: 1.45 },
    { id: "L", nombre: "Grande", factor: 2 },
  ],

  // ===== FLORES DE TEMPORADA =====
  // Actualizá esta lista cuando cambie lo que hay en el mercado.
  // "disponible: false" la oculta sin borrarla. "color" es para el puntito de la web.
  // "imagen": foto de la flor (cuadrada). Para usar tu propia foto, reemplazá el archivo en img/flores/.
  temporada: {
    actualizado: "Diciembre 2026",
    flores: [
      { nombre: "Gerbera", color: "#ff5a36", imagen: "img/flores/gerbera.jpg", disponible: true },
      { nombre: "Girasol", color: "#f5b800", imagen: "img/flores/girasol.jpg", disponible: true },
      { nombre: "Rosa", color: "#f4b6c2", imagen: "img/flores/rosa.jpg", disponible: true },
      { nombre: "Lisianthus", color: "#ee8fb0", imagen: "img/flores/lisianthus.jpg", disponible: true },
      { nombre: "Alstroemeria", color: "#ff7f50", imagen: "img/flores/alstroemeria.jpg", disponible: true },
      { nombre: "Crisantemo", color: "#f2a541", imagen: "img/flores/crisantemo.jpg", disponible: true },
      { nombre: "Clavel", color: "#e0457b", imagen: "img/flores/clavel.jpg", disponible: true },
      { nombre: "Clavelina", color: "#d94f9a", imagen: "img/flores/clavelina.jpg", disponible: true },
      { nombre: "Dianthus", color: "#c2187a", imagen: "img/flores/dianthus.jpg", disponible: true },
      { nombre: "Reina margarita", color: "#9b59b6", imagen: "img/flores/reina-margarita.jpg", disponible: true },
      { nombre: "Zinnia", color: "#e8364f", imagen: "img/flores/zinnia.jpg", disponible: true },
      { nombre: "Lilium", color: "#ff7a1a", imagen: "img/flores/lilium.jpg", disponible: true },
      { nombre: "Gladiolo", color: "#d62828", imagen: "img/flores/gladiolo.jpg", disponible: true },
      { nombre: "Hortensia", color: "#f28cb1", imagen: "img/flores/hortensia.jpg", disponible: true },
      { nombre: "Agapanthus", color: "#6c63c7", imagen: "img/flores/agapanthus.jpg", disponible: true },
      { nombre: "Limonium", color: "#c38fd6", imagen: "img/flores/limonium.jpg", disponible: true },
      { nombre: "Caspia", color: "#b79acb", imagen: "img/flores/caspia.jpg", disponible: true },
      { nombre: "Statice", color: "#8e44ad", imagen: "img/flores/statice.jpg", disponible: true },
      { nombre: "Gonfrena", color: "#b05bc4", imagen: "img/flores/gonfrena.jpg", disponible: true },
      { nombre: "Gypsophila", color: "#f4f1ea", imagen: "img/flores/gypsophila.jpg", disponible: true },
      { nombre: "Nardo", color: "#fbf8ef", imagen: "img/flores/nardo.jpg", disponible: true },
      { nombre: "Ornithogalum", color: "#f3f1e2", imagen: "img/flores/ornithogalum.jpg", disponible: true },
      { nombre: "Jazmín", color: "#fffdf5", imagen: "img/flores/jazmin.jpg", disponible: true },
      { nombre: "Solidago", color: "#e6c229", imagen: "img/flores/solidago.jpg", disponible: true },
      { nombre: "Siempreviva", color: "#f0a030", imagen: "img/flores/siempreviva.jpg", disponible: true },
      { nombre: "Cardo", color: "#9d4edd", imagen: "img/flores/cardo.jpg", disponible: true },
      { nombre: "Heliconia", color: "#e63946", imagen: "img/flores/heliconia.jpg", disponible: true },
      { nombre: "Flor de repollo", color: "#a8c49a", imagen: "img/flores/flor-de-repollo.jpg", disponible: true },
    ],
  },

  // Catálogo. "desde" = precio del tamaño Chico.
  // "flores" = las 3 variedades del ramo (Chico y Mediano).
  // "floresGrande" = hasta 2 variedades más que se suman en el tamaño Grande (máx. 5 en total).
  // "colores" se usa para la ilustración. Si tenés foto, poné imagen: "img/archivo.jpg"
  productos: [
    {
      id: "nativa",
      nombre: "Ramo Nativa",
      descripcion: "Nuestro ramo insignia: explosión de color en papel lila y coral.",
      flores: ["Gerbera", "Lisianthus", "Alstroemeria"],
      floresGrande: ["Reina margarita", "Statice"],
      desde: 38000,
      colores: ["#ff5a36", "#f49ac1", "#c9a0e8"],
      imagen: "img/ramo-nativa.jpg",
      etiqueta: "Insignia",
    },
    {
      id: "verano",
      nombre: "Ramo Sol de Verano",
      descripcion: "Amarillos y naranjas que iluminan cualquier lugar.",
      flores: ["Girasol", "Solidago", "Zinnia"],
      floresGrande: ["Crisantemo"],
      desde: 30000,
      colores: ["#f5b800", "#ff7a1a", "#e6c229"],
      etiqueta: "De temporada",
    },
    {
      id: "lila",
      nombre: "Ramo Lila Nativa",
      descripcion: "Nuestro color en un ramo: lilas, violetas y blancos suaves.",
      flores: ["Agapanthus", "Lisianthus", "Limonium"],
      floresGrande: ["Gonfrena", "Caspia"],
      desde: 33000,
      colores: ["#b58ae0", "#6c63c7", "#ffffff"],
    },
    {
      id: "romantico",
      nombre: "Ramo Romántico",
      descripcion: "Rosas y lisianthus en tonos rosados con nube de gypsophila.",
      flores: ["Rosa", "Lisianthus", "Gypsophila"],
      floresGrande: ["Hortensia"],
      desde: 36000,
      colores: ["#f4b6c2", "#ee8fb0", "#ffffff"],
    },
    {
      id: "aroma",
      nombre: "Ramo Blanco Perfumado",
      descripcion: "Blancos que perfuman la casa. Ideal para condolencias o agradecer.",
      flores: ["Nardo", "Jazmín", "Gypsophila"],
      floresGrande: ["Ornithogalum", "Hortensia"],
      desde: 34000,
      colores: ["#ffffff", "#f3f1e2", "#d9e4cf"],
    },
    {
      id: "tropical",
      nombre: "Ramo Tropical",
      descripcion: "Intenso y vibrante: rojos, corales y naranjas con mucha presencia.",
      flores: ["Heliconia", "Lilium", "Alstroemeria"],
      floresGrande: ["Gladiolo"],
      desde: 40000,
      colores: ["#e63946", "#ff7a1a", "#ff5a36"],
    },
    {
      id: "eterno",
      nombre: "Ramo Eterno",
      descripcion: "Flores que se secan divinas: lo disfrutás fresco y lo guardás de recuerdo.",
      flores: ["Siempreviva", "Statice", "Cardo"],
      floresGrande: ["Gonfrena", "Limonium"],
      desde: 32000,
      colores: ["#f0a030", "#9d4edd", "#c38fd6"],
      etiqueta: "Dura más",
    },
  ],

  // Opciones de "Armá tu ramo" (las flores salen de la lista de temporada)
  armado: {
    base: 26000,
    estilos: [
      { id: "silvestre", nombre: "Silvestre", detalle: "Suelto, natural, con movimiento" },
      { id: "colorido", nombre: "Explosión de color", detalle: "Mezcla alegre, bien Nativa" },
      { id: "clasico", nombre: "Clásico", detalle: "Redondo, prolijo y compacto" },
      { id: "minimal", nombre: "Minimal", detalle: "Pocas flores, mucha presencia" },
    ],
    paletas: [
      { id: "nativa", nombre: "Nativa (lila y coral)", colores: ["#c9a0e8", "#ff5a36", "#f49ac1"] },
      { id: "blancos", nombre: "Blancos y verdes", colores: ["#ffffff", "#e6ecdf", "#8fae7e"] },
      { id: "calidos", nombre: "Amarillos y naranjas", colores: ["#f5b800", "#ff7a1a", "#ff5a36"] },
      { id: "rosados", nombre: "Rosados", colores: ["#f7c6d0", "#ee8fb0", "#c2187a"] },
      { id: "lilas", nombre: "Lilas y violetas", colores: ["#d9c3f3", "#b58ae0", "#6c63c7"] },
      { id: "sorpresa", nombre: "Que elija la florista", colores: ["#f5b800", "#f49ac1", "#b58ae0"] },
    ],
  },
  // Extras del paso 3
  extras: [
    { id: "florero", nombre: "Florero de vidrio", precio: 9000 },
    { id: "chocolates", nombre: "Caja de chocolates", precio: 7500 },
    { id: "vela", nombre: "Vela de soja aromática", precio: 8500 },
    { id: "globo", nombre: "Globo", precio: 4500 },
    { id: "envoltorio", nombre: "Envoltorio premium de lino", precio: 3500 },
  ],

  // Zonas de envío del paso 4 (precio 0 = retiro en el local)
  zonas: [
    { id: "zona1", nombre: "Zona 1 · Centro y alrededores", precio: 3500 },
    { id: "zona2", nombre: "Zona 2 · Barrios cercanos", precio: 5500 },
    { id: "zona3", nombre: "Zona 3 · Afueras", precio: 8500 },
    { id: "otra", nombre: "Otra zona (a cotizar)", precio: null },
  ],

  franjas: ["9 a 12 h", "12 a 15 h", "15 a 19 h", "Lo antes posible"],

  // Margen que se muestra como rango orientativo (+/-)
  rangoPresupuesto: 0.12,
};
