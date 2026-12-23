import * as THREE from "three";
import { DISTRICT_SPECS } from "@/constants/districts";
import { createFountainModel, createStreetlightModel } from "@/game/assets/natureModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { CityWorldData } from "@/types/game";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityTheme } from "@/game/themes/CityTheme";
import type { CityMaterialSet } from "./Materials";
import { applySnowCap, createSnowCapMesh, fillerSnowCap } from "./snowCaps";

/** Top surface of the asphalt base box (-0.02 centre, 0.18 tall). */
const ROAD_TOP_Y = 0.07;
const MARKING_HEIGHT = 0.05;
/**
 * Markings are boxes whose top sits clearly above the asphalt. Putting it exactly
 * level with the road (as before) made both surfaces fight for the same depth value,
 * which flickers whenever the camera moves.
 */
const MARKING_Y = ROAD_TOP_Y + MARKING_HEIGHT / 2;

/** Lawn surface height; the fountain model sits on it. */
const FOUNTAIN_BASE_Y = 0.4;
/** Sidewalk surface height; street light bases sit slightly into it. */
const STREETLIGHT_BASE_Y = 0.3;

/**
 * Renders the static/instanced urban fabric:
 * - Ground plane & outer terrain apron
 * - District-tinted block sidewalks & parks
 * - Central public square plaza & fountain
 * - Road segments, lane stripes, intersections & crosswalks
 * - Streetlight poles & night-reactive bulbs
 * - Background filler buildings on non-developer plots
 */
export function createCityEnvironmentMeshes(
  world: CityWorldData,
  materials: CityMaterialSet,
  resources: ResourceManager,
  theme: CityTheme = defaultTheme
): THREE.Group {
  const group = new THREE.Group();
  group.name = "CityEnvironment";

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // 1. Subtle asphalt base under the grid so road seams never show gaps
  const roadBaseGeo = resources.trackGeometry(
    new THREE.BoxGeometry(world.worldSize, 0.18, world.worldSize)
  );
  const roadBaseMesh = new THREE.Mesh(roadBaseGeo, materials.road);
  roadBaseMesh.position.y = -0.02;
  roadBaseMesh.receiveShadow = true;
  group.add(roadBaseMesh);

  // 2. Road lane markings (instanced dashes along each road segment)
  const laneGeo = resources.trackGeometry(new THREE.BoxGeometry(1, MARKING_HEIGHT, 0.3));
  const laneCount = world.roads.length * 3;
  const laneMesh = new THREE.InstancedMesh(laneGeo, materials.roadMarking, laneCount);
  laneMesh.receiveShadow = true;
  let laneIdx = 0;

  for (const road of world.roads) {
    for (let k = -1; k <= 1; k += 1) {
      const offset = k * (road.length * 0.28);
      if (road.orientation === "horizontal") {
        dummy.position.set(road.x + offset, MARKING_Y, road.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(2.4, 1, road.isAvenue ? 1.4 : 1);
      } else {
        dummy.position.set(road.x, MARKING_Y, road.z + offset);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.scale.set(2.4, 1, road.isAvenue ? 1.4 : 1);
      }
      dummy.updateMatrix();
      laneMesh.setMatrixAt(laneIdx++, dummy.matrix);
    }
  }
  laneMesh.instanceMatrix.needsUpdate = true;
  group.add(laneMesh);

  // 3. Crosswalk zebra bars at internal intersections
  const crosswalkInts = world.intersections.filter((i) => i.hasCrosswalk);
  if (crosswalkInts.length > 0) {
    const stripeGeo = resources.trackGeometry(new THREE.BoxGeometry(0.4, MARKING_HEIGHT, 1.3));
    const stripesPerInt = 8; // 2 per approach * 4 approaches (stylized)
    const crosswalkMesh = new THREE.InstancedMesh(
      stripeGeo,
      materials.roadMarking,
      crosswalkInts.length * stripesPerInt
    );
    let cwIdx = 0;
    for (const inter of crosswalkInts) {
      const r = inter.size * 0.45;
      for (const s of [-0.9, 0.9]) {
        // North & South
        dummy.position.set(inter.x + s, MARKING_Y, inter.z - r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crosswalkMesh.setMatrixAt(cwIdx++, dummy.matrix);

        dummy.position.set(inter.x + s, MARKING_Y, inter.z + r);
        dummy.updateMatrix();
        crosswalkMesh.setMatrixAt(cwIdx++, dummy.matrix);

        // East & West
        dummy.position.set(inter.x - r, MARKING_Y, inter.z + s);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        crosswalkMesh.setMatrixAt(cwIdx++, dummy.matrix);

        dummy.position.set(inter.x + r, MARKING_Y, inter.z + s);
        dummy.updateMatrix();
        crosswalkMesh.setMatrixAt(cwIdx++, dummy.matrix);
      }
    }
    crosswalkMesh.instanceMatrix.needsUpdate = true;
    group.add(crosswalkMesh);
  }

  // 4. City Blocks (buildable district sidewalks + park lawns)
  const buildableBlocks = world.blocks.filter((b) => !b.isPark);
  const parkBlocks = world.blocks.filter((b) => b.isPark);

  if (buildableBlocks.length > 0) {
    const blockGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 0.36, 1));
    const blockMesh = new THREE.InstancedMesh(
      blockGeo,
      materials.sidewalk,
      buildableBlocks.length
    );
    blockMesh.receiveShadow = true;

    buildableBlocks.forEach((block, i) => {
      dummy.position.set(block.x, 0.16, block.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(block.width, 1, block.depth);
      dummy.updateMatrix();
      blockMesh.setMatrixAt(i, dummy.matrix);

      // Subtle district-tinted sidewalk border tone
      const tint = new THREE.Color(DISTRICT_SPECS[block.districtType].groundTint);
      tint.lerp(new THREE.Color("#cbd5e1"), 0.68);
      blockMesh.setColorAt(i, tint);
    });
    blockMesh.instanceMatrix.needsUpdate = true;
    if (blockMesh.instanceColor) blockMesh.instanceColor.needsUpdate = true;
    group.add(blockMesh);
  }

  if (parkBlocks.length > 0) {
    const curbGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 0.34, 1));
    const lawnGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 0.44, 1));
    const curbMesh = new THREE.InstancedMesh(curbGeo, materials.plazaStone, parkBlocks.length);
    const lawnMesh = new THREE.InstancedMesh(lawnGeo, materials.parkGrass, parkBlocks.length);
    const fountainModel = createFountainModel();
    resources.trackGeometry(fountainModel.stone);
    resources.trackGeometry(fountainModel.water);
    resources.trackGeometry(fountainModel.spray);
    curbMesh.receiveShadow = true;
    lawnMesh.receiveShadow = true;

    parkBlocks.forEach((park, i) => {
      dummy.position.set(park.x, 0.15, park.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(park.width, 1, park.depth);
      dummy.updateMatrix();
      curbMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(park.x, 0.19, park.z);
      dummy.scale.set(park.width - 2.2, 1, park.depth - 2.2);
      dummy.updateMatrix();
      lawnMesh.setMatrixAt(i, dummy.matrix);

      if (park.isPublicSquare) {
        // Central civic plaza: paved apron, basin, tiered fountain, spray and benches
        const parts: [THREE.BufferGeometry, THREE.Material, boolean][] = [
          [fountainModel.stone, materials.fountainStone, true],
          [fountainModel.water, materials.water, false],
          [fountainModel.spray, materials.fountainSpray, false],
        ];
        for (const [geometry, material, castsShadow] of parts) {
          const mesh = new THREE.Mesh(geometry, material);
          mesh.position.set(park.x, FOUNTAIN_BASE_Y, park.z);
          mesh.castShadow = castsShadow;
          mesh.receiveShadow = castsShadow;
          group.add(mesh);
        }
      }
    });

    curbMesh.instanceMatrix.needsUpdate = true;
    lawnMesh.instanceMatrix.needsUpdate = true;
    group.add(curbMesh);
    group.add(lawnMesh);
  }

  // 5. Streetlights (poles + warm glowing bulbs)
  if (world.streetlights.length > 0) {
    const lightModel = createStreetlightModel();
    const poleGeo = resources.trackGeometry(lightModel.pole);
    const bulbGeo = resources.trackGeometry(lightModel.bulb);

    const poleMesh = new THREE.InstancedMesh(
      poleGeo,
      materials.poleMetal,
      world.streetlights.length
    );
    const bulbMesh = new THREE.InstancedMesh(
      bulbGeo,
      materials.lampBulb,
      world.streetlights.length
    );
    poleMesh.castShadow = true;

    // rotationY orients +Z toward the road, so the lamp arm hangs over the street
    world.streetlights.forEach((light, i) => {
      dummy.position.set(light.x, STREETLIGHT_BASE_Y, light.z);
      dummy.rotation.set(0, light.rotationY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleMesh.setMatrixAt(i, dummy.matrix);
      bulbMesh.setMatrixAt(i, dummy.matrix);
    });
    poleMesh.instanceMatrix.needsUpdate = true;
    bulbMesh.instanceMatrix.needsUpdate = true;
    group.add(poleMesh);
    group.add(bulbMesh);
  }

  // 6. Background filler buildings on remaining unoccupied plots
  if (world.fillerBuildings.length > 0) {
    const bodyGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
    const roofGeo = resources.trackGeometry(new THREE.BoxGeometry(0.82, 0.55, 0.82));

    const bodyMesh = new THREE.InstancedMesh(
      bodyGeo,
      materials.fillerFacade,
      world.fillerBuildings.length
    );
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;

    const roofMesh = new THREE.InstancedMesh(
      roofGeo,
      materials.plazaStone,
      world.fillerBuildings.length
    );
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;

    world.fillerBuildings.forEach((b, i) => {
      dummy.position.set(b.x, 0.34 + b.height / 2, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, dummy.matrix);
      color.set(b.color);
      bodyMesh.setColorAt(i, color);

      dummy.position.set(b.x, 0.34 + b.height + 0.27, b.z);
      dummy.scale.set(b.width, 1, b.depth);
      dummy.updateMatrix();
      roofMesh.setMatrixAt(i, dummy.matrix);
    });

    bodyMesh.instanceMatrix.needsUpdate = true;
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
    roofMesh.instanceMatrix.needsUpdate = true;

    group.add(bodyMesh);
    group.add(roofMesh);

    // Christmas: one instanced snow cap per roof
    if (theme.features.snowCaps) {
      const snowMesh = createSnowCapMesh(world.fillerBuildings.length, resources, "FillerSnowCaps");
      world.fillerBuildings.forEach((b, i) => {
        applySnowCap(dummy, fillerSnowCap(b));
        snowMesh.setMatrixAt(i, dummy.matrix);
      });
      snowMesh.instanceMatrix.needsUpdate = true;
      group.add(snowMesh);
    }
  }

  return group;
}
