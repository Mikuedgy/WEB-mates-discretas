# Dijkstra 3D

Juego de tablero 3D para **Matemáticas Discretas**: dos jugadores compiten por llegar a la meta con el menor peso acumulado, usando el algoritmo de Dijkstra.

```
+--------------------------------------+
|        D I J K S T R A   3 D         |
+--------------------------------------+
```

## Captura

![Captura del juego](docs/captura-juego.png)

## Qué incluye

- Escenario espacial en 3D con Three.js
- 3 mapas con dificultad creciente
- Modo de 2 jugadores por turnos
- Moverse por las aristas o bloquear las del rival
- Bloqueos validados con Dijkstra: nunca se puede dejar al rival sin ruta
- Panel de estado con posición, peso y bloqueos restantes
- Música de fondo y efectos de sonido
- Botón para silenciar el audio

## Cómo jugar

1. Elige un mapa en el menú.
2. En modo **Mover**, haz clic en un nodo vecino.
3. En modo **Bloquear**, haz clic en una arista conectada al nodo del rival.
4. Gana quien llegue a la meta con el **menor peso acumulado**.
5. Cada jugador tiene un número limitado de bloqueos.
6. El audio se activa con el primer clic. Usa el botón de sonido, arriba a la derecha, para silenciarlo.

## Mapas

| Mapa | Dificultad | Bloqueos |
|------|------------|----------|
| Cristal | Fácil `[*  ]` | 2 |
| Constelación | Media `[** ]` | 3 |
| Hipercubo | Difícil `[***]` | 3 |

## Tecnologías

- **JavaScript** con módulos ES
- **Three.js** desde CDN
- **HTML + CSS** para menú y panel
- **Dijkstra** con cola de prioridad (min-heap)
- **Web Audio API** para los efectos de sonido
- **MP3** para la música de fondo

## Estructura

```
dijkstra-3d/
├── index.html
├── audio/
│   └── fondo.mp3
├── css/
│   ├── menu.css
│   └── styles.css
├── docs/
│   └── captura-juego.png
└── js/
    ├── main.js          # flujo de la partida
    ├── graphEngine.js   # grafo y Dijkstra
    ├── maps.js          # definición de mapas
    ├── scene3D.js       # escena Three.js
    ├── uiController.js  # panel de juego
    ├── menu.js          # menú de inicio
    └── sonido.js        # audio y botón de silencio
```

## Proyecto académico

Hecho para la materia de **Matemáticas Discretas**.  (•̀ᴗ•́)و
