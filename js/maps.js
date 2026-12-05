// Cada mapa describe un grafo no dirigido con posiciones 3D.
// Simetria: el costo minimo desde nodoInicioJ1 y desde nodoInicioJ2 hasta la meta debe ser igual.

export const MAPA_SENCILLO = {
  id: "mapa_1",
  nombre: "Octaedro Central (Sencillo)",
  bloqueosPorJugador: 2,
  nodoInicioJ1: "A",
  nodoInicioJ2: "B",
  nodoMeta: "META",
  nodos: [
    { id: "A",    x: -6, y:  0, z:  0 },
    { id: "B",    x:  6, y:  0, z:  0 },
    { id: "N1",   x: -3, y:  3, z:  2 },
    { id: "N2",   x: -3, y: -3, z: -2 },
    { id: "N3",   x:  3, y:  3, z: -2 },
    { id: "N4",   x:  3, y: -3, z:  2 },
    { id: "META", x:  0, y:  0, z:  0 },
  ],
  aristas: [
    // Lado de J1
    { id: "e1", origen: "A",  destino: "N1",   peso: 4, bloqueada: false },
    { id: "e2", origen: "A",  destino: "N2",   peso: 2, bloqueada: false },
    { id: "e3", origen: "N1", destino: "META", peso: 3, bloqueada: false },
    { id: "e4", origen: "N2", destino: "META", peso: 5, bloqueada: false },
    // Lado de J2 (reflejo)
    { id: "e5", origen: "B",  destino: "N3",   peso: 4, bloqueada: false },
    { id: "e6", origen: "B",  destino: "N4",   peso: 2, bloqueada: false },
    { id: "e7", origen: "N3", destino: "META", peso: 3, bloqueada: false },
    { id: "e8", origen: "N4", destino: "META", peso: 5, bloqueada: false },
  ],
};

export const MAPAS = [MAPA_SENCILLO];