// Sonidos del juego. Los efectos se generan con la Web Audio API (no hay archivos de audio)
// y la musica de fondo es opcional: si no existe el archivo, simplemente no suena.
//
// Los navegadores no dejan sonar nada hasta que la persona interactua con la pagina,
// asi que el audio se activa solo con el primer clic o la primera tecla (normalmente "Jugar").

const CLAVE_SILENCIO = "dijkstra3d-silencio";
const RUTA_MUSICA = "audio/fondo.mp3";
const VOLUMEN_MUSICA = 0.01;  // 0 a 1; la musica va muy leve
const VOLUMEN_EFECTOS = 0.5;  // volumen general de los efectos

let contexto = null;
let salida = null;
let musica = null;

function leerPreferencia() {
  try {
    return localStorage.getItem(CLAVE_SILENCIO) === "1";
  } catch {
    return false;
  }
}

function guardarPreferencia() {
  try {
    localStorage.setItem(CLAVE_SILENCIO, silenciado ? "1" : "0");
  } catch {
    // sin almacenamiento disponible: la preferencia solo dura mientras la pagina esta abierta
  }
}

let silenciado = leerPreferencia();

// ---------- Musica de fondo (opcional) ----------
function iniciarMusica() {
  const pista = new Audio(RUTA_MUSICA);
  pista.loop = true;
  pista.volume = VOLUMEN_MUSICA;
  pista.muted = silenciado;
  // Si el archivo no existe, se ignora sin mostrar errores al jugador.
  pista.addEventListener("error", () => { musica = null; });
  musica = pista;
  pista.play().catch(() => {});
}

// La musica se pausa cuando la pestaña no esta a la vista.
document.addEventListener("visibilitychange", () => {
  if (!musica) return;
  if (document.hidden) musica.pause();
  else musica.play().catch(() => {});
});

// ---------- Efectos ----------
function activar() {
  if (!contexto) {
    const ContextoDeAudio = window.AudioContext || window.webkitAudioContext;
    if (!ContextoDeAudio) return;
    contexto = new ContextoDeAudio();
    salida = contexto.createGain();
    salida.gain.value = silenciado ? 0 : VOLUMEN_EFECTOS;
    salida.connect(contexto.destination);
    iniciarMusica();
  }
  if (contexto.state === "suspended") contexto.resume();
}

// Un tono con envolvente suave. Si "hasta" es distinto de "frecuencia", el tono sube o baja.
function tono({ frecuencia, hasta = frecuencia, duracion = 0.15, tipo = "sine", volumen = 0.2, retraso = 0 }) {
  if (!contexto || silenciado) return;

  const inicio = contexto.currentTime + retraso;
  const oscilador = contexto.createOscillator();
  const ganancia = contexto.createGain();

  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frecuencia, inicio);
  if (hasta !== frecuencia) {
    oscilador.frequency.exponentialRampToValueAtTime(hasta, inicio + duracion);
  }

  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(volumen, inicio + 0.01);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

  oscilador.connect(ganancia).connect(salida);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.02);
}

export const sonido = {
  // Botones del menu
  clic() {
    tono({ frecuencia: 700, hasta: 900, duracion: 0.07, volumen: 0.12 });
  },

  // Mover la ficha: un tono corto que sube
  avanzar() {
    tono({ frecuencia: 440, hasta: 660, duracion: 0.15, volumen: 0.22 });
  },

  // Bloquear una arista: un golpe grave que cae
  bloquear() {
    tono({ frecuencia: 200, hasta: 60, duracion: 0.3, tipo: "triangle", volumen: 0.4 });
    tono({ frecuencia: 110, hasta: 50, duracion: 0.2, tipo: "square", volumen: 0.08 });
  },

  // Movimiento o bloqueo invalido: dos notas graves cortas
  error() {
    tono({ frecuencia: 180, duracion: 0.1, tipo: "square", volumen: 0.08 });
    tono({ frecuencia: 140, duracion: 0.14, tipo: "square", volumen: 0.08, retraso: 0.1 });
  },

  // Fin de la partida: un arpegio que sube (suena un poco despues del movimiento final)
  ganar() {
    [523.25, 659.25, 783.99, 1046.5].forEach((frecuencia, indice) => {
      tono({
        frecuencia,
        duracion: indice === 3 ? 0.6 : 0.16,
        tipo: "triangle",
        volumen: 0.25,
        retraso: 0.3 + indice * 0.14,
      });
    });
  },

  empate() {
    [523.25, 392].forEach((frecuencia, indice) => {
      tono({ frecuencia, duracion: 0.25, tipo: "triangle", volumen: 0.22, retraso: 0.3 + indice * 0.2 });
    });
  },
};

// ---------- Boton de silencio (fijo arriba a la derecha, en el menu y en la partida) ----------
const botonSonido = document.createElement("button");
botonSonido.id = "boton-sonido";

// Iconos sencillos de linea: un parlante con ondas (sonido activo) o con una X (silenciado).
const CUERPO_PARLANTE = '<path d="M4 9v6h4l5 4V5L8 9H4z"/>';
const ICONO_CON_SONIDO = CUERPO_PARLANTE + '<path d="M16 9.5a4 4 0 0 1 0 5"/><path d="M18.5 7a7.5 7.5 0 0 1 0 10"/>';
const ICONO_SILENCIADO = CUERPO_PARLANTE + '<path d="M17 9.5l5 5M22 9.5l-5 5"/>';

function crearIcono(contenido) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenido}</svg>`;
}

function pintarBotonSonido() {
  const etiqueta = silenciado ? "Activar sonido" : "Silenciar";
  botonSonido.innerHTML = crearIcono(silenciado ? ICONO_SILENCIADO : ICONO_CON_SONIDO);
  botonSonido.classList.toggle("silenciado", silenciado);
  botonSonido.title = etiqueta;
  botonSonido.setAttribute("aria-label", etiqueta);
}

botonSonido.addEventListener("click", () => {
  silenciado = !silenciado;
  guardarPreferencia();
  if (salida) salida.gain.value = silenciado ? 0 : VOLUMEN_EFECTOS;
  if (musica) musica.muted = silenciado;
  pintarBotonSonido();
});

pintarBotonSonido();
document.body.appendChild(botonSonido);

// ---------- Activacion con la primera interaccion ----------
function alPrimeraInteraccion() {
  document.removeEventListener("pointerdown", alPrimeraInteraccion);
  document.removeEventListener("keydown", alPrimeraInteraccion);
  activar();
}
document.addEventListener("pointerdown", alPrimeraInteraccion);
document.addEventListener("keydown", alPrimeraInteraccion);