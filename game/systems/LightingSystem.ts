import * as THREE from "three";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import type { WorldEnvironment } from "@/game/world/Environment";

/**
 * Controls sun arc, hemisphere bounce lighting, gradient sky dome, night stars,
 * ocean tint, fog, and night-time window/streetlight emissive illumination.
 */
export class LightingSystem {
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly ambientLight: THREE.AmbientLight;

  private dayTop = new THREE.Color("#2563eb");
  private dayHorizon = new THREE.Color("#dbeafe");
  private sunsetTop = new THREE.Color("#312e81");
  private sunsetHorizon = new THREE.Color("#fb923c");
  private nightTop = new THREE.Color("#030712");
  private nightHorizon = new THREE.Color("#0f172a");

  private currentTop = new THREE.Color();
  private currentHorizon = new THREE.Color();

  private daySun = new THREE.Color("#fffbeb");
  private sunsetSun = new THREE.Color("#fb923c");
  private nightMoon = new THREE.Color("#93c5fd");

  private dayWater = new THREE.Color("#0e7490");
  private sunsetWater = new THREE.Color("#1e3a5f");
  private nightWater = new THREE.Color("#08162b");

  constructor(scene: THREE.Scene, worldSize: number) {
    this.ambientLight = new THREE.AmbientLight("#ffffff", 0.45);
    scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight("#bae6fd", "#334155", 0.78);
    this.hemiLight.position.set(0, 140, 0);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight("#fffbeb", 1.9);
    this.sunLight.position.set(125, 165, 95);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;

    const shadowHalf = Math.max(165, worldSize * 0.65);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 560;
    this.sunLight.shadow.camera.left = -shadowHalf;
    this.sunLight.shadow.camera.right = shadowHalf;
    this.sunLight.shadow.camera.top = shadowHalf;
    this.sunLight.shadow.camera.bottom = -shadowHalf;
    this.sunLight.shadow.bias = -0.00035;
    scene.add(this.sunLight);

    scene.fog = new THREE.FogExp2("#dbeafe", 0.00115);
  }

  applyTimeOfDay(
    timeOfDay: number,
    scene: THREE.Scene,
    materials: CityMaterialSet,
    environment?: WorldEnvironment
  ): void {
    const t = ((timeOfDay % 1) + 1) % 1;
    const sunElevation = Math.sin((t - 0.25) * Math.PI * 2);
    const sunAzimuth = (t - 0.25) * Math.PI * 2;
    const radius = 230;

    if (sunElevation >= -0.05) {
      this.sunLight.position.set(
        Math.cos(sunAzimuth) * radius,
        Math.max(24, sunElevation * radius),
        105
      );
    } else {
      this.sunLight.position.set(-110, 135, -85);
    }

    const dayFactor = THREE.MathUtils.clamp((sunElevation + 0.15) / 0.55, 0, 1);
    const sunsetBand = Math.exp(-Math.pow((sunElevation - 0.08) / 0.18, 2));
    const nightFactor = 1 - dayFactor;

    this.currentTop
      .copy(this.nightTop)
      .lerp(this.dayTop, dayFactor)
      .lerp(this.sunsetTop, sunsetBand * 0.65);

    this.currentHorizon
      .copy(this.nightHorizon)
      .lerp(this.dayHorizon, dayFactor)
      .lerp(this.sunsetHorizon, sunsetBand * 0.8);

    if (environment) {
      environment.skyUniforms.uTopColor.value.copy(this.currentTop);
      environment.skyUniforms.uHorizonColor.value.copy(this.currentHorizon);
      environment.starMaterial.opacity = THREE.MathUtils.clamp(
        (nightFactor - 0.25) * 1.25,
        0,
        0.9
      );
      environment.cloudMaterial.emissiveIntensity = THREE.MathUtils.lerp(0.02, 0.3, dayFactor);
      environment.cloudMaterial.color
        .set("#ffffff")
        .lerp(this.sunsetSun, sunsetBand * 0.45);
      environment.waterMaterial.color
        .copy(this.nightWater)
        .lerp(this.dayWater, dayFactor)
        .lerp(this.sunsetWater, sunsetBand * 0.5);
    }

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.currentHorizon);
      scene.fog.density = THREE.MathUtils.lerp(0.00145, 0.00095, dayFactor);
    }

    this.sunLight.color
      .copy(this.nightMoon)
      .lerp(this.daySun, dayFactor)
      .lerp(this.sunsetSun, sunsetBand * 0.78);
    this.sunLight.intensity = THREE.MathUtils.lerp(0.5, 1.95, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.36, 0.82, dayFactor);
    this.ambientLight.intensity = THREE.MathUtils.lerp(0.28, 0.45, dayFactor);

    materials.towerFacade.emissiveIntensity = THREE.MathUtils.lerp(0.18, 1.25, nightFactor);
    materials.fillerFacade.emissiveIntensity = THREE.MathUtils.lerp(0.08, 0.9, nightFactor);
    materials.lampBulb.emissiveIntensity = THREE.MathUtils.lerp(0.2, 2.5, nightFactor);
    materials.towerAccent.emissiveIntensity = THREE.MathUtils.lerp(0.5, 1.6, nightFactor);
    materials.towerDetailAccent.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.1, nightFactor);
    materials.towerDetailGlow.color.setScalar(THREE.MathUtils.lerp(0.7, 1.5, nightFactor));
    materials.vehicleHeadlight.emissiveIntensity = THREE.MathUtils.lerp(0.4, 2.4, nightFactor);
  }
}
