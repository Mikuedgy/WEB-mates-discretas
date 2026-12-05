import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const COLORES = {
  fondo: 0x0d1117,
  nodoNormal: 0x8b9bb4,
  nodoJugador1: 0x2f81f7,
  nodoJugador2: 0xf0883e,
  nodoMeta: 0x3fb950,
  aristaLibre: 0x6e7681,
  aristaBloqueada: 0xf85149,
  aristaRutaOptima: 0x3fb950,
};

const RADIO_NODO = 0.45;
const RADIO_NODO_META = 0.65;
const RADIO_ARISTA = 0.07;

// Etiqueta de texto como sprite: siempre mira a la camara.
function crearEtiqueta(contenido, colorFondo = "rgba(13, 17, 23, 0.8)") {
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

function colorDeNodo(mapa, idNodo) {
  if (idNodo === mapa.nodoInicioJ1) return COLORES.nodoJugador1;
  if (idNodo === mapa.nodoInicioJ2) return COLORES.nodoJugador2;
  if (idNodo === mapa.nodoMeta) return COLORES.nodoMeta;
  return COLORES.nodoNormal;
}

// Cilindro que une dos puntos en el espacio.
function crearCilindroEntre(puntoOrigen, puntoDestino, color) {
  const direccion = new THREE.Vector3().subVectors(puntoDestino, puntoOrigen);
  const longitud = direccion.length();

  const malla = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIO_ARISTA, RADIO_ARISTA, longitud, 12),
    new THREE.MeshStandardMaterial({ color })
  );
  malla.position.copy(puntoOrigen).addScaledVector(direccion, 0.5);
  // El cilindro nace alineado con el eje Y; lo rotamos hacia la dirección de la arista.
  malla.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direccion.normalize()
  );
  return malla;
}

export function crearEscena(contenedor, mapa) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLORES.fondo);

  const camara = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 200
  );
  camara.position.set(0, 7, 16);

  const renderizador = new THREE.WebGLRenderer({ antialias: true });
  renderizador.setPixelRatio(window.devicePixelRatio);
  renderizador.setSize(window.innerWidth, window.innerHeight);
  contenedor.appendChild(renderizador.domElement);

  const controles = new OrbitControls(camara, renderizador.domElement);
  controles.enableDamping = true;

  escena.add(new THREE.AmbientLight(0xffffff, 0.6));
  const luzDireccional = new THREE.DirectionalLight(0xffffff, 1.2);
  luzDireccional.position.set(5, 10, 7);
  escena.add(luzDireccional);

  // ---------- Nodos ----------
  const posicionesPorId = new Map();
  const nodosPorId = new Map();

  for (const nodo of mapa.nodos) {
    const posicion = new THREE.Vector3(nodo.x, nodo.y, nodo.z);
    posicionesPorId.set(nodo.id, posicion);

    const esMeta = nodo.id === mapa.nodoMeta;
    const malla = new THREE.Mesh(
      new THREE.SphereGeometry(esMeta ? RADIO_NODO_META : RADIO_NODO, 32, 32),
      new THREE.MeshStandardMaterial({ color: colorDeNodo(mapa, nodo.id) })
    );
    malla.position.copy(posicion);
    malla.userData = { tipo: "nodo", id: nodo.id }; // lo usara el Raycaster despues
    escena.add(malla);

    const etiquetaNodo = crearEtiqueta(nodo.id);
    etiquetaNodo.position.copy(posicion).add(new THREE.Vector3(0, 1.0, 0));
    etiquetaNodo.scale.set(0.9 * etiquetaNodo.userData.proporcion, 0.9, 1);
    escena.add(etiquetaNodo);

    nodosPorId.set(nodo.id, malla);
  }

  // ---------- Aristas ----------
  const aristasPorId = new Map();

  for (const arista of mapa.aristas) {
    const puntoOrigen = posicionesPorId.get(arista.origen);
    const puntoDestino = posicionesPorId.get(arista.destino);

    const malla = crearCilindroEntre(puntoOrigen, puntoDestino, COLORES.aristaLibre);
    malla.userData = { tipo: "arista", id: arista.id };
    escena.add(malla);

    const etiquetaPeso = crearEtiqueta(arista.peso, "rgba(47, 129, 247, 0.85)");
    etiquetaPeso.position.lerpVectors(puntoOrigen, puntoDestino, 0.5);
    etiquetaPeso.scale.set(0.8, 0.8, 1);
    escena.add(etiquetaPeso);

    aristasPorId.set(arista.id, { malla, etiquetaPeso });
  }

  // ---------- Utilidades que usara el resto del juego ----------
  function colorearArista(idArista, color) {
    aristasPorId.get(idArista).malla.material.color.setHex(color);
  }

  function colorearNodo(idNodo, color) {
    nodosPorId.get(idNodo).material.color.setHex(color);
  }

  // ---------- Bucle de animacion y redimensionado ----------
  window.addEventListener("resize", () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
  });

  function animar() {
    controles.update();
    renderizador.render(escena, camara);
    requestAnimationFrame(animar);
  }
  animar();

  return {
    escena, camara, renderizador,
    nodosPorId, aristasPorId,
    colorearArista, colorearNodo,
  };
}