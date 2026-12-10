// Solo toca el DOM: dibuja la portada y la eleccion de mapa. No conoce las reglas del juego.

const LOGO = "Dijkstra-3D";
const COLORES_LOGO = [
  "#ff4d5e", "#ff924c", "#ffd23f", "#8ac926", "#00e676", "#2ec4b6",
  "#3d8bff", "#6a7bff", "#b48cff", "#ff6fd8", "#ffd23f",
];
const ETIQUETAS_DIFICULTAD = ["Fácil", "Media", "Difícil"];

// Mismos colores que la escena 3D.
const COLOR_J1 = "#3d8bff";
const COLOR_J2 = "#ff4d5e";
const COLOR_META = "#00e676";
const COLOR_NODO = "#8394b0";

function crearLogoHtml() {
  return [...LOGO]
    .map((letra, indice) => `<span style="--c:${COLORES_LOGO[indice]};--i:${indice}">${letra}</span>`)
    .join("");
}

// Dibuja el grafo en 2D girandolo un poco y proyectandolo, para que se note que es 3D.
function crearVistaPreviaSvg(mapa) {
  const ANCHO = 240;
  const ALTO = 140;
  const MARGEN = 16;
  const GIRO = 0.55;
  const INCLINACION = 0.4;

  const proyectados = new Map();
  for (const nodo of mapa.nodos) {
    const xGirada = nodo.x * Math.cos(GIRO) + nodo.z * Math.sin(GIRO);
    const zGirada = -nodo.x * Math.sin(GIRO) + nodo.z * Math.cos(GIRO);
    proyectados.set(nodo.id, {
      x: xGirada,
      y: -nodo.y * Math.cos(INCLINACION) + zGirada * Math.sin(INCLINACION),
    });
  }

  const todosX = [...proyectados.values()].map((punto) => punto.x);
  const todosY = [...proyectados.values()].map((punto) => punto.y);
  const minX = Math.min(...todosX);
  const minY = Math.min(...todosY);
  const anchoGrafo = Math.max(...todosX) - minX || 1;
  const altoGrafo = Math.max(...todosY) - minY || 1;

  const escala = Math.min((ANCHO - 2 * MARGEN) / anchoGrafo, (ALTO - 2 * MARGEN) / altoGrafo);
  const desplazamientoX = (ANCHO - anchoGrafo * escala) / 2 - minX * escala;
  const desplazamientoY = (ALTO - altoGrafo * escala) / 2 - minY * escala;

  const enPantalla = (idNodo) => {
    const punto = proyectados.get(idNodo);
    return { x: punto.x * escala + desplazamientoX, y: punto.y * escala + desplazamientoY };
  };

  const lineas = mapa.aristas.map((arista) => {
    const origen = enPantalla(arista.origen);
    const destino = enPantalla(arista.destino);
    return `<line x1="${origen.x.toFixed(1)}" y1="${origen.y.toFixed(1)}" x2="${destino.x.toFixed(1)}" y2="${destino.y.toFixed(1)}" />`;
  }).join("");

  const circulos = mapa.nodos.map((nodo) => {
    const punto = enPantalla(nodo.id);
    let color = COLOR_NODO;
    let radio = 3.2;
    if (nodo.id === mapa.nodoMeta) { color = COLOR_META; radio = 6; }
    else if (nodo.id === mapa.nodoInicioJ1) { color = COLOR_J1; radio = 5; }
    else if (nodo.id === mapa.nodoInicioJ2) { color = COLOR_J2; radio = 5; }
    return `<circle cx="${punto.x.toFixed(1)}" cy="${punto.y.toFixed(1)}" r="${radio}" fill="${color}" />`;
  }).join("");

  return `
    <svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Vista previa del mapa ${mapa.nombre}">
      <g stroke="rgba(143, 155, 181, 0.5)" stroke-width="1.2">${lineas}</g>
      ${circulos}
    </svg>
  `;
}

function crearTarjetaMapa(mapa, alElegir) {
  const puntos = [1, 2, 3]
    .map((nivel) => `<i${nivel <= mapa.dificultad ? ' class="activo"' : ""}></i>`)
    .join("");

  const tarjeta = document.createElement("button");
  tarjeta.className = "mapa-tarjeta";
  tarjeta.innerHTML = `
    <div class="mapa-vista">${crearVistaPreviaSvg(mapa)}</div>
    <div class="mapa-cabecera">
      <span class="mapa-nombre">${mapa.nombre}</span>
      <span class="mapa-dificultad">${puntos}<span>${ETIQUETAS_DIFICULTAD[mapa.dificultad - 1]}</span></span>
    </div>
    <p class="mapa-descripcion">${mapa.descripcion}</p>
    <dl class="mapa-datos">
      <div class="dato"><dt>Nodos</dt><dd>${mapa.nodos.length}</dd></div>
      <div class="dato"><dt>Aristas</dt><dd>${mapa.aristas.length}</dd></div>
      <div class="dato"><dt>Bloqueos</dt><dd>${mapa.bloqueosPorJugador}</dd></div>
    </dl>
  `;
  tarjeta.addEventListener("click", () => alElegir(mapa));
  return tarjeta;
}

export function crearMenu({ mapas, alElegirMapa }) {
  document.body.classList.add("en-menu");

  const menu = document.createElement("div");
  menu.id = "menu";
  menu.innerHTML = `
    <section class="menu-vista" data-vista="portada">
      <h1 class="menu-logo" aria-label="${LOGO}">${crearLogoHtml()}</h1>
      <button class="menu-jugar" data-accion="jugar">Jugar</button>
    </section>

    <section class="menu-vista" data-vista="mapas" hidden>
      <h2 class="menu-titulo">Elige un mapa</h2>
      <div class="menu-lista"></div>
      <button class="boton boton-secundario" data-accion="volver">Volver</button>
    </section>
  `;
  document.body.appendChild(menu);

  const vistaPortada = menu.querySelector('[data-vista="portada"]');
  const vistaMapas = menu.querySelector('[data-vista="mapas"]');
  const lista = menu.querySelector(".menu-lista");

  lista.replaceChildren(...mapas.map((mapa) => crearTarjetaMapa(mapa, alElegirMapa)));

  function mostrarVista(nombre) {
    vistaPortada.hidden = nombre !== "portada";
    vistaMapas.hidden = nombre !== "mapas";
    const primerBoton = (nombre === "portada" ? vistaPortada : vistaMapas).querySelector("button");
    primerBoton?.focus();
  }

  menu.querySelector('[data-accion="jugar"]').addEventListener("click", () => mostrarVista("mapas"));
  menu.querySelector('[data-accion="volver"]').addEventListener("click", () => mostrarVista("portada"));

  function alPulsarTecla(evento) {
    if (evento.key === "Escape" && !vistaMapas.hidden) mostrarVista("portada");
  }
  document.addEventListener("keydown", alPulsarTecla);

  vistaPortada.querySelector("button").focus();

  return {
    cerrar() {
      document.removeEventListener("keydown", alPulsarTecla);
      menu.remove();
      document.body.classList.remove("en-menu");
    },
  };
}