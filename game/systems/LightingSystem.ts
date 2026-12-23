import * as THREE from "three";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityTheme, LightingLook } from "@/game/themes/CityTheme";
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

  private readonly look: LightingLook;

  private dayTop: THREE.Color;
  private dayHorizon: THREE.Color;
  private sunsetTop: THREE.Color;
  private sunsetHorizon: THREE.Color;
  private nightTop: THREE.Color;
  private nightHorizon: THREE.Color;

  private currentTop = new THREE.Color();
  private currentHorizon = new THREE.Color();

  private daySun: THREE.Color;
  private sunsetSun: THREE.Color;
  private nightMoon: THREE.Color;

  private dayWater: THREE.Color;
  private sunsetWater: THREE.Color;
  private nightWater: THREE.Color;

  private festive: CityTheme["festive"];

  constructor(scene: THREE.Scene, worldSize: number, theme: CityTheme = defaultTheme) {
    const look = theme.lighting;
    this.festive = theme.festive;
    this.look = look;
    this.dayTop = new THREE.Color(look.dayTop);
    this.dayHorizon = new THREE.Color(look.dayHorizon);
    this.sunsetTop = new THREE.Color(look.sunsetTop);
    this.sunsetHorizon = new THREE.Color(look.sunsetHorizon);
    this.nightTop = new THREE.Color(look.nightTop);
    this.nightHorizon = new THREE.Color(look.nightHorizon);
    this.daySun = new THREE.Color(look.daySun);
    this.sunsetSun = new THREE.Color(look.sunsetSun);
    this.nightMoon = new THREE.Color(look.nightMoon);
    this.dayWater = new THREE.Color(look.dayWater);
    this.sunsetWater = new THREE.Color(look.sunsetWater);
    this.nightWater = new THREE.Color(look.nightWater);

    this.ambientLight = new THREE.AmbientLight(look.ambient.color, look.ambient.intensity);
    scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(
      look.hemisphere.sky,
      look.hemisphere.ground,
      look.hemisphere.intensity
    );
    this.hemiLight.position.set(0, 140, 0);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(look.sun.color, look.sun.intensity);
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

    scene.fog = new THREE.FogExp2(look.fog.color, look.fog.density);
  }

  applyTimeOfDay(
    timeOfDay: number,
    scene: THREE.Scene,
    materials: CityMaterialSet,
    environment?: WorldEnvironment
  ): void {
    const look = this.look;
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
      environment.cloudMaterial.emissiveIntensity = THREE.MathUtils.lerp(look.cloudEmissive.night, look.cloudEmissive.day, dayFactor);
      environment.cloudMaterial.color
        .set(this.look.cloudBase)
        .lerp(this.sunsetSun, sunsetBand * 0.45);
      environment.waterMaterial.color
        .copy(this.nightWater)
        .lerp(this.dayWater, dayFactor)
        .lerp(this.sunsetWater, sunsetBand * 0.5);
    }

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.currentHorizon);
      scene.fog.density = THREE.MathUtils.lerp(look.fog.nightDensity, look.fog.dayDensity, dayFactor);
    }

    this.sunLight.color
      .copy(this.nightMoon)
      .lerp(this.daySun, dayFactor)
      .lerp(this.sunsetSun, sunsetBand * 0.78);
    this.sunLight.intensity = THREE.MathUtils.lerp(look.sunIntensity.night, look.sunIntensity.day, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(look.hemiIntensity.night, look.hemiIntensity.day, dayFactor);
    this.ambientLight.intensity = THREE.MathUtils.lerp(look.ambientIntensity.night, look.ambientIntensity.day, dayFactor);

    materials.towerFacade.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.towerFacade.day,
      look.emissive.towerFacade.night,
      nightFactor
    );
    materials.fillerFacade.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.fillerFacade.day,
      look.emissive.fillerFacade.night,
      nightFactor
    );
    materials.lampBulb.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.lampBulb.day,
      look.emissive.lampBulb.night,
      nightFactor
    );
    materials.towerAccent.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.towerAccent.day,
      look.emissive.towerAccent.night,
      nightFactor
    );
    materials.towerDetailAccent.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.towerDetailAccent.day,
      look.emissive.towerDetailAccent.night,
      nightFactor
    );
    materials.towerDetailGlow.color.setScalar(
      THREE.MathUtils.lerp(look.emissive.towerDetailGlow.day, look.emissive.towerDetailGlow.night, nightFactor)
    );
    if (materials.festive) {
      const f = this.festive;
      materials.festive.lights.color.setScalar(THREE.MathUtils.lerp(f.lightDay, f.lightNight, nightFactor));
      materials.festive.star.emissiveIntensity = THREE.MathUtils.lerp(f.starDay, f.starNight, nightFactor);
      for (const glow of materials.festive.glows ?? []) {
        glow.uniforms.uStrength.value = THREE.MathUtils.lerp(f.glowDay, f.glowNight, nightFactor);
      }
    }
    materials.vehicleHeadlight.emissiveIntensity = THREE.MathUtils.lerp(
      look.emissive.vehicleHeadlight.day,
      look.emissive.vehicleHeadlight.night,
      nightFactor
    );
  }
}
