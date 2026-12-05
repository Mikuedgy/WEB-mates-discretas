import { MAPA_SENCILLO } from "./maps.js";
import { Grafo } from "./graphEngine.js";
import { crearEscena, COLORES } from "./scene3D.js";
import { crearPanel } from "./uiController.js";

const RETRASO_CAMARA_MS = 500;

const grafo = new Grafo(structuredClone(MAPA_SENCILLO));
const mapa = grafo.mapa;
const vista = crearEscena(document.body, mapa);

const estado = {
  jugadores: {
    1: {
      nombre: "Jugador 1", colorCss: "#2f81f7", colorRecorrido: COLORES.recorridoJugador1,
      posicion: mapa.nodoInicioJ1, pesoAcumulado: 0,
      bloqueosRestantes: mapa.bloqueosPorJugador, llegoAMeta: false,
    },
    2: {
      nombre: "Jugador 2", colorCss: "#f0883e", colorRecorrido: COLORES.recorridoJugador2,
      posicion: mapa.nodoInicioJ2, pesoAcumulado: 0,
      bloqueosRestantes: mapa.bloqueosPorJugador, llegoAMeta: false,
    },
  },
  turno: 1,
  modo: "mover",
  terminada: false,
  resultado: "",
  aristasRecorridas: new Map(), // idArista -> número de jugador que pasó
  nodosVisitados: new Map(),    // idNodo -> número de jugador que llegó
};

const panel = crearPanel({
  alCambiarModo: (modo) => {
    estado.modo = modo;
    vista.limpiarResaltado();
    panel.mostrarMensaje("");
    refrescar();
  },
  alReiniciar: () => location.reload(),
});

// ---------- Pintar el estado en la escena ----------

// Un jugador "se ve" solo en su turno; al terminar la partida se muestran ambos.
function esVisible(numeroJugador) {
  return estado.terminada || estado.turno === numeroJugador;
}

function refrescar() {
  for (const nodo of mapa.nodos) {
    let color = COLORES.nodoNormal;
    if (nodo.id === mapa.nodoMeta) color = COLORES.nodoMeta;
    else if (nodo.id === mapa.nodoInicioJ1 && esVisible(1)) color = COLORES.nodoJugador1;
    else if (nodo.id === mapa.nodoInicioJ2 && esVisible(2)) color = COLORES.nodoJugador2;
    vista.colorearNodo(nodo.id, color);
    vista.brillarNodo(nodo.id, 0);
  }

  for (const [idNodo, numeroJugador] of estado.nodosVisitados) {
    if (idNodo !== mapa.nodoMeta && esVisible(numeroJugador)) {
      vista.colorearNodo(idNodo, estado.jugadores[numeroJugador].colorRecorrido);
    }
  }

  for (const arista of mapa.aristas) {
    const numeroJugador = estado.aristasRecorridas.get(arista.id);
    if (arista.bloqueada) {
      vista.colorearArista(arista.id, COLORES.aristaBloqueada);
    } else if (numeroJugador && esVisible(numeroJugador)) {
      vista.colorearArista(arista.id, estado.jugadores[numeroJugador].colorRecorrido);
    } else {
      vista.colorearArista(arista.id, COLORES.aristaLibre);
    }
  }

  // Nodos alcanzables desde la posición del jugador en turno.
  if (!estado.terminada && estado.modo === "mover") {
    const jugadorActivo = estado.jugadores[estado.turno];
    for (const vecino of grafo.vecinos(jugadorActivo.posicion)) {
      vista.brillarNodo(vecino.idNodo, jugadorActivo.colorRecorrido);
    }
  }

  vista.resaltarFichas(estado.terminada ? [1, 2] : [estado.turno]);
  panel.actualizar(estado);
}

// ---------- Reglas ----------
function intentarMover(idNodoDestino) {
  const jugador = estado.jugadores[estado.turno];
  const conexion = grafo.aristaEntre(jugador.posicion, idNodoDestino);

  if (!conexion) {
    panel.mostrarMensaje("Movimiento inválido: no hay una arista libre hacia ese nodo.");
    return;
  }

  jugador.posicion = idNodoDestino;
  jugador.pesoAcumulado += conexion.peso;
  estado.aristasRecorridas.set(conexion.idArista, estado.turno);
  estado.nodosVisitados.set(idNodoDestino, estado.turno);
  vista.moverFicha(estado.turno, idNodoDestino);

  if (idNodoDestino === mapa.nodoMeta) jugador.llegoAMeta = true;

  panel.mostrarMensaje("");
  finalizarTurno();
}

function intentarBloquear(idArista) {
  const jugador = estado.jugadores[estado.turno];

  if (jugador.bloqueosRestantes <= 0) {
    panel.mostrarMensaje("No te quedan bloqueos.");
    return;
  }

  const resultado = grafo.intentarBloquear(
    idArista,
    estado.jugadores[1].posicion,
    estado.jugadores[2].posicion
  );
  if (!resultado.valido) {
    panel.mostrarMensaje(resultado.motivo);
    return;
  }

  jugador.bloqueosRestantes -= 1;
  panel.mostrarMensaje("");
  finalizarTurno();
}

// Si uno llega a la meta, el otro sigue jugando solo mientras pueda igualar o superar ese peso:
// pesoRival + distanciaRival <= pesoLlegada.
function evaluarFinDePartida() {
  const jugadorUno = estado.jugadores[1];
  const jugadorDos = estado.jugadores[2];

  let hayFinal = false;

  if (jugadorUno.llegoAMeta && jugadorDos.llegoAMeta) {
    hayFinal = true;
  } else if (jugadorUno.llegoAMeta || jugadorDos.llegoAMeta) {
    const llegador = jugadorUno.llegoAMeta ? jugadorUno : jugadorDos;
    const rival = jugadorUno.llegoAMeta ? jugadorDos : jugadorUno;
    const distanciaRival = grafo.dijkstra(rival.posicion, mapa.nodoMeta).distancia;
    hayFinal = rival.pesoAcumulado + distanciaRival > llegador.pesoAcumulado;
  }

  if (!hayFinal) return;

  estado.terminada = true;
  if (jugadorUno.pesoAcumulado === jugadorDos.pesoAcumulado) {
    estado.resultado = `¡Empate con ${jugadorUno.pesoAcumulado}!`;
  } else {
    const ganador = jugadorUno.pesoAcumulado < jugadorDos.pesoAcumulado ? jugadorUno : jugadorDos;
    estado.resultado = `¡Gana ${ganador.nombre} con ${ganador.pesoAcumulado}!`;
  }
}

function finalizarTurno() {
  evaluarFinDePartida();
  if (!estado.terminada) {
    const siguiente = estado.turno === 1 ? 2 : 1;
    // Si el siguiente ya llegó a la meta, el turno se queda con quien todavía juega.
    if (!estado.jugadores[siguiente].llegoAMeta) estado.turno = siguiente;

    // La cámara espera un momento para que se vea deslizar la ficha del movimiento anterior.
    const posicionDelJugadorEnTurno = estado.jugadores[estado.turno].posicion;
    setTimeout(() => vista.enfocarNodo(posicionDelJugadorEnTurno), RETRASO_CAMARA_MS);
  }
  refrescar();
}

// ---------- Interacción ----------
vista.activarInteraccion({
  tipoPermitido: () => (estado.modo === "mover" ? "nodo" : "arista"),
  alClic: (objetivo) => {
    if (estado.terminada) return;
    if (estado.modo === "mover") intentarMover(objetivo.id);
    else intentarBloquear(objetivo.id);
  },
});

// ---------- Arranque ----------
refrescar();
vista.enfocarNodo(estado.jugadores[estado.turno].posicion, { inmediato: true });