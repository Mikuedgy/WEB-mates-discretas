import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const COLORES = {
  nodoNormal: 0x7d8799,
  nodoJugador1: 0x2f81f7,
  nodoJugador2: 0xf0883e,
  nodoMeta: 0x2da44e,
  aristaLibre: 0xb4bcc8,
  aristaBloqueada: 0xe5484d,
  aristaRutaOptima: 0x2da44e,
  recorridoJugador1: 0x2f81f7,
  recorridoJugador2: 0xf0883e,
  fichaInactiva: 0xaab2bf,
};

const RADIO_NODO = 0.45;
const RADIO_NODO_META = 0.65;
const RADIO_ARISTA = 0.07;
const RADIO_ZONA_DE_CLIC = 0.3;

function crearEtiqueta(contenido, colorFondo = "rgba(31, 41, 55, 0.9)") {
  const texto = String(contenido);
  const anchoLienzo = texto.length > 2 ? 256 : 128;

  const lienzo = document.createElement("canvas");
  lienzo.width = anchoLienzo;
  lienzo.height = 128;
  const contexto = lienzo.getContext("2d");

  contexto.fillStyle = colorFondo;
  contexto.beginPath();
  contexto.roundRect(8, 12, anchoLienzo - 16, 104, 52);
  contexto.fill();

  contexto.fillStyle = "#ffffff";
  contexto.font = "bold 56px sans-serif";
  contexto.textAlign = "center";
  contexto.textBaseline = "middle";
  contexto.fillText(texto, anchoLienzo / 2, 68);

  const material = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(lienzo),
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 1;
  sprite.userData.proporcion = anchoLienzo / 128;
  return sprite;
}

function colorBaseDeNodo(mapa, idNodo) {
  if (idNodo === mapa.nodoInicioJ1) return COLORES.nodoJugador1;
  if (idNodo === mapa.nodoInicioJ2) return COLORES.nodoJugador2;
  if (idNodo === mapa.nodoMeta) return COLORES.nodoMeta;
  return COLORES.nodoNormal;
}

function crearCilindroEntre(puntoOrigen, puntoDestino, color, radio = RADIO_ARISTA) {
  const direccion = new THREE.Vector3().subVectors(puntoDestino, puntoOrigen);
  const longitud = direccion.length();

  const malla = new THREE.Mesh(
    new THREE.CylinderGeometry(radio, radio, longitud, 12),
    new THREE.MeshStandardMaterial({ color })
  );
  malla.position.copy(puntoOrigen).addScaledVector(direccion, 0.5);
  malla.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direccion.normalize()
  );
  return malla;
}

export function crearEscena(contenedor, mapa) {
  const escena = new THREE.Scene();

  const camara = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 200
  );
  camara.position.set(0, 7, 16);

  const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderizador.setClearColor(0x000000, 0);
  renderizador.setPixelRatio(window.devicePixelRatio);
  renderizador.setSize(window.innerWidth, window.innerHeight);
  contenedor.appendChild(renderizador.domElement);

  const controles = new OrbitControls(camara, renderizador.domElement);
  controles.enableDamping = true;

  // ---------- Cámara que se acomoda al jugador en turno ----------
  const DISTANCIA_DETRAS_DEL_NODO = 9;
  const ALTURA_CAMARA = 3.5;
  const VELOCIDAD_CAMARA = 0.07;

  let animandoCamara = false;
  const posicionCamaraDestino = new THREE.Vector3();
  const objetivoCamaraDestino = new THREE.Vector3();

  // Si la persona toca los controles, se cancela la animación para no pelear con ella.
  controles.addEventListener("start", () => { animandoCamara = false; });

  escena.add(new THREE.AmbientLight(0xffffff, 0.6));
  const luzDireccional = new THREE.DirectionalLight(0xffffff, 1.2);
  luzDireccional.position.set(5, 10, 7);
  escena.add(luzDireccional);

  const posicionesPorId = new Map();
  const nodosPorId = new Map();
  const coloresBasePorNodo = new Map();
  const aristasPorId = new Map();
  const objetosInteractivos = [];

  // ---------- Nodos ----------
  for (const nodo of mapa.nodos) {
    const posicion = new THREE.Vector3(nodo.x, nodo.y, nodo.z);
    posicionesPorId.set(nodo.id, posicion);

    const colorBase = colorBaseDeNodo(mapa, nodo.id);
    coloresBasePorNodo.set(nodo.id, colorBase);

    const esMeta = nodo.id === mapa.nodoMeta;
    const malla = new THREE.Mesh(
      new THREE.SphereGeometry(esMeta ? RADIO_NODO_META : RADIO_NODO, 32, 32),
      new THREE.MeshStandardMaterial({ color: colorBase, emissiveIntensity: 0.7 })
    );
    malla.position.copy(posicion);
    malla.userData = { tipo: "nodo", id: nodo.id };
    escena.add(malla);
    objetosInteractivos.push(malla);

    const etiquetaNodo = crearEtiqueta(nodo.id);
    etiquetaNodo.position.copy(posicion).add(new THREE.Vector3(0, 1.0, 0));
    etiquetaNodo.scale.set(0.9 * etiquetaNodo.userData.proporcion, 0.9, 1);
    escena.add(etiquetaNodo);

    nodosPorId.set(nodo.id, malla);
  }

  function enfocarNodo(idNodo, { inmediato = false } = {}) {
    const posicionNodo = posicionesPorId.get(idNodo);
    const posicionMeta = posicionesPorId.get(mapa.nodoMeta);

    // Dirección horizontal de la meta hacia el nodo: la cámara se coloca "detrás" del jugador.
    // Se ignora la componente vertical para no quedar justo encima y marear los controles.
    const direccionHaciaAtras = new THREE.Vector3().subVectors(posicionNodo, posicionMeta);
    direccionHaciaAtras.y = 0;
    if (direccionHaciaAtras.lengthSq() < 0.01) direccionHaciaAtras.set(0, 0, 1);
    direccionHaciaAtras.normalize();

    posicionCamaraDestino.copy(posicionNodo)
      .addScaledVector(direccionHaciaAtras, DISTANCIA_DETRAS_DEL_NODO)
      .add(new THREE.Vector3(0, ALTURA_CAMARA, 0));

    // Se mira al punto medio entre el jugador y la meta, para ver ambos.
    objetivoCamaraDestino.lerpVectors(posicionNodo, posicionMeta, 0.5);

    if (inmediato) {
      camara.position.copy(posicionCamaraDestino);
      controles.target.copy(objetivoCamaraDestino);
      animandoCamara = false;
    } else {
      animandoCamara = true;
    }
  }

  // ---------- Aristas ----------
  for (const arista of mapa.aristas) {
    const puntoOrigen = posicionesPorId.get(arista.origen);
    const puntoDestino = posicionesPorId.get(arista.destino);

    const malla = crearCilindroEntre(puntoOrigen, puntoDestino, COLORES.aristaLibre);
    malla.userData = { tipo: "arista", id: arista.id };
    escena.add(malla);

    // Cilindro invisible y más grueso: facilita hacer clic en aristas delgadas.
    const zonaDeClic = crearCilindroEntre(puntoOrigen, puntoDestino, 0xffffff, RADIO_ZONA_DE_CLIC);
    zonaDeClic.material.transparent = true;
    zonaDeClic.material.opacity = 0;
    zonaDeClic.material.depthWrite = false;
    zonaDeClic.userData = { tipo: "arista", id: arista.id };
    escena.add(zonaDeClic);
    objetosInteractivos.push(zonaDeClic);

    const etiquetaPeso = crearEtiqueta(arista.peso, "rgba(47, 129, 247, 0.85)");
    etiquetaPeso.position.lerpVectors(puntoOrigen, puntoDestino, 0.5);
    etiquetaPeso.scale.set(0.8, 0.8, 1);
    escena.add(etiquetaPeso);

    aristasPorId.set(arista.id, { malla, etiquetaPeso });
  }

  // ---------- Fichas de los jugadores (anillos que se deslizan) ----------
  const fichasPorJugador = new Map();

  function crearFicha(numeroJugador, idNodoInicial, color, radioAnillo) {
    const malla = new THREE.Mesh(
      new THREE.TorusGeometry(radioAnillo, 0.06, 12, 48),
      new THREE.MeshBasicMaterial({ color, transparent: true })
    );
    malla.rotation.x = Math.PI / 2;
    malla.position.copy(posicionesPorId.get(idNodoInicial));
    escena.add(malla);
    fichasPorJugador.set(numeroJugador, {
      malla,
      colorActivo: color,
      posicionDestino: malla.position.clone(),
    });
  }

  crearFicha(1, mapa.nodoInicioJ1, COLORES.recorridoJugador1, 0.8);
  crearFicha(2, mapa.nodoInicioJ2, COLORES.recorridoJugador2, 0.95);

  function moverFicha(numeroJugador, idNodoDestino) {
    fichasPorJugador.get(numeroJugador).posicionDestino
      .copy(posicionesPorId.get(idNodoDestino));
  }

  // Las fichas de los jugadores no activos se ven grises y translúcidas.
  function resaltarFichas(numerosDeJugadoresActivos) {
    for (const [numeroJugador, ficha] of fichasPorJugador) {
      const esActiva = numerosDeJugadoresActivos.includes(numeroJugador);
      ficha.malla.material.color.setHex(esActiva ? ficha.colorActivo : COLORES.fichaInactiva);
      ficha.malla.material.opacity = esActiva ? 1 : 0.55;
    }
  }

  // ---------- Utilidades de color ----------
  function colorearArista(idArista, color) {
    aristasPorId.get(idArista).malla.material.color.setHex(color);
  }

  function colorearNodo(idNodo, color) {
    nodosPorId.get(idNodo).material.color.setHex(color);
  }

  function restaurarNodo(idNodo) {
    colorearNodo(idNodo, coloresBasePorNodo.get(idNodo));
  }

  // Brillo del nodo: pasa 0 para apagarlo.
  function brillarNodo(idNodo, colorBrillo) {
    nodosPorId.get(idNodo).material.emissive.setHex(colorBrillo);
  }

  // ---------- Interacción con el ratón (Raycaster) ----------
  const raycaster = new THREE.Raycaster();
  const posicionRaton = new THREE.Vector2();
  let objetivoResaltado = null;

  function objetoBajoElRaton(evento, tipoPermitido) {
    const rectangulo = renderizador.domElement.getBoundingClientRect();
    posicionRaton.x = ((evento.clientX - rectangulo.left) / rectangulo.width) * 2 - 1;
    posicionRaton.y = -((evento.clientY - rectangulo.top) / rectangulo.height) * 2 + 1;
    raycaster.setFromCamera(posicionRaton, camara);
    const impactos = raycaster.intersectObjects(objetosInteractivos)
      .filter((impacto) => impacto.object.userData.tipo === tipoPermitido);
    return impactos.length > 0 ? impactos[0].object.userData : null;
  }

  // Hover: los nodos crecen un poco y las aristas se iluminan.
  function resaltar(objetivo, activo) {
    if (!objetivo) return;
    if (objetivo.tipo === "nodo") {
      nodosPorId.get(objetivo.id).scale.setScalar(activo ? 1.25 : 1);
    } else {
      aristasPorId.get(objetivo.id).malla.material.emissive.setHex(activo ? 0x555555 : 0x000000);
    }
  }

  function limpiarResaltado() {
    resaltar(objetivoResaltado, false);
    objetivoResaltado = null;
    renderizador.domElement.style.cursor = "default";
  }

  // tipoPermitido: función que devuelve "nodo" o "arista" según el modo actual.
  function activarInteraccion({ alClic, tipoPermitido }) {
    const lienzo = renderizador.domElement;
    let inicioX = 0;
    let inicioY = 0;

    lienzo.addEventListener("pointerdown", (evento) => {
      inicioX = evento.clientX;
      inicioY = evento.clientY;
    });

    // Si casi no hubo desplazamiento entre pulsar y soltar, es un clic y no un arrastre de cámara.
    lienzo.addEventListener("pointerup", (evento) => {
      const desplazamiento = Math.hypot(evento.clientX - inicioX, evento.clientY - inicioY);
      if (desplazamiento > 5) return;
      const objetivo = objetoBajoElRaton(evento, tipoPermitido());
      if (objetivo) alClic(objetivo);
    });

    lienzo.addEventListener("pointermove", (evento) => {
      const objetivo = objetoBajoElRaton(evento, tipoPermitido());
      if (objetivo?.id === objetivoResaltado?.id) return;
      resaltar(objetivoResaltado, false);
      resaltar(objetivo, true);
      objetivoResaltado = objetivo;
      lienzo.style.cursor = objetivo ? "pointer" : "default";
    });
  }

  // ---------- Bucle de animación y redimensionado ----------
  window.addEventListener("resize", () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
  });

  function animar() {
    for (const ficha of fichasPorJugador.values()) {
      ficha.malla.position.lerp(ficha.posicionDestino, 0.15);
    }
    if (animandoCamara) {
      camara.position.lerp(posicionCamaraDestino, VELOCIDAD_CAMARA);
      controles.target.lerp(objetivoCamaraDestino, VELOCIDAD_CAMARA);
      if (camara.position.distanceTo(posicionCamaraDestino) < 0.02) animandoCamara = false;
    }
    controles.update();
    renderizador.render(escena, camara);
    requestAnimationFrame(animar);
  }
  animar();

  return {
    escena, camara, renderizador,
    colorearArista, colorearNodo, restaurarNodo, brillarNodo,
    moverFicha, resaltarFichas, enfocarNodo,
    activarInteraccion, limpiarResaltado,
  };
}