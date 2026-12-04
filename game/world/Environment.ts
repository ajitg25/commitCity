import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";

interface CloudData {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  speed: number;
}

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

  private cloudMesh: THREE.InstancedMesh;
  private clouds: CloudData[] = [];
  private dummy = new THREE.Object3D();
  private cloudWrapBound = 520;

  constructor(worldSize: number, citySeed: number, resources: ResourceManager) {
    this.group.name = "WorldEnvironment";
    const rng = new SeededRandom(hashString(`env:${citySeed}`));

    // 1. Atmospheric Gradient Sky Dome
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color("#38bdf8") },
      uHorizonColor: { value: new THREE.Color("#e0f2fe") },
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
        color: "#f8fafc",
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
        color: "#0e7490",
        roughness: 0.22,
        metalness: 0.45,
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
        color: "#94a3b8",
        roughness: 0.82,
        metalness: 0.08,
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
        color: "#4d8b55",
        roughness: 0.92,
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
        color: "#ffffff",
        roughness: 0.9,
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

      color.set(rng.pick(["#3f7d58", "#4d8b55", "#3b6e5c", "#528c63"]));
      hillMesh.setColorAt(i, color);
    }
    hillMesh.instanceMatrix.needsUpdate = true;
    if (hillMesh.instanceColor) hillMesh.instanceColor.needsUpdate = true;
    this.group.add(hillMesh);

    // 6. Drifting Stylized Voxel Clouds
    const cloudCount = 42;
    const cloudGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
    const cloudMat = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.95,
        metalness: 0,
        transparent: true,
        opacity: 0.88,
      })
    );
    this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);

    for (let i = 0; i < cloudCount; i += 1) {
      this.clouds.push({
        x: rng.range(-this.cloudWrapBound, this.cloudWrapBound),
        y: rng.range(92, 145),
        z: rng.range(-this.cloudWrapBound, this.cloudWrapBound),
        scaleX: rng.range(20, 48),
        scaleY: rng.range(4, 9),
        scaleZ: rng.range(14, 28),
        speed: rng.range(2.2, 5.2),
      });
    }
    this.update(0);
    this.group.add(this.cloudMesh);
  }

  update(deltaSeconds: number): void {
    for (let i = 0; i < this.clouds.length; i += 1) {
      const c = this.clouds[i];
      c.x += c.speed * deltaSeconds;
      if (c.x > this.cloudWrapBound) {
        c.x = -this.cloudWrapBound;
      }
      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(c.scaleX, c.scaleY, c.scaleZ);
      this.dummy.updateMatrix();
      this.cloudMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;
  }
}
