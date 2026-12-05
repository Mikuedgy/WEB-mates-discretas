import { MAPA_SENCILLO } from "./maps.js";
import { Grafo } from "./graphEngine.js";
import { crearEscena, COLORES } from "./scene3D.js";

const grafo = new Grafo(structuredClone(MAPA_SENCILLO));
const vista = crearEscena(document.body, grafo.mapa);

// Solo para probar desde la consola del navegador (F12). Se quita después.
window.depuracion = { grafo, vista, COLORES };