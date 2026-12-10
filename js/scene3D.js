import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const COLORES = {
  nodoNormal: 0x8394b0,
  nodoJugador1: 0x3d8bff,
  nodoJugador2: 0xff4d5e,
  nodoMeta: 0x00e676,
  aristaLibre: 0x5d6b85,
  aristaBloqueada: 0x2b2f36,
  aristaRutaOptima: 0x00e676,
  recorridoJugador1: 0x3d8bff,
  recorridoJugador2: 0xff4d5e,
  fichaInactiva: 0x6b778c,
};

const RADIO_NODO = 0.45;
const RADIO_NODO_META = 0.65;
const RADIO_ARISTA = 0.07;
const RADIO_HALO_NEON = 0.2;
const RADIO_ZONA_DE_CLIC = 0.3;

const ESCALA_ARISTA_ENCENDIDA = 1.5;
const ESCALA_ARISTA_HOVER = 1.8;
const OPACIDAD_PESO_BLOQUEADO = 0; // 0 = el numero tambien desaparece; 0.2 = queda un fantasma tenue

// Etiquetas de los nodos
const ESCALA_ETIQUETA_NODO = 0.65;
const ALTURA_ETIQUETA_NODO = 0.85;

// Pesos de las aristas
const ESCALA_ETIQUETA_PESO = 0.65;
const NOMBRE_FUENTE_PESO = "Libre Baskerville";
const TAMANIO_LETRA_PESO = 52;
const GROSOR_LETRA_PESO = 400; // 400 = normal, 700 = negrilla
const DISTANCIA_PESO_A_LA_ARISTA = 0.34; // que tan separado queda el numero de la linea
const COLOR_TEXTO_PESO = "#eef2fa";

// Neon de la meta
const TAMANIO_RESPLANDOR_META = 4.8;
const VELOCIDAD_PULSO_META = 2.2;

// Fondo espacial
const COLOR_FONDO = 0x05070f;
const INTENSIDAD_NEBULOSA = 0.75;       // 0 = sin nebulosa, 1 = muy marcada
const VELOCIDAD_DERIVA_NEBULOSA = 0.012; // 0 = quieta
const CANTIDAD_ESTRELLAS = 1800;
const PIXEL_RATIO_MAXIMO = 1.5;          // bajalo a 1 si el juego va lento

// ---------- Shaders del fondo ----------
const VERTEX_NEBULOSA = /* glsl */ `
  varying vec3 vDireccion;
  void main() {
    vDireccion = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Ruido fractal (fBm): suma de ruidos a distintas escalas, con deformacion del dominio.
const FRAGMENT_NEBULOSA = /* glsl */ `
  varying vec3 vDireccion;
  uniform float uTiempo;
  uniform float uIntensidad;
  uniform float uDeriva;

  float hash(vec3 p) {
    p = 50.0 * fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float ruido(vec3 x) {
    vec3 entero = floor(x);
    vec3 fraccion = fract(x);
    fraccion = fraccion * fraccion * (3.0 - 2.0 * fraccion);
    return mix(
      mix(mix(hash(entero + vec3(0.0, 0.0, 0.0)), hash(entero + vec3(1.0, 0.0, 0.0)), fraccion.x),
          mix(hash(entero + vec3(0.0, 1.0, 0.0)), hash(entero + vec3(1.0, 1.0, 0.0)), fraccion.x), fraccion.y),
      mix(mix(hash(entero + vec3(0.0, 0.0, 1.0)), hash(entero + vec3(1.0, 0.0, 1.0)), fraccion.x),
          mix(hash(entero + vec3(0.0, 1.0, 1.0)), hash(entero + vec3(1.0, 1.0, 1.0)), fraccion.x), fraccion.y),
      fraccion.z);
  }

  float fractal(vec3 p) {
    float suma = 0.0;
    float amplitud = 0.5;
    for (int octava = 0; octava < 4; octava++) {
      suma += amplitud * ruido(p);
      p = p * 2.03 + vec3(7.1, 3.7, 11.3);
      amplitud *= 0.5;
    }
    return suma;
  }

  void main() {
    vec3 direccion = normalize(vDireccion);
    vec3 p = direccion * 2.4 + vec3(0.0, uTiempo * uDeriva, uTiempo * uDeriva * 0.6);

    float deformacion = fractal(p * 1.2 + 4.0);
    float nube = fractal(p + deformacion * 1.8);
    nube = smoothstep(0.38, 0.88, nube);

    vec3 colorVacio = vec3(0.012, 0.016, 0.04);
    vec3 colorAzul = vec3(0.05, 0.12, 0.34);
    vec3 colorVioleta = vec3(0.26, 0.08, 0.36);
    vec3 colorNebulosa = mix(colorAzul, colorVioleta, smoothstep(0.3, 0.8, deformacion));

    vec3 color = colorVacio + colorNebulosa * nube * uIntensidad;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const VERTEX_ESTRELLAS = /* glsl */ `
  attribute float tamanio;
  attribute float fase;
  attribute float tinte;
  uniform float uTiempo;
  uniform float uPixelRatio;
  varying float vBrillo;
  varying float vTinte;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = tamanio * uPixelRatio;
    vBrillo = 0.75 + 0.25 * sin(uTiempo * 1.5 + fase);
    vTinte = tinte;
  }
`;

const FRAGMENT_ESTRELLAS = /* glsl */ `
  varying float vBrillo;
  varying float vTinte;
  void main() {
    float distancia = length(gl_PointCoord - vec2(0.5));
    float alfa = smoothstep(0.5, 0.0, distancia) * vBrillo;
    vec3 color = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.82), vTinte);
    gl_FragColor = vec4(color, alfa);
  }
`;

// Nebulosa (esfera enorme que sigue a la camara) + estrellas fijas en el espacio.
function crearFondoEspacial(escena, pixelRatio) {
  const materialNebulosa = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTiempo: { value: 0 },
      uIntensidad: { value: INTENSIDAD_NEBULOSA },
      uDeriva: { value: VELOCIDAD_DERIVA_NEBULOSA },
    },
    vertexShader: VERTEX_NEBULOSA,
    fragmentShader: FRAGMENT_NEBULOSA,
  });
  const esferaNebulosa = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), materialNebulosa);
  esferaNebulosa.renderOrder = -10;
  esferaNebulosa.frustumCulled = false;
  escena.add(esferaNebulosa);

  const posiciones = new Float32Array(CANTIDAD_ESTRELLAS * 3);
  const tamanios = new Float32Array(CANTIDAD_ESTRELLAS);
  const fases = new Float32Array(CANTIDAD_ESTRELLAS);
  const tintes = new Float32Array(CANTIDAD_ESTRELLAS);

  for (let indice = 0; indice < CANTIDAD_ESTRELLAS; indice++) {
    // Direccion aleatoria uniforme sobre una esfera, a distancias distintas para dar paralaje.
    const alturaNormalizada = 2 * Math.random() - 1;
    const angulo = Math.random() * Math.PI * 2;
    const radioHorizontal = Math.sqrt(1 - alturaNormalizada * alturaNormalizada);
    const distancia = 110 + Math.random() * 80;

    posiciones[indice * 3] = Math.cos(angulo) * radioHorizontal * distancia;
    posiciones[indice * 3 + 1] = alturaNormalizada * distancia;
    posiciones[indice * 3 + 2] = Math.sin(angulo) * radioHorizontal * distancia;

    tamanios[indice] = 1.0 + Math.pow(Math.random(), 3) * 2.2; // casi todas pequeñas, pocas grandes
    fases[indice] = Math.random() * Math.PI * 2;
    tintes[indice] = Math.random();
  }

  const geometriaEstrellas = new THREE.BufferGeometry();
  geometriaEstrellas.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
  geometriaEstrellas.setAttribute("tamanio", new THREE.BufferAttribute(tamanios, 1));
  geometriaEstrellas.setAttribute("fase", new THREE.BufferAttribute(fases, 1));
  geometriaEstrellas.setAttribute("tinte", new THREE.BufferAttribute(tintes, 1));

  const materialEstrellas = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTiempo: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: VERTEX_ESTRELLAS,
    fragmentShader: FRAGMENT_ESTRELLAS,
  });
  const estrellas = new THREE.Points(geometriaEstrellas, materialEstrellas);
  estrellas.frustumCulled = false;
  escena.add(estrellas);

  return {
    actualizar(camara, segundos) {
      esferaNebulosa.position.copy(camara.position);
      materialNebulosa.uniforms.uTiempo.value = segundos;
      materialEstrellas.uniforms.uTiempo.value = segundos;
    },
  };
}

function crearSprite(lienzo) {
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: textura, depthTest: false })
  );
  sprite.renderOrder = 1;
  return sprite;
}

// Capsula de cristal oscuro con borde fino y texto blanco: solo para los nodos.
function crearEtiquetaNodo(contenido) {
  const texto = String(contenido);
  const anchoLienzo = texto.length > 2 ? 256 : 128;

  const lienzo = document.createElement("canvas");
  lienzo.width = anchoLienzo;
  lienzo.height = 128;
  const contexto = lienzo.getContext("2d");

  contexto.beginPath();
  contexto.roundRect(8, 12, anchoLienzo - 16, 104, 52);
  contexto.fillStyle = "rgba(12, 16, 32, 0.82)";
  contexto.fill();
  contexto.lineWidth = 4;
  contexto.strokeStyle = "rgba(190, 205, 255, 0.45)";
  contexto.stroke();

  contexto.fillStyle = "#ffffff";
  contexto.font = "bold 56px sans-serif";
  contexto.textAlign = "center";
  contexto.textBaseline = "middle";
  contexto.fillText(texto, anchoLienzo / 2, 68);

  const sprite = crearSprite(lienzo);
  sprite.userData.proporcion = anchoLienzo / 128;
  return sprite;
}

// Peso de arista: solo el numero, sin capsula ni contorno.
function crearEtiquetaPeso(valor) {
  const texto = String(valor);
  const lienzo = document.createElement("canvas");
  lienzo.width = 128;
  lienzo.height = 128;
  const contexto = lienzo.getContext("2d");
  const sprite = crearSprite(lienzo);

  const fuente = `${GROSOR_LETRA_PESO} ${TAMANIO_LETRA_PESO}px "${NOMBRE_FUENTE_PESO}"`;

  function dibujar() {
    contexto.clearRect(0, 0, 128, 128);
    contexto.font = `${fuente}, Georgia, serif`;
    contexto.textAlign = "center";
    contexto.textBaseline = "middle";
    contexto.fillStyle = COLOR_TEXTO_PESO;
    contexto.fillText(texto, 64, 66);
    sprite.material.map.needsUpdate = true;
  }

  dibujar();
  // La fuente web carga de forma asincrona: se vuelve a dibujar cuando este lista.
  document.fonts.load(fuente).then(dibujar);

  return sprite;
}

// Resplandor radial (gradiente que se desvanece hacia los bordes) para el neon de la meta.
function crearResplandor(colorHex) {
  const rojo = (colorHex >> 16) & 255;
  const verde = (colorHex >> 8) & 255;
  const azul = colorHex & 255;

  const lienzo = document.createElement("canvas");
  lienzo.width = 256;
  lienzo.height = 256;
  const contexto = lienzo.getContext("2d");

  const gradiente = contexto.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradiente.addColorStop(0, `rgba(${rojo}, ${verde}, ${azul}, 0.95)`);
  gradiente.addColorStop(0.3, `rgba(${rojo}, ${verde}, ${azul}, 0.55)`);
  gradiente.addColorStop(0.65, `rgba(${rojo}, ${verde}, ${azul}, 0.18)`);
  gradiente.addColorStop(1, `rgba(${rojo}, ${verde}, ${azul}, 0)`);
  contexto.fillStyle = gradiente;
  contexto.fillRect(0, 0, 256, 256);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  // Con depthTest activo, la esfera de la meta tapa el centro y solo se ve el aura alrededor.
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textura,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

function colorBaseDeNodo(mapa, idNodo) {
  if (idNodo === mapa.nodoInicioJ1) return COLORES.nodoJugador1;
  if (idNodo === mapa.nodoInicioJ2) return COLORES.nodoJugador2;
  if (idNodo === mapa.nodoMeta) return COLORES.nodoMeta;
  return COLORES.nodoNormal;
}

function crearCilindroEntre(puntoOrigen, puntoDestino, radio, material) {
  const direccion = new THREE.Vector3().subVectors(puntoDestino, puntoOrigen);
  const longitud = direccion.length();

  const malla = new THREE.Mesh(
    new THREE.CylinderGeometry(radio, radio, longitud, 12),
    material
  );
  malla.position.copy(puntoOrigen).addScaledVector(direccion, 0.5);
  malla.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direccion.normalize()
  );
  return malla;
}

// Desplazamiento fijo del numero respecto al punto medio de la arista: hacia arriba,
// perpendicular a la arista. Si la arista es casi vertical, se corre hacia un lado.
function calcularDesplazamientoDePeso(direccionArista) {
  const arriba = new THREE.Vector3(0, 1, 0);
  const desplazamiento = arriba
    .clone()
    .addScaledVector(direccionArista, -arriba.dot(direccionArista));

  if (desplazamiento.lengthSq() < 0.1) {
    desplazamiento.crossVectors(direccionArista, new THREE.Vector3(0, 0, 1));
    if (desplazamiento.lengthSq() < 0.01) {
      desplazamiento.crossVectors(direccionArista, new THREE.Vector3(1, 0, 0));
    }
  }
  return desplazamiento.normalize().multiplyScalar(DISTANCIA_PESO_A_LA_ARISTA);
}

// Crea el tablero 3D y devuelve funciones para pintar nodos, aristas y fichas.
export function crearEscena(contenedor, mapa) {
  const escena = new THREE.Scene();

  const camara = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 600
  );
  camara.position.set(0, 7, 16);

  const pixelRatio = Math.min(window.devicePixelRatio, PIXEL_RATIO_MAXIMO);
  const renderizador = new THREE.WebGLRenderer({ antialias: true });
  renderizador.setClearColor(COLOR_FONDO, 1);
  renderizador.setPixelRatio(pixelRatio);
  renderizador.setSize(window.innerWidth, window.innerHeight);
  contenedor.appendChild(renderizador.domElement);

  const fondoEspacial = crearFondoEspacial(escena, pixelRatio);

  const controles = new OrbitControls(camara, renderizador.domElement);
  controles.enableDamping = true;

  // ---------- Camara que se acomoda al jugador en turno ----------
  // Las distancias se calculan segun el tamaño del grafo, para que sirvan con cualquier mapa.
  const FACTOR_DISTANCIA_CAMARA = 2.4; // mas alto = mas lejos
  const FACTOR_ALTURA_CAMARA = 0.9;
  const VELOCIDAD_CAMARA = 0.07;

  let animandoCamara = false;
  const posicionCamaraDestino = new THREE.Vector3();
  const objetivoCamaraDestino = new THREE.Vector3();

  // Si la persona toca los controles, se cancela la animacion para no pelear con ella.
  controles.addEventListener("start", () => { animandoCamara = false; });

  // En la version de Three.js que usamos, estas luces salen ~π veces mas debiles que en
  // versiones antiguas, por eso se multiplican por π.
  escena.add(new THREE.AmbientLight(0xffffff, Math.PI * 1.0));
  const luzDireccional = new THREE.DirectionalLight(0xffffff, Math.PI * 0.35);
  luzDireccional.position.set(5, 10, 7);
  escena.add(luzDireccional);

  const posicionesPorId = new Map();
  const nodosPorId = new Map();
  const aristasPorId = new Map();
  const objetosInteractivos = [];

  // ---------- Nodos ----------
  for (const nodo of mapa.nodos) {
    const posicion = new THREE.Vector3(nodo.x, nodo.y, nodo.z);
    posicionesPorId.set(nodo.id, posicion);

    const esMeta = nodo.id === mapa.nodoMeta;
    const malla = new THREE.Mesh(
      new THREE.SphereGeometry(esMeta ? RADIO_NODO_META : RADIO_NODO, 32, 32),
      new THREE.MeshStandardMaterial({
        color: colorBaseDeNodo(mapa, nodo.id),
        emissive: esMeta ? COLORES.nodoMeta : 0x000000, // la meta brilla siempre
        emissiveIntensity: 0.7,
      })
    );
    malla.position.copy(posicion);
    malla.userData = { tipo: "nodo", id: nodo.id };
    escena.add(malla);
    objetosInteractivos.push(malla);

    const etiquetaNodo = crearEtiquetaNodo(nodo.id);
    etiquetaNodo.position.copy(posicion).add(new THREE.Vector3(0, ALTURA_ETIQUETA_NODO, 0));
    etiquetaNodo.scale.set(
      ESCALA_ETIQUETA_NODO * etiquetaNodo.userData.proporcion,
      ESCALA_ETIQUETA_NODO,
      1
    );
    escena.add(etiquetaNodo);

    nodosPorId.set(nodo.id, malla);
  }

  // Distancia del nodo mas lejano a la meta: sirve de "tamaño" del grafo.
  const posicionMeta = posicionesPorId.get(mapa.nodoMeta);
  let radioDelGrafo = 0;
  for (const posicion of posicionesPorId.values()) {
    radioDelGrafo = Math.max(radioDelGrafo, posicion.distanceTo(posicionMeta));
  }
  controles.minDistance = radioDelGrafo * 0.8;
  controles.maxDistance = radioDelGrafo * 6;

  // ---------- Neon de la meta ----------
  const materialMeta = nodosPorId.get(mapa.nodoMeta).material;
  const resplandorMeta = crearResplandor(COLORES.nodoMeta);
  resplandorMeta.position.copy(posicionMeta);
  resplandorMeta.scale.setScalar(TAMANIO_RESPLANDOR_META);
  escena.add(resplandorMeta);

  function enfocarNodo(idNodo, { inmediato = false } = {}) {
    const posicionNodo = posicionesPorId.get(idNodo);

    // Direccion horizontal de la meta hacia el nodo: la camara se coloca "detras" del jugador.
    // Se ignora la componente vertical para no quedar justo encima y marear los controles.
    const direccionHaciaAtras = new THREE.Vector3().subVectors(posicionNodo, posicionMeta);
    direccionHaciaAtras.y = 0;
    if (direccionHaciaAtras.lengthSq() < 0.01) direccionHaciaAtras.set(0, 0, 1);
    direccionHaciaAtras.normalize();

    posicionCamaraDestino.copy(posicionNodo)
      .addScaledVector(direccionHaciaAtras, radioDelGrafo * FACTOR_DISTANCIA_CAMARA)
      .add(new THREE.Vector3(0, radioDelGrafo * FACTOR_ALTURA_CAMARA, 0));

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

    const nucleo = crearCilindroEntre(
      puntoOrigen, puntoDestino, RADIO_ARISTA,
      new THREE.MeshStandardMaterial({ color: COLORES.aristaLibre })
    );
    escena.add(nucleo);

    // Halo translucido que da el efecto neon (apagado por defecto). La mezcla aditiva
    // suma luz sobre el fondo oscuro, que es lo que hace parecer un tubo de neon.
    const halo = crearCilindroEntre(
      puntoOrigen, puntoDestino, RADIO_HALO_NEON,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    escena.add(halo);

    // Cilindro invisible y mas grueso: facilita hacer clic en aristas delgadas.
    const zonaDeClic = crearCilindroEntre(
      puntoOrigen, puntoDestino, RADIO_ZONA_DE_CLIC,
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    zonaDeClic.userData = { tipo: "arista", id: arista.id };
    escena.add(zonaDeClic);
    objetosInteractivos.push(zonaDeClic);

    const etiquetaPeso = crearEtiquetaPeso(arista.peso);
    etiquetaPeso.scale.set(ESCALA_ETIQUETA_PESO, ESCALA_ETIQUETA_PESO, 1);
    escena.add(etiquetaPeso);

    // Posicion fija: punto medio de la arista, corrido hacia arriba para no quedar sobre la linea.
    const direccionArista = new THREE.Vector3().subVectors(puntoDestino, puntoOrigen).normalize();
    etiquetaPeso.position
      .lerpVectors(puntoOrigen, puntoDestino, 0.5)
      .add(calcularDesplazamientoDePeso(direccionArista));

    aristasPorId.set(arista.id, { nucleo, halo, zonaDeClic, etiquetaPeso, escalaBase: 1 });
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

  // Las fichas de los jugadores no activos se ven grises y translucidas.
  function resaltarFichas(numerosDeJugadoresActivos) {
    for (const [numeroJugador, ficha] of fichasPorJugador) {
      const esActiva = numerosDeJugadoresActivos.includes(numeroJugador);
      ficha.malla.material.color.setHex(esActiva ? ficha.colorActivo : COLORES.fichaInactiva);
      ficha.malla.material.opacity = esActiva ? 1 : 0.55;
    }
  }

  // ---------- Estilos de nodos ----------
  function colorearNodo(idNodo, color) {
    nodosPorId.get(idNodo).material.color.setHex(color);
  }

  // Brillo del nodo. Con color 0 se apaga; la intensidad (0 a 1) lo atenua.
  // La meta siempre conserva su neon verde, sin importar el color que se pida.
  function brillarNodo(idNodo, colorBrillo, intensidad = 1) {
    const material = nodosPorId.get(idNodo).material;
    if (idNodo === mapa.nodoMeta) {
      material.emissive.setHex(COLORES.nodoMeta);
      return;
    }
    material.emissive.setHex(colorBrillo).multiplyScalar(intensidad);
  }

  // ---------- Estilos de aristas ----------
  function aplicarEscalaDeArista(arista) {
    arista.nucleo.scale.set(arista.escalaBase, 1, arista.escalaBase);
  }

  // Una arista bloqueada desaparece. Esta funcion la vuelve a mostrar y a hacer clicable.
  function mostrarArista(arista) {
    arista.nucleo.visible = true;
    if (!objetosInteractivos.includes(arista.zonaDeClic)) {
      objetosInteractivos.push(arista.zonaDeClic);
    }
  }

  // Arista libre y sin brillo.
  function restaurarArista(idArista) {
    const arista = aristasPorId.get(idArista);
    mostrarArista(arista);
    arista.nucleo.material.color.setHex(COLORES.aristaLibre);
    arista.nucleo.material.emissive.setHex(0x000000);
    arista.halo.material.opacity = 0;
    arista.etiquetaPeso.material.opacity = 1;
    arista.escalaBase = 1;
    aplicarEscalaDeArista(arista);
  }

  // Arista recorrida: efecto neon del color del jugador.
  function encenderArista(idArista, color) {
    const arista = aristasPorId.get(idArista);
    mostrarArista(arista);
    arista.nucleo.material.color.setHex(color);
    arista.nucleo.material.emissive.setHex(color);
    arista.halo.material.color.setHex(color);
    arista.halo.material.opacity = 0.28;
    arista.etiquetaPeso.material.opacity = 1;
    arista.escalaBase = ESCALA_ARISTA_ENCENDIDA;
    aplicarEscalaDeArista(arista);
  }

  // Arista bloqueada: invisible y sin clic. Se nota la ausencia de la linea.
  function marcarAristaBloqueada(idArista) {
    const arista = aristasPorId.get(idArista);
    arista.nucleo.visible = false;
    arista.halo.material.opacity = 0;
    arista.etiquetaPeso.material.opacity = OPACIDAD_PESO_BLOQUEADO;

    const indice = objetosInteractivos.indexOf(arista.zonaDeClic);
    if (indice !== -1) objetosInteractivos.splice(indice, 1);
  }

  // Indica en modo bloquear que aristas se pueden cortar: solo un halo suave.
  function marcarAristaBloqueable(idArista, color) {
    const arista = aristasPorId.get(idArista);
    arista.halo.material.color.setHex(color);
    arista.halo.material.opacity = 0.3;
  }

  // ---------- Interaccion con el raton (Raycaster) ----------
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

  // Hover: los nodos crecen un poco y las aristas se engrosan.
  function resaltar(objetivo, activo) {
    if (!objetivo) return;
    if (objetivo.tipo === "nodo") {
      nodosPorId.get(objetivo.id).scale.setScalar(activo ? 1.25 : 1);
    } else {
      const arista = aristasPorId.get(objetivo.id);
      const factor = arista.escalaBase * (activo ? ESCALA_ARISTA_HOVER : 1);
      arista.nucleo.scale.set(factor, 1, factor);
    }
  }

  function limpiarResaltado() {
    resaltar(objetivoResaltado, false);
    objetivoResaltado = null;
    renderizador.domElement.style.cursor = "default";
  }

  // tipoPermitido: funcion que devuelve "nodo" o "arista" segun el modo actual.
  // esResaltable: decide si el hover y el cursor de mano se muestran para ese objetivo.
  function activarInteraccion({ alClic, tipoPermitido, esResaltable = () => true }) {
    const lienzo = renderizador.domElement;
    let inicioX = 0;
    let inicioY = 0;

    lienzo.addEventListener("pointerdown", (evento) => {
      inicioX = evento.clientX;
      inicioY = evento.clientY;
    });

    // Si casi no hubo desplazamiento entre pulsar y soltar, es un clic y no un arrastre de camara.
    lienzo.addEventListener("pointerup", (evento) => {
      const desplazamiento = Math.hypot(evento.clientX - inicioX, evento.clientY - inicioY);
      if (desplazamiento > 5) return;
      const objetivo = objetoBajoElRaton(evento, tipoPermitido());
      if (objetivo) alClic(objetivo);
    });

    lienzo.addEventListener("pointermove", (evento) => {
      const candidato = objetoBajoElRaton(evento, tipoPermitido());
      const objetivo = candidato && esResaltable(candidato) ? candidato : null;
      if (objetivo?.id === objetivoResaltado?.id) return;
      resaltar(objetivoResaltado, false);
      resaltar(objetivo, true);
      objetivoResaltado = objetivo;
      lienzo.style.cursor = objetivo ? "pointer" : "default";
    });
  }

  // ---------- Bucle de animacion y redimensionado ----------
  window.addEventListener("resize", () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
  });

  function animar() {
    const segundos = performance.now() / 1000;

    for (const ficha of fichasPorJugador.values()) {
      ficha.malla.position.lerp(ficha.posicionDestino, 0.15);
    }
    if (animandoCamara) {
      camara.position.lerp(posicionCamaraDestino, VELOCIDAD_CAMARA);
      controles.target.lerp(objetivoCamaraDestino, VELOCIDAD_CAMARA);
      if (camara.position.distanceTo(posicionCamaraDestino) < 0.02) animandoCamara = false;
    }

    // Pulso del neon de la meta: el brillo y el aura "respiran".
    const pulso = 0.5 + 0.5 * Math.sin(segundos * VELOCIDAD_PULSO_META);
    materialMeta.emissiveIntensity = 0.8 + 0.5 * pulso;
    resplandorMeta.material.opacity = 0.65 + 0.35 * pulso;
    resplandorMeta.scale.setScalar(TAMANIO_RESPLANDOR_META * (0.95 + 0.1 * pulso));

    controles.update();
    fondoEspacial.actualizar(camara, segundos);
    renderizador.render(escena, camara);
    requestAnimationFrame(animar);
  }
  animar();

  return {
    escena, camara, renderizador,
    colorearNodo, brillarNodo,
    restaurarArista, encenderArista, marcarAristaBloqueada, marcarAristaBloqueable,
    moverFicha, resaltarFichas, enfocarNodo,
    activarInteraccion, limpiarResaltado,
  };
  
}
// ---------- Escena del menu: solo el fondo espacial, con la camara girando muy despacio ----------
export function crearEscenaMenu(contenedor) {
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 600
  );

  const pixelRatio = Math.min(window.devicePixelRatio, PIXEL_RATIO_MAXIMO);
  const renderizador = new THREE.WebGLRenderer({ antialias: true });
  renderizador.setClearColor(COLOR_FONDO, 1);
  renderizador.setPixelRatio(pixelRatio);
  renderizador.setSize(window.innerWidth, window.innerHeight);
  contenedor.appendChild(renderizador.domElement);

  const fondoEspacial = crearFondoEspacial(escena, pixelRatio);

  const VELOCIDAD_GIRO = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.02;

  function ajustarTamanio() {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener("resize", ajustarTamanio);

  let idAnimacion = 0;
  function animar() {
    const segundos = performance.now() / 1000;
    camara.rotation.y = segundos * VELOCIDAD_GIRO;
    camara.rotation.x = Math.sin(segundos * 0.05) * 0.15 * (VELOCIDAD_GIRO > 0 ? 1 : 0);
    fondoEspacial.actualizar(camara, segundos);
    renderizador.render(escena, camara);
    idAnimacion = requestAnimationFrame(animar);
  }
  animar();

  // Al empezar la partida se libera todo lo del menu para que no siga dibujando.
  function destruir() {
    cancelAnimationFrame(idAnimacion);
    window.removeEventListener("resize", ajustarTamanio);
    escena.traverse((objeto) => {
      objeto.geometry?.dispose();
      objeto.material?.dispose();
    });
    renderizador.dispose();
    renderizador.domElement.remove();
  }

  return { destruir };
}
