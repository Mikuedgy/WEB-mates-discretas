// Solo toca el DOM: no conoce las reglas, unicamente muestra el estado que recibe.

export function crearPanel({ alCambiarModo, alReiniciar, alVolverAlMenu }) {
  const panel = document.createElement("aside");
  panel.id = "panel";
  panel.innerHTML = `
    <header class="panel-cabecera">
      <div id="panel-turno"></div>
      <div class="panel-acciones">
        <div class="panel-modos" role="group" aria-label="Modo de juego">
          <button class="boton boton-modo" data-modo="mover">Mover</button>
          <button class="boton boton-modo" data-modo="bloquear">Bloquear</button>
        </div>
        <button id="panel-reiniciar" class="boton boton-secundario">Reiniciar partida</button>
        <button id="panel-menu" class="boton boton-secundario">Menú</button>
      </div>
    </header>
    <div id="panel-jugadores"></div>
    <p id="panel-mensaje" role="status"></p>
  `;
  document.body.appendChild(panel);

  const elementoTurno = panel.querySelector("#panel-turno");
  const elementoJugadores = panel.querySelector("#panel-jugadores");
  const elementoMensaje = panel.querySelector("#panel-mensaje");
  const botonesDeModo = panel.querySelectorAll("[data-modo]");

  botonesDeModo.forEach((boton) => {
    boton.addEventListener("click", () => alCambiarModo(boton.dataset.modo));
  });
  panel.querySelector("#panel-reiniciar").addEventListener("click", alReiniciar);
  panel.querySelector("#panel-menu").addEventListener("click", alVolverAlMenu);

  function mostrarMensaje(texto) {
    elementoMensaje.textContent = texto;
  }

  function crearTarjeta(jugador, estaActiva) {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta";
    if (estaActiva) tarjeta.classList.add("activa");
    tarjeta.style.setProperty("--color-jugador", jugador.colorCss);
    tarjeta.innerHTML = `
      <div class="tarjeta-nombre">${jugador.nombre}</div>
      <dl class="tarjeta-datos">
        <div class="dato"><dt>Posición</dt><dd>${jugador.posicion}</dd></div>
        <div class="dato"><dt>Peso acumulado</dt><dd>${jugador.pesoAcumulado}</dd></div>
        <div class="dato" title="Bloqueos restantes"><dt>Bloqueos</dt><dd>${jugador.bloqueosRestantes}</dd></div>
      </dl>
    `;
    return tarjeta;
  }

  function actualizar(estado) {
    const jugadorEnTurno = estado.jugadores[estado.turno];

    elementoTurno.textContent = estado.terminada ? estado.resultado : jugadorEnTurno.nombre;
    elementoTurno.classList.toggle("en-turno", !estado.terminada);

    // El panel toma el color del jugador en turno (punto, modo activo, foco).
    // Al terminar la partida se quita y vuelve el color neutro.
    if (estado.terminada) panel.style.removeProperty("--color-turno");
    else panel.style.setProperty("--color-turno", jugadorEnTurno.colorCss);

    elementoJugadores.replaceChildren(
      ...[1, 2].map((numeroJugador) =>
        crearTarjeta(
          estado.jugadores[numeroJugador],
          !estado.terminada && estado.turno === numeroJugador
        )
      )
    );

    botonesDeModo.forEach((boton) => {
      boton.classList.toggle("seleccionado", boton.dataset.modo === estado.modo);
      boton.disabled = estado.terminada;
    });
  }

  return { actualizar, mostrarMensaje };
}