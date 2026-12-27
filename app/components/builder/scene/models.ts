import { useGLTF } from "@react-three/drei";
import { type IUniform, Matrix4, Mesh, type MeshStandardMaterial, type Object3D } from "three";
import { asset } from "@/app/lib/paths";

export const GRILL = "grelha";

export const modelPath = (id: string) => asset(`/models/${id}.glb`);

export function preloadModel(id: string) {
  useGLTF.preload(modelPath(id), false, true);
}

export function useModel(id: string) {
  return useGLTF(modelPath(id), false, true).scene;
}

export function useModels(ids: string[]) {
  return useGLTF(ids.map(modelPath), false, true);
}

/** Espessura da peça em repouso, gravada pelo script do Blender. */
export function modelHeight(root: Object3D) {
  let height = 0;
  root.traverse((node) => {
    if (typeof node.userData.altura === "number") height = Math.max(height, node.userData.altura);
  });
  return height;
}

/** Comida deixa a luz atravessar um pouco. Um mínimo de luz própria imita isso sem custo. */
const translucency: Record<string, number> = {
  alface: 0.1,
  tomate: 0.05,
  picles: 0.06,
  jalapeno: 0.05,
  cheddar: 0.07,
  prato: 0.06,
  "pepper-jack": 0.05,
  "cebola-caramelizada": 0.12,
  "molho-casa": 0.04,
  "molho-alho": 0.04,
  "molho-chipotle": 0.04,
};

export interface LayerInstance {
  object: Object3D;
  flop: IUniform<number>;
  meltable: Mesh[];
  dispose: () => void;
}

/** Cópia leve de um modelo: malha e texturas compartilhadas, material próprio para as bordas balançarem sozinhas. */
export function instantiate(source: Object3D, id: string): LayerInstance {
  const object = source.clone(true);
  const flop: IUniform<number> = { value: 0 };
  const meltable: Mesh[] = [];
  const materials: MeshStandardMaterial[] = [];
  const glow = translucency[id] ?? 0;

  object.updateMatrixWorld(true);
  const toLayer = object.matrixWorld.clone().invert();

  object.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const material = (node.material as MeshStandardMaterial).clone();
    const local: IUniform<Matrix4> = { value: toLayer.clone().multiply(node.matrixWorld) };
    // a oclusão foi assada com a pilha fechada; aliviada, a peça não fica preta quando o pão levanta
    material.aoMapIntensity = 0.65;
    if (glow > 0) {
      material.emissiveMap = material.map;
      material.emissive.setScalar(glow);
    }
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uFlop = flop;
      shader.uniforms.uLocal = local;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uFlop;\nuniform mat4 uLocal;")
        .replace(
          "#include <morphtarget_vertex>",
          `#include <morphtarget_vertex>
          float layerReach = length((uLocal * vec4(transformed, 1.0)).xz);
          float loose = smoothstep(0.95, 1.75, layerReach);
          transformed.y += uFlop * loose / length(uLocal[1].xyz);`,
        );
    };
    material.customProgramCacheKey = () => "camada";
    node.material = material;
    node.castShadow = true;
    node.receiveShadow = true;
    materials.push(material);
    if (node.morphTargetInfluences?.length) {
      node.morphTargetInfluences = [0];
      meltable.push(node);
    }
  });

  return { object, flop, meltable, dispose: () => materials.forEach((material) => material.dispose()) };
}
