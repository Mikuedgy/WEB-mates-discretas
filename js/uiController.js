// Solo toca el DOM: no conoce las reglas, únicamente muestra el estado que recibe.

export function crearPanel({ alCambiarModo, alReiniciar }) {
  const panel = document.createElement("aside");
  panel.id = "panel";
  panel.innerHTML = `
    <h1>Dijkstra 3D</h1>
    <div id="panel-turno"></div>
    <div id="panel-jugadores"></div>
    <div class="panel-modos">
      <button data-modo="mover">Modo Mover</button>
      <button data-modo="bloquear">Modo Bloquear</button>
    </div>
    <p id="panel-mensaje"></p>
    <button id="panel-reiniciar">Reiniciar partida</button>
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

  function mostrarMensaje(texto) {
    elementoMensaje.textContent = texto;
  }

  function actualizar(estado) {
    elementoTurno.textContent = estado.terminada
      ? estado.resultado
      : `Turno de ${estado.jugadores[estado.turno].nombre}`;

    elementoJugadores.replaceChildren(
      ...[1, 2].map((numeroJugador) => {
        const jugador = estado.jugadores[numeroJugador];
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta";
        if (!estado.terminada && estado.turno === numeroJugador) tarjeta.classList.add("activa");
        tarjeta.style.setProperty("--color-jugador", jugador.colorCss);
        tarjeta.innerHTML = `
          <strong>${jugador.nombre}</strong>
          <span>Posición: ${jugador.posicion}</span>
          <span>Peso acumulado: ${jugador.pesoAcumulado}</span>
          <span>Bloqueos restantes: ${jugador.bloqueosRestantes}</span>
        `;
        return tarjeta;
      })
    );

    botonesDeModo.forEach((boton) => {
      boton.classList.toggle("seleccionado", boton.dataset.modo === estado.modo);
      boton.disabled = estado.terminada;
    });
  }

  return { actualizar, mostrarMensaje };
}