import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import { getFestiveMaterials } from "./festiveLights";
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
  attribute float glowFade;
  uniform float uSize;
  uniform float uMinPixels;
  uniform float uViewHeight;
  varying vec3 vColor;
  void main() {
    vColor = glowColor * glowFade;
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

function createGlowMaterial(size: number, minPixels: number, resources: ResourceManager): THREE.ShaderMaterial {
  return resources.trackMaterial(
    new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: size },
        uMinPixels: { value: minPixels },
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

export type GlowPoints = THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;

export interface GlowOptions {
  name: string;
  positions: THREE.Vector3[];
  /** One colour per position. */
  colors: THREE.Color[];
  /** Width in world units. */
  size: number;
  /** Smallest width on screen, in CSS pixels. */
  minPixels?: number;
}

/** A set of soft halos drawn as one Points object. `glowFade` (0 to 1) dims single halos. */
export function createGlow({ name, positions, colors, size, minPixels = GLOW_MIN_PIXELS }: GlowOptions, resources: ResourceManager): GlowPoints {
  const geometry = resources.trackGeometry(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions.flatMap((p) => p.toArray())), 3));
  geometry.setAttribute("glowColor", new THREE.BufferAttribute(new Float32Array(colors.flatMap((c) => c.toArray())), 3));
  geometry.setAttribute("glowFade", new THREE.BufferAttribute(new Float32Array(positions.length).fill(1), 1));

  const material = createGlowMaterial(size, minPixels, resources);
  const points = new THREE.Points(geometry, material);
  points.name = name;
  const buffer = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(buffer);
    material.uniforms.uViewHeight.value = buffer.y;
    material.uniforms.uMinPixels.value = minPixels * renderer.getPixelRatio();
  };
  return points;
}

/** Lets LightingSystem fade a glow between day and night. */
export function registerGlow(glow: THREE.ShaderMaterial, materials: CityMaterialSet, resources: ResourceManager): void {
  const festive = getFestiveMaterials(materials, resources);
  (festive.glows ??= []).push(glow);
}

/** One halo per bulb of an instanced mesh (or one for a plain mesh), in the mesh's own space. */
function glowForMesh(mesh: THREE.Mesh, size: number, resources: ResourceManager): GlowPoints {
  const instanced = mesh instanceof THREE.InstancedMesh ? mesh : null;
  const positions: THREE.Vector3[] = [];
  const colors: THREE.Color[] = [];
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < (instanced?.count ?? 1); i += 1) {
    const position = new THREE.Vector3();
    const color = new THREE.Color(STAR_GLOW_COLOR);
    if (instanced) {
      instanced.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      if (instanced.instanceColor) instanced.getColorAt(i, color);
    }
    positions.push(position);
    colors.push(color);
  }
  return createGlow({ name: `${mesh.name}Glow`, positions, colors, size }, resources);
}

/**
 * Adds a soft halo to every Christmas light already built under `root`: one Points object per
 * light group. Does nothing when the theme built no lights. LightingSystem sets the strength.
 */
export function addFestiveGlow(root: THREE.Object3D, materials: CityMaterialSet, resources: ResourceManager): void {
  if (!materials.festive) return;
  for (const [name, size] of Object.entries(GLOW_SIZES)) {
    const mesh = root.getObjectByName(name);
    if (!(mesh instanceof THREE.Mesh)) continue;
    const points = glowForMesh(mesh, size, resources);
    mesh.add(points);
    registerGlow(points.material, materials, resources);
  }
}
