/* Página de inicio: arma el catálogo y las ilustraciones */
(function () {
  const N = window.NATIVA;
  const { precio, escapar, ramoSVG, imagenProducto } = window.NB;

  document.addEventListener("DOMContentLoaded", async () => {
    await window.NB.listo;
    const grilla = document.getElementById("grilla-productos");
    grilla.innerHTML = N.productos.filter((p) => !p.oculto).map((p) => `
      <article class="producto">
        <div class="producto-img">
          ${p.etiqueta ? `<span class="etiqueta">${escapar(p.etiqueta)}</span>` : ""}
          ${imagenProducto(p)}
        </div>
        <div class="producto-info">
          <h3>${escapar(p.nombre)}</h3>
          <p>${escapar(p.descripcion)}</p>
          ${p.flores ? `<p class="con-flores">🌼 ${escapar(p.flores.join(" · "))}</p>` : ""}
          <div class="producto-pie">
            ${N.mostrarPrecios === true
              ? `<span class="desde">desde<strong>${precio(p.desde)}</strong></span>`
              : `<span class="desde">${p.floresGrande?.length ? `Grande: +${escapar(p.floresGrande.join(", "))}` : "&nbsp;"}</span>`}
            <a class="btn btn-primario btn-chico" href="presupuesto.html?producto=${encodeURIComponent(p.id)}">${N.mostrarPrecios === true ? "Lo quiero" : "Pedir presupuesto"}</a>
          </div>
        </div>
      </article>`).join("");

    const temp = document.getElementById("temporada");
    if (temp) {
      document.getElementById("temporada-mes").textContent = N.temporada.actualizado;
      temp.innerHTML = N.temporada.flores.filter((f) => f.disponible !== false).map((f) =>
        `<span class="flor-temp">${f.imagen
          ? `<img src="${escapar(f.imagen)}" alt="" loading="lazy">`
          : `<i class="punto" style="background:${f.color}"></i>`}${escapar(f.nombre)}</span>`).join("");
    }

    document.getElementById("deco-armado").innerHTML = ramoSVG(["#ff5a36", "#f49ac1", "#c9a0e8", "#ffffff"], "armado");
    document.getElementById("deco-eventos").innerHTML = ramoSVG(["#ffffff", "#e6d8f8", "#f7b6cf"], "eventos");
  });
})();
