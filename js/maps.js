// Cada mapa describe un grafo no dirigido con posiciones 3D.
//
// Para que la partida sea justa, el costo minimo desde nodoInicioJ1 y desde nodoInicioJ2
// hasta la meta debe ser igual. Por eso los mapas se escriben con crearMapaSimetrico:
// solo se describe la mitad de J1 (x < 0) y la mitad de J2 sale como su reflejo (x -> -x).

// izquierda: nodos del lado de J1. Cada uno trae el id de su reflejo ("espejo") en el lado de J2.
// centro: nodos sobre el plano x = 0 (incluida la meta). Son su propio reflejo.
// aristas: [nodoA, nodoB, peso] con nodos de la mitad izquierda o del centro.
//          Se reflejan solas; una arista entre un nodo y su espejo es un puente entre los dos lados.
function crearMapaSimetrico({
  id, nombre, dificultad, descripcion, bloqueosPorJugador, izquierda, centro, aristas,
}) {
  const espejoDe = new Map();
  const nodos = [];

  for (const { id: idIzquierdo, espejo, x, y, z } of izquierda) {
    nodos.push({ id: idIzquierdo, x, y, z });
    nodos.push({ id: espejo, x: -x, y, z });
    espejoDe.set(idIzquierdo, espejo);
    espejoDe.set(espejo, idIzquierdo);
  }
  for (const nodo of centro) {
    nodos.push({ ...nodo });
    espejoDe.set(nodo.id, nodo.id);
  }

  const clavesUsadas = new Set();
  const listaAristas = [];
  function agregarArista(idNodoA, idNodoB, peso) {
    const clave = [idNodoA, idNodoB].sort().join("|");
    if (clavesUsadas.has(clave)) return; // el reflejo de la arista es ella misma
    clavesUsadas.add(clave);
    listaAristas.push({
      id: `e${listaAristas.length + 1}`,
      origen: idNodoA,
      destino: idNodoB,
      peso,
      bloqueada: false,
    });
  }

  for (const [idNodoA, idNodoB, peso] of aristas) {
    agregarArista(idNodoA, idNodoB, peso);
    agregarArista(espejoDe.get(idNodoA), espejoDe.get(idNodoB), peso);
  }

  return {
    id, nombre, dificultad, descripcion, bloqueosPorJugador,
    nodoInicioJ1: "A",
    nodoInicioJ2: "B",
    nodoMeta: "META",
    nodos,
    aristas: listaAristas,
  };
}

// ---------- Mapa 1: facil ----------
const MAPA_CRISTAL = crearMapaSimetrico({
  id: "cristal",
  nombre: "Cristal",
  dificultad: 1,
  descripcion: "Pocos caminos y dos nodos compartidos arriba y abajo. Ideal para aprender las reglas.",
  bloqueosPorJugador: 2,
  izquierda: [
    { id: "A", espejo: "B", x: -8, y: 0, z: 0 },
    { id: "1", espejo: "2", x: -5, y: 3, z: 1 },
    { id: "3", espejo: "4", x: -5, y: -3, z: -1 },
  ],
  centro: [
    { id: "META", x: 0, y: 0, z: 0 },
    { id: "5", x: 0, y: 5, z: 0 },
    { id: "6", x: 0, y: -5, z: 0 },
  ],
  aristas: [
    ["A", "1", 3], ["A", "3", 2], ["1", "3", 1],
    ["1", "META", 5], ["3", "META", 6],
    ["1", "5", 2], ["3", "6", 2],
    ["5", "META", 4], ["6", "META", 3],
  ],
});

// ---------- Mapa 2: medio ----------
const MAPA_CONSTELACION = crearMapaSimetrico({
  id: "constelacion",
  nombre: "Constelación",
  dificultad: 2,
  descripcion: "Dos puentes entre los lados y dos nodos centrales. Los atajos engañan: mira el peso total.",
  bloqueosPorJugador: 3,
  izquierda: [
    { id: "A", espejo: "B", x: -10, y: 0, z: 0 },
    { id: "1", espejo: "2", x: -7, y: 4, z: 2 },
    { id: "3", espejo: "4", x: -7, y: -4, z: -2 },
    { id: "5", espejo: "6", x: -3.5, y: 3, z: -3 },
    { id: "7", espejo: "8", x: -3.5, y: -3, z: 3 },
  ],
  centro: [
    { id: "META", x: 0, y: 0, z: 0 },
    { id: "9", x: 0, y: 5, z: 0 },
    { id: "10", x: 0, y: -5, z: 0 },
  ],
  aristas: [
    ["A", "1", 2], ["A", "3", 3],
    ["1", "5", 3], ["1", "9", 4],
    ["3", "7", 2], ["3", "10", 3],
    ["5", "META", 5], ["7", "META", 5],
    ["5", "9", 1], ["7", "10", 2],
    ["9", "META", 3], ["10", "META", 4],
    ["5", "6", 3], ["7", "8", 3], // puentes entre los dos lados
  ],
});

// ---------- Mapa 3: dificil ----------
const MAPA_HIPERCUBO = crearMapaSimetrico({
  id: "hipercubo",
  nombre: "Hipercubo",
  dificultad: 3,
  descripcion: "Un cubo dentro de otro y una meta con solo cuatro entradas. El camino directo no es el mejor.",
  bloqueosPorJugador: 3,
  izquierda: [
    // cubo exterior
    { id: "A", espejo: "B", x: -8, y: 5, z: 5 },
    { id: "1", espejo: "2", x: -8, y: 5, z: -5 },
    { id: "3", espejo: "4", x: -8, y: -5, z: -5 },
    { id: "5", espejo: "6", x: -8, y: -5, z: 5 },
    // cubo interior
    { id: "7", espejo: "8", x: -3.5, y: 3, z: 3 },
    { id: "9", espejo: "10", x: -3.5, y: 3, z: -3 },
    { id: "11", espejo: "12", x: -3.5, y: -3, z: -3 },
    { id: "13", espejo: "14", x: -3.5, y: -3, z: 3 },
  ],
  centro: [
    { id: "META", x: 0, y: 0, z: 0 },
  ],
  aristas: [
    // cubo exterior
    ["A", "1", 2], ["1", "3", 3], ["3", "5", 2], ["5", "A", 3],
    // conexiones entre los dos cubos
    ["A", "7", 4], ["1", "9", 3], ["3", "11", 4], ["5", "13", 3],
    // cubo interior
    ["7", "9", 2], ["9", "11", 1], ["11", "13", 2], ["13", "7", 1],
    // puentes entre los dos lados
    ["7", "8", 3], ["9", "10", 2], ["11", "12", 3], ["13", "14", 2],
    // entradas a la meta
    ["7", "META", 8], ["11", "META", 5],
  ],
});

export const MAPAS = [MAPA_CRISTAL, MAPA_CONSTELACION, MAPA_HIPERCUBO];