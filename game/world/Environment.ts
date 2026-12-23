import * as THREE from "three";
import { createCloudModel, type CloudVariant } from "@/game/assets/natureModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityTheme } from "@/game/themes/CityTheme";

interface CloudData {
  variant: CloudVariant;
  /** Instance slot inside that variant's InstancedMesh. */
  slot: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  /** Squash so clouds are not all the same proportions. */
  stretchZ: number;
  speed: number;
}

const CLOUD_VARIANTS: CloudVariant[] = ["long", "tall", "wisp"];

/**
 * Creates the atmospheric sky dome, night stars, surrounding ocean bay,
 * coastal seawall promenade, distant low-poly islands, and drifting clouds.
 */
export class WorldEnvironment {
  readonly group = new THREE.Group();
  readonly skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
  };
  readonly starMaterial: THREE.PointsMaterial;
  readonly waterMaterial: THREE.MeshStandardMaterial;

  /** Tinted by the lighting system so clouds warm up at sunset. */
  readonly cloudMaterial: THREE.MeshStandardMaterial;
  private cloudMeshes = new Map<CloudVariant, THREE.InstancedMesh>();
  private clouds: CloudData[] = [];
  private dummy = new THREE.Object3D();
  private cloudWrapBound = 420;

  constructor(
    worldSize: number,
    citySeed: number,
    resources: ResourceManager,
    theme: CityTheme = defaultTheme
  ) {
    const look = theme.environment;
    this.group.name = "WorldEnvironment";
    const rng = new SeededRandom(hashString(`env:${citySeed}`));

    // 1. Atmospheric Gradient Sky Dome
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(look.skyTop) },
      uHorizonColor: { value: new THREE.Color(look.skyHorizon) },
    };

    const skyGeo = resources.trackGeometry(new THREE.SphereGeometry(950, 32, 20));
    const skyMat = resources.trackMaterial(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: `
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition).y;
            float factor = pow(clamp(h, 0.0, 1.0), 0.55);
            gl_FragColor = vec4(mix(uHorizonColor, uTopColor, factor), 1.0);
          }
        `,
      })
    );
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(skyDome);

    // 2. Night Starfield
    const starCount = 450;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const theta = rng.range(0, Math.PI * 2);
      const phi = rng.range(0.15, Math.PI * 0.48);
      const r = 820;
      starPositions[i * 3] = r * Math.cos(theta) * Math.cos(phi);
      starPositions[i * 3 + 1] = r * Math.sin(phi);
      starPositions[i * 3 + 2] = r * Math.sin(theta) * Math.cos(phi);
    }
    const starGeo = resources.trackGeometry(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    this.starMaterial = resources.trackMaterial(
      new THREE.PointsMaterial({
        color: look.star,
        size: 2.2,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const stars = new THREE.Points(starGeo, this.starMaterial);
    this.group.add(stars);

    // 3. Expansive Coastal Ocean Plane
    const oceanGeo = resources.trackGeometry(new THREE.PlaneGeometry(2000, 2000));
    this.waterMaterial = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: look.ocean.color,
        roughness: look.ocean.roughness,
        metalness: look.ocean.metalness,
      })
    );
    const ocean = new THREE.Mesh(oceanGeo, this.waterMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2.2;
    ocean.receiveShadow = true;
    this.group.add(ocean);

    // 4. City Island Seawall & Green Coastal Buffer
    const islandSize = worldSize + 36;
    const seawallGeo = resources.trackGeometry(
      new THREE.BoxGeometry(islandSize, 2.3, islandSize)
    );
    const seawallMat = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: look.seawall.color,
        roughness: look.seawall.roughness,
        metalness: look.seawall.metalness,
      })
    );
    const seawall = new THREE.Mesh(seawallGeo, seawallMat);
    seawall.position.y = -1.25;
    seawall.receiveShadow = true;
    this.group.add(seawall);

    const grassApronGeo = resources.trackGeometry(
      new THREE.BoxGeometry(islandSize - 4, 0.3, islandSize - 4)
    );
    const grassApronMat = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: look.grassApron.color,
        roughness: look.grassApron.roughness,
      })
    );
    const grassApron = new THREE.Mesh(grassApronGeo, grassApronMat);
    grassApron.position.y = -0.18;
    grassApron.receiveShadow = true;
    this.group.add(grassApron);

    // 5. Distant Stylized Coastal Hills / Neighboring Islands around the bay
    const hillGeo = resources.trackGeometry(new THREE.ConeGeometry(1, 1, 7));
    const hillMat = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: look.hill.color,
        roughness: look.hill.roughness,
        flatShading: true,
      })
    );
    const islandCount = 26;
    const hillMesh = new THREE.InstancedMesh(hillGeo, hillMat, islandCount);
    hillMesh.receiveShadow = true;
    const color = new THREE.Color();
    const minDist = islandSize * 0.72;
    const maxDist = islandSize * 1.45;

    for (let i = 0; i < islandCount; i += 1) {
      const angle = (i / islandCount) * Math.PI * 2 + rng.range(-0.1, 0.1);
      const dist = rng.range(minDist, maxDist);
      const radius = rng.range(24, 58);
      const height = rng.range(10, 32);

      this.dummy.position.set(
        Math.cos(angle) * dist,
        -2.2 + height * 0.45,
        Math.sin(angle) * dist
      );
      this.dummy.rotation.set(0, rng.range(0, Math.PI), 0);
      this.dummy.scale.set(radius, height, radius * rng.range(0.75, 1.25));
      this.dummy.updateMatrix();
      hillMesh.setMatrixAt(i, this.dummy.matrix);

      color.set(rng.pick(look.hillColors));
      hillMesh.setColorAt(i, color);
    }
    hillMesh.instanceMatrix.needsUpdate = true;
    if (hillMesh.instanceColor) hillMesh.instanceColor.needsUpdate = true;
    this.group.add(hillMesh);

    // 6. Drifting low-poly clouds: puffy, opaque, flat-bottomed, three shapes
    const cloudCount = 48;
    this.cloudMaterial = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: look.cloud.color,
        vertexColors: true,
        roughness: look.cloud.roughness,
        metalness: look.cloud.metalness,
        // Self-lit a little so clouds stay bright and soft instead of grey in shade
        emissive: new THREE.Color(look.cloud.emissive),
        emissiveIntensity: look.cloud.emissiveIntensity,
      })
    );

    // Spread clouds over the city and the bay; most of them end up in view
    const cloudSpanZ = Math.max(worldSize * 0.95, 260);
    const variantOf = (i: number): CloudVariant =>
      i % 5 === 4 ? "wisp" : i % 2 === 0 ? "long" : "tall";
    const perVariant: Record<CloudVariant, number> = { long: 0, tall: 0, wisp: 0 };
    for (let i = 0; i < cloudCount; i += 1) {
      const variant = variantOf(i);
      this.clouds.push({
        variant,
        slot: perVariant[variant]++,
        x: rng.range(-this.cloudWrapBound, this.cloudWrapBound),
        // Below the default overview camera (y 92) so they are seen from above
        y: rng.range(56, 82),
        z: rng.range(-cloudSpanZ, cloudSpanZ),
        scale: rng.range(0.65, 1.2),
        stretchZ: rng.range(0.8, 1.3),
        speed: rng.range(2.2, 5.2),
      });
    }
    for (const variant of CLOUD_VARIANTS) {
      if (perVariant[variant] === 0) continue;
      const mesh = new THREE.InstancedMesh(
        resources.trackGeometry(createCloudModel(variant)),
        this.cloudMaterial,
        perVariant[variant]
      );
      this.cloudMeshes.set(variant, mesh);
      this.group.add(mesh);
    }
    this.update(0);
  }

  update(deltaSeconds: number): void {
    for (const c of this.clouds) {
      c.x += c.speed * deltaSeconds;
      if (c.x > this.cloudWrapBound) {
        c.x = -this.cloudWrapBound;
      }
      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(c.scale, c.scale, c.scale * c.stretchZ);
      this.dummy.updateMatrix();
      this.cloudMeshes.get(c.variant)?.setMatrixAt(c.slot, this.dummy.matrix);
    }
    for (const mesh of this.cloudMeshes.values()) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
