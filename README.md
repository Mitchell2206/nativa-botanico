# Nativa Botánico · Sitio web

Sitio estático (HTML + CSS + JS, sin instalación) con un **presupuestador paso a paso**
que funciona como un checkout, pero termina enviando el pedido completo por WhatsApp.

## Estructura

```
index.html          Página de inicio (catálogo, cómo funciona, eventos, nosotros)
presupuesto.html    Presupuestador paso a paso
css/styles.css      Estilos (colores y tipografías en :root)
js/config.js        ⭐ Datos editables: WhatsApp, productos, precios, extras, zonas
js/common.js        Utilidades compartidas
js/home.js          Lógica de la página de inicio
js/presupuesto.js   Lógica del presupuestador
img/                Logo, favicon y fotos
vercel.json         Configuración de Vercel
```

## Cómo editar

- **WhatsApp, productos, precios, zonas:** `js/config.js`.
- **Fotos de productos:** subí la foto a `img/` y agregá `imagen: "img/mi-foto.jpg"` al producto en `config.js`.
- **Colores:** variables al inicio de `css/styles.css`.

## Flujo del presupuesto

1. Ocasión → 2. Diseño (catálogo o "armá tu ramo") → 3. Extras y tarjeta → 4. Entrega → 5. Datos → 6. Revisión.
Para **Bodas y eventos** el flujo cambia: Ocasión → Tu evento → Datos → Revisión.

Al enviar se genera un código (ej. `NB-261217-A1B2`) y se abre WhatsApp con el pedido ya escrito.
El borrador se guarda en el navegador por si el cliente cierra la página.

Links directos útiles:
- `presupuesto.html?producto=pampa` (arranca con ese ramo)
- `presupuesto.html?modo=armado` (arranca en "Armá tu ramo")
- `presupuesto.html?ocasion=evento` (cotización de eventos)

## Probar en tu PC

Abrí `index.html` con doble clic en el navegador.

## Publicar en Vercel

Importá el repositorio de GitHub desde vercel.com → *Add New → Project*. No requiere build:
Framework Preset = **Other**, sin comando de build ni carpeta de salida.
