# Dijkstra 3D  (⌐■_■)

Juego de tablero 3D para **Matematicas Discretas**: dos jugadores compiten por llegar a la meta con el menor peso acumulado, usando el algoritmo de Dijkstra.

```
+--------------------------------------+
|        D I J K S T R A   3 D         |
+--------------------------------------+
```

## (⌐■_■) Captura

![Captura del juego](docs/captura.png)

## (^_^)/ Que incluye

- Escenario espacial en 3D con Three.js
- 3 mapas con dificultad creciente
- Modo de 2 jugadores por turnos
- Moverse por las aristas o bloquear las del rival
- Bloqueos validados con Dijkstra: nunca se puede dejar al rival sin ruta
- Panel de estado con posicion, peso y bloqueos restantes

## (•‿•) Como jugar

1. Elige un mapa en el menu.
2. En modo **Mover**, haz clic en un nodo vecino.
3. En modo **Bloquear**, haz clic en una arista conectada al nodo del rival.
4. Gana quien llegue a la meta con el **menor peso acumulado**.
5. Cada jugador tiene un numero limitado de bloqueos.

## (⌐■_■) Como ejecutar

El proyecto usa modulos ES, asi que necesita un servidor local:

```bash
cd dijkstra-3d
python3 -m http.server 8000
```

Luego abre: `http://localhost:8000`

## (o_o) Mapas

| Mapa | Dificultad | Bloqueos |
|------|------------|----------|
| Cristal | Facil `[*  ]` | 2 |
| Constelacion | Media `[** ]` | 3 |
| Hipercubo | Dificil `[***]` | 3 |

## (•_•) Tecnologias

- **JavaScript** con modulos ES
- **Three.js** desde CDN
- **HTML + CSS** para menu y panel
- **Dijkstra** con cola de prioridad (min-heap)

## (^_^) Estructura

```
dijkstra-3d/
├── index.html
├── css/
│   ├── menu.css
│   └── styles.css
└── js/
    ├── main.js          # flujo de la partida
    ├── graphEngine.js   # grafo y Dijkstra
    ├── maps.js          # definicion de mapas
    ├── scene3D.js       # escena Three.js
    ├── uiController.js  # panel de juego
    └── menu.js          # menu de inicio
```

## (¬‿¬) Proyecto academico

Hecho para la materia de **Matematicas Discretas**  (•̀ᴗ•́)و
