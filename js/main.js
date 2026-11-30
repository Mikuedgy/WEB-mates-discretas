import * as THREE from "three";

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camara.position.z = 5;

const renderizador = new THREE.WebGLRenderer({ antialias: true });
renderizador.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderizador.domElement);

const esfera = new THREE.Mesh(
  new THREE.SphereGeometry(1, 32, 32),
  new THREE.MeshNormalMaterial()
);
escena.add(esfera);

function animar() {
  esfera.rotation.y += 0.01;
  renderizador.render(escena, camara);
  requestAnimationFrame(animar);
}
animar();
