import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import type { CityMaterialSet } from "./Materials";

/** Glow width in world units for each light group, by the name of its mesh. */
export const GLOW_SIZES: Readonly<Record<string, number>> = {
  PlazaTreeLights: 1.3,
  PlazaTreeStar: 5,
  PineLights: 0.95,
  StringLights: 1.3,
};
/** A glow is never drawn smaller than this many CSS pixels, so lights still read from the overview camera. */
export const GLOW_MIN_PIXELS = 5;
/** Deliberately dim: it overlaps the crowded top bulbs, and additive light burns out to white. */
const STAR_GLOW_COLOR = "#a8671a";

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 glowColor;
  uniform float uSize;
  uniform float uMinPixels;
  uniform float uViewHeight;
  varying vec3 vColor;
  void main() {
    vColor = glowColor;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    // Test depth a little nearer the camera, so the surface a bulb sits on does not cut its glow in half
    vec4 nearer = projectionMatrix * (view + vec4(0.0, 0.0, min(uSize * 0.5, 0.8), 0.0));
    gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    gl_PointSize = max(uMinPixels, uSize * 0.5 * uViewHeight * projectionMatrix[1][1] / gl_Position.w);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uStrength;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d >= 1.0) discard;
    float halo = (1.0 - d) * (1.0 - d);
    float core = smoothstep(0.35, 0.0, d);
    gl_FragColor = vec4((vColor * halo * 0.8 + mix(vColor, vec3(1.0), 0.2) * core * 0.8) * uStrength, 1.0);
    #include <colorspace_fragment>
  }
`;

function createGlowMaterial(size: number, resources: ResourceManager): THREE.ShaderMaterial {
  return resources.trackMaterial(
    new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: size },
        uMinPixels: { value: GLOW_MIN_PIXELS },
        uViewHeight: { value: 900 },
        uStrength: { value: 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
}

/** One glow point per bulb of an instanced mesh (or one for a plain mesh), in the mesh's own space. */
function createGlowPoints(mesh: THREE.Mesh, size: number, resources: ResourceManager): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const instanced = mesh instanceof THREE.InstancedMesh ? mesh : null;
  const count = instanced ? instanced.count : 1;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const color = new THREE.Color(STAR_GLOW_COLOR);
  for (let i = 0; i < count; i += 1) {
    if (instanced) {
      instanced.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      if (instanced.instanceColor) instanced.getColorAt(i, color);
    }
    position.toArray(positions, i * 3);
    color.toArray(colors, i * 3);
  }
  const geometry = resources.trackGeometry(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("glowColor", new THREE.BufferAttribute(colors, 3));

  const material = createGlowMaterial(size, resources);
  const points = new THREE.Points(geometry, material);
  points.name = `${mesh.name}Glow`;
  const buffer = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(buffer);
    material.uniforms.uViewHeight.value = buffer.y;
    material.uniforms.uMinPixels.value = GLOW_MIN_PIXELS * renderer.getPixelRatio();
  };
  return points;
}

/**
 * Adds a soft halo to every Christmas light already built under `root`: one Points object per
 * light group. Does nothing when the theme built no lights. LightingSystem sets the strength.
 */
export function addFestiveGlow(root: THREE.Object3D, materials: CityMaterialSet, resources: ResourceManager): void {
  if (!materials.festive) return;
  const glows: THREE.ShaderMaterial[] = [];
  for (const [name, size] of Object.entries(GLOW_SIZES)) {
    const mesh = root.getObjectByName(name);
    if (!(mesh instanceof THREE.Mesh)) continue;
    const points = createGlowPoints(mesh, size, resources);
    mesh.add(points);
    glows.push(points.material);
  }
  materials.festive.glows = glows;
}
