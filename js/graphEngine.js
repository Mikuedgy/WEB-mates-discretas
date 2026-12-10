// Logica pura del juego: sin DOM ni Three.js, para poder probarla en Node.

// ---------- Cola de prioridad (min-heap) ----------
class ColaDePrioridad {
  constructor() {
    this.elementos = [];
  }

  estaVacia() {
    return this.elementos.length === 0;
  }

  insertar(nodo, prioridad) {
    this.elementos.push({ nodo, prioridad });
    this.#subir(this.elementos.length - 1);
  }

  extraerMinimo() {
    const minimo = this.elementos[0];
    const ultimo = this.elementos.pop();
    if (this.elementos.length > 0) {
      this.elementos[0] = ultimo;
      this.#bajar(0);
    }
    return minimo;
  }

  #subir(indiceActual) {
    while (indiceActual > 0) {
      const indicePadre = Math.floor((indiceActual - 1) / 2);
      if (this.elementos[indicePadre].prioridad <= this.elementos[indiceActual].prioridad) break;
      this.#intercambiar(indicePadre, indiceActual);
      indiceActual = indicePadre;
    }
  }

  #bajar(indiceActual) {
    const cantidad = this.elementos.length;
    while (true) {
      const indiceIzquierdo = 2 * indiceActual + 1;
      const indiceDerecho = 2 * indiceActual + 2;
      let indiceMenor = indiceActual;

      if (indiceIzquierdo < cantidad &&
          this.elementos[indiceIzquierdo].prioridad < this.elementos[indiceMenor].prioridad) {
        indiceMenor = indiceIzquierdo;
      }
      if (indiceDerecho < cantidad &&
          this.elementos[indiceDerecho].prioridad < this.elementos[indiceMenor].prioridad) {
        indiceMenor = indiceDerecho;
      }
      if (indiceMenor === indiceActual) break;
      this.#intercambiar(indiceActual, indiceMenor);
      indiceActual = indiceMenor;
    }
  }

  #intercambiar(indiceA, indiceB) {
    [this.elementos[indiceA], this.elementos[indiceB]] =
      [this.elementos[indiceB], this.elementos[indiceA]];
  }
}

// ---------- Grafo ----------
export class Grafo {
  constructor(mapa) {
    this.mapa = mapa;
    this.aristasPorId = new Map(mapa.aristas.map((arista) => [arista.id, arista]));
  }

  // Aristas no bloqueadas que salen de un nodo (el grafo es no dirigido).
  vecinos(idNodo) {
    const listaVecinos = [];
    for (const arista of this.mapa.aristas) {
      if (arista.bloqueada) continue;
      if (arista.origen === idNodo) {
        listaVecinos.push({ idNodo: arista.destino, peso: arista.peso, idArista: arista.id });
      } else if (arista.destino === idNodo) {
        listaVecinos.push({ idNodo: arista.origen, peso: arista.peso, idArista: arista.id });
      }
    }
    return listaVecinos;
  }

  // Devuelve la arista libre entre dos nodos, o null si no existe o esta bloqueada.
  aristaEntre(idNodoA, idNodoB) {
    return this.vecinos(idNodoA).find((vecino) => vecino.idNodo === idNodoB) ?? null;
  }

  // ---------- Dijkstra ----------
  // Retorna { distancia, camino }. Si no hay ruta: distancia = Infinity, camino = [].
  dijkstra(nodoOrigen, nodoDestino) {
    const distanciaMinima = new Map(this.mapa.nodos.map((nodo) => [nodo.id, Infinity]));
    const nodoPrevio = new Map();
    const cola = new ColaDePrioridad();

    distanciaMinima.set(nodoOrigen, 0);
    cola.insertar(nodoOrigen, 0);

    while (!cola.estaVacia()) {
      const { nodo: nodoActual, prioridad: distanciaActual } = cola.extraerMinimo();

      if (distanciaActual > distanciaMinima.get(nodoActual)) continue; // entrada obsoleta
      if (nodoActual === nodoDestino) break;

      // Relajacion: si el camino nuevo es mas corto, se actualiza la distancia.
      for (const vecino of this.vecinos(nodoActual)) {
        const distanciaCandidata = distanciaActual + vecino.peso;
        if (distanciaCandidata < distanciaMinima.get(vecino.idNodo)) {
          distanciaMinima.set(vecino.idNodo, distanciaCandidata);
          nodoPrevio.set(vecino.idNodo, nodoActual);
          cola.insertar(vecino.idNodo, distanciaCandidata);
        }
      }
    }

    const distancia = distanciaMinima.get(nodoDestino);
    if (distancia === Infinity) return { distancia, camino: [] };

    const camino = [];
    for (let nodo = nodoDestino; nodo !== undefined; nodo = nodoPrevio.get(nodo)) {
      camino.unshift(nodo);
    }
    return { distancia, camino };
  }

  // ---------- Bloqueo con validacion (regla de no encierro) ----------
  // Intenta bloquear una arista. Si deja a algun jugador sin ruta, revierte.
  intentarBloquear(idArista, posicionJ1, posicionJ2) {
    const arista = this.aristasPorId.get(idArista);
    if (!arista) return { valido: false, motivo: "La arista no existe." };
    if (arista.bloqueada) return { valido: false, motivo: "La arista ya está bloqueada." };

    arista.bloqueada = true;

    const rutaJ1 = this.dijkstra(posicionJ1, this.mapa.nodoMeta);
    const rutaJ2 = this.dijkstra(posicionJ2, this.mapa.nodoMeta);

    if (rutaJ1.distancia === Infinity || rutaJ2.distancia === Infinity) {
      arista.bloqueada = false;
      return { valido: false, motivo: "Bloqueo inválido: deja sin ruta al jugador." };
    }
    return { valido: true };
  }
}