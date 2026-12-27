import { BackSide, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, SphereGeometry } from "three";

interface Panel {
  color: string;
  power: number;
  position: [number, number, number];
  size: [number, number];
}

const panels: Panel[] = [
  // caixa grande em cima, à esquerda
  { color: "#fff8ee", power: 7.5, position: [-3, 5, 4], size: [5, 3] },
  // rebatedor de frente
  { color: "#fff5ea", power: 1.6, position: [1.5, 0.8, 7], size: [8, 4] },
  // tira lateral e recorte quente atrás
  { color: "#ffd9ad", power: 5, position: [6, 2, 1], size: [2, 5] },
  { color: "#ff9a4d", power: 6, position: [-5, 2, -4], size: [3, 4] },
  // calor da brasa
  { color: "#ff5a14", power: 1.2, position: [0, -4, 0], size: [5, 5] },
];

export function studioScene() {
  const scene = new Scene();
  const plane = new PlaneGeometry();
  const sphere = new SphereGeometry(12, 16, 12);
  const room = new MeshBasicMaterial({ color: new Color("#6e645a"), side: BackSide });
  scene.add(new Mesh(sphere, room));

  const materials = panels.map(({ color, power, position, size }) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const mesh = new Mesh(plane, material);
    mesh.position.set(...position);
    mesh.scale.set(size[0], size[1], 1);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    return material;
  });

  const dispose = () => [plane, sphere, room, ...materials].forEach((resource) => resource.dispose());
  return { scene, dispose };
}
