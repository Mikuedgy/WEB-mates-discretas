import { MAPAS } from "./maps.js";
import { Grafo } from "./graphEngine.js";
import { crearEscena, crearEscenaMenu, COLORES } from "./scene3D.js";
import { crearPanel } from "./uiController.js";
import { crearMenu } from "./menu.js";
import { sonido } from "./sonido.js";

const RETRASO_CAMARA_MS = 500;

function iniciarJuego(mapaElegido) {
  const grafo = new Grafo(structuredClone(mapaElegido));
  const mapa = grafo.mapa;
  const vista = crearEscena(document.body, mapa);

  const estado = {
    jugadores: {
      1: {
        nombre: "Player 1", colorCss: "#3d8bff", colorRecorrido: COLORES.recorridoJugador1,
        posicion: mapa.nodoInicioJ1, pesoAcumulado: 0,
        bloqueosRestantes: mapa.bloqueosPorJugador, llegoAMeta: false,
      },
      2: {
        nombre: "Player 2", colorCss: "#ff4d5e", colorRecorrido: COLORES.recorridoJugador2,
        posicion: mapa.nodoInicioJ2, pesoAcumulado: 0,
        bloqueosRestantes: mapa.bloqueosPorJugador, llegoAMeta: false,
      },
    },
    turno: 1,
    modo: "mover",
    terminada: false,
    resultado: "",
    aristasRecorridas: new Map(), // idArista -> numero de jugador que paso
    nodosVisitados: new Map(),    // idNodo -> numero de jugador que llego
  };

  const panel = crearPanel({
    alCambiarModo: (modo) => {
      estado.modo = modo;
      vista.limpiarResaltado();
      panel.mostrarMensaje("");
      refrescar();
    },
    // El mapa va en la URL (#id), asi que recargar reinicia la partida en el mismo mapa.
    alReiniciar: () => location.reload(),
    alVolverAlMenu: () => {
      history.replaceState(null, "", location.pathname + location.search);
      location.reload();
    },
  });

  function rivalDe(numeroJugador) {
    return numeroJugador === 1 ? 2 : 1;
  }

  // ---------- Regla de bloqueo ----------
  // Solo se pueden bloquear aristas conectadas al nodo del rival (sus proximos movimientos),
  // y nunca las que tocan tu propio nodo.
  function esBloqueable(arista) {
    if (arista.bloqueada) return false;
    const posicionPropia = estado.jugadores[estado.turno].posicion;
    const posicionRival = estado.jugadores[rivalDe(estado.turno)].posicion;
    const tocaAlRival = arista.origen === posicionRival || arista.destino === posicionRival;
    const tocaAlPropio = arista.origen === posicionPropia || arista.destino === posicionPropia;
    return tocaAlRival && !tocaAlPropio;
  }

  // ---------- Pintar el estado en la escena ----------

  // Un jugador "se ve" solo en su turno; al terminar la partida se muestran ambos.
  function esVisible(numeroJugador) {
    return estado.terminada || estado.turno === numeroJugador;
  }

  function refrescar() {
    const jugadorActivo = estado.jugadores[estado.turno];

    // Nodos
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
        const colorRecorrido = estado.jugadores[numeroJugador].colorRecorrido;
        vista.colorearNodo(idNodo, colorRecorrido);
        vista.brillarNodo(idNodo, colorRecorrido, 0.35);
      }
    }

    // Aristas
    for (const arista of mapa.aristas) {
      if (arista.bloqueada) {
        vista.marcarAristaBloqueada(arista.id);
        continue;
      }
      const numeroJugador = estado.aristasRecorridas.get(arista.id);
      if (numeroJugador && esVisible(numeroJugador)) {
        vista.encenderArista(arista.id, estado.jugadores[numeroJugador].colorRecorrido);
      } else {
        vista.restaurarArista(arista.id);
      }
    }

    // Ayudas visuales del turno
    if (!estado.terminada) {
      if (estado.modo === "mover") {
        for (const vecino of grafo.vecinos(jugadorActivo.posicion)) {
          vista.brillarNodo(vecino.idNodo, jugadorActivo.colorRecorrido);
        }
      } else if (jugadorActivo.bloqueosRestantes > 0) {
        for (const arista of mapa.aristas) {
          if (esBloqueable(arista)) vista.marcarAristaBloqueable(arista.id, jugadorActivo.colorRecorrido);
        }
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
      sonido.error();
      panel.mostrarMensaje("Movimiento inválido: no hay una arista libre hacia ese nodo.");
      return;
    }

    jugador.posicion = idNodoDestino;
    jugador.pesoAcumulado += conexion.peso;
    estado.aristasRecorridas.set(conexion.idArista, estado.turno);
    estado.nodosVisitados.set(idNodoDestino, estado.turno);
    vista.moverFicha(estado.turno, idNodoDestino);
    sonido.avanzar();

    if (idNodoDestino === mapa.nodoMeta) jugador.llegoAMeta = true;

    panel.mostrarMensaje("");
    finalizarTurno();
  }

  function intentarBloquear(idArista) {
    const jugador = estado.jugadores[estado.turno];
    const arista = grafo.aristasPorId.get(idArista);

    if (jugador.bloqueosRestantes <= 0) {
      sonido.error();
      panel.mostrarMensaje("No te quedan bloqueos.");
      return;
    }
    if (arista.bloqueada) {
      sonido.error();
      panel.mostrarMensaje("Esa arista ya está bloqueada.");
      return;
    }
    if (!esBloqueable(arista)) {
      sonido.error();
      panel.mostrarMensaje("Solo puedes bloquear aristas conectadas al nodo de tu rival.");
      return;
    }

    const resultado = grafo.intentarBloquear(
      idArista,
      estado.jugadores[1].posicion,
      estado.jugadores[2].posicion
    );
    if (!resultado.valido) {
      sonido.error();
      panel.mostrarMensaje(resultado.motivo);
      return;
    }

    jugador.bloqueosRestantes -= 1;
    sonido.bloquear();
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
    if (estado.terminada) {
      const hayEmpate = estado.jugadores[1].pesoAcumulado === estado.jugadores[2].pesoAcumulado;
      if (hayEmpate) sonido.empate();
      else sonido.ganar();
    }
    if (!estado.terminada) {
      const siguiente = rivalDe(estado.turno);
      // Si el siguiente ya llego a la meta, el turno se queda con quien todavia juega.
      if (!estado.jugadores[siguiente].llegoAMeta) estado.turno = siguiente;

      // La camara espera un momento para que se vea deslizar la ficha del movimiento anterior.
      const posicionDelJugadorEnTurno = estado.jugadores[estado.turno].posicion;
      setTimeout(() => vista.enfocarNodo(posicionDelJugadorEnTurno), RETRASO_CAMARA_MS);
    }
    refrescar();
  }

  // ---------- Interaccion ----------
  vista.activarInteraccion({
    tipoPermitido: () => (estado.modo === "mover" ? "nodo" : "arista"),
    // Solo se resalta (hover y mano) lo que realmente se puede usar en este momento.
    esResaltable: (objetivo) => {
      if (estado.terminada) return false;
      const jugadorActivo = estado.jugadores[estado.turno];
      if (estado.modo === "mover") {
        return grafo.aristaEntre(jugadorActivo.posicion, objetivo.id) !== null;
      }
      return jugadorActivo.bloqueosRestantes > 0
        && esBloqueable(grafo.aristasPorId.get(objetivo.id));
    },
    alClic: (objetivo) => {
      if (estado.terminada) return;
      if (estado.modo === "mover") intentarMover(objetivo.id);
      else intentarBloquear(objetivo.id);
    },
  });

  // ---------- Arranque de la partida ----------
  refrescar();
  vista.enfocarNodo(estado.jugadores[estado.turno].posicion, { inmediato: true });
}

// ---------- Menu ----------
function abrirMenu() {
  const fondo = crearEscenaMenu(document.body);

  // Clic suave en los botones del menu (el primer clic tambien activa el audio).
  const alHacerClicEnElMenu = (evento) => {
    if (evento.target.closest("#menu button")) sonido.clic();
  };
  document.addEventListener("click", alHacerClicEnElMenu);

  const menu = crearMenu({
    mapas: MAPAS,
    alElegirMapa: (mapa) => {
      sonido.clic();
      menu.cerrar();
      fondo.destruir();
      document.removeEventListener("click", alHacerClicEnElMenu);
      history.pushState(null, "", `#${mapa.id}`); // no recarga; permite volver atras al menu
      iniciarJuego(mapa);
    },
  });
}

// ---------- Arranque ----------
// Si la URL trae un mapa (#cristal), se juega directo; si no, se muestra el menu.
window.addEventListener("hashchange", () => location.reload());

const mapaEnLaUrl = MAPAS.find((mapa) => mapa.id === location.hash.slice(1));
if (mapaEnLaUrl) iniciarJuego(mapaEnLaUrl);
else abrirMenu();