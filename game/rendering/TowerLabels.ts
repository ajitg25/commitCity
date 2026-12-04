import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TowerData } from "@/types/developer";

function createLabelSprite(
  text: string,
  accentColor: string,
  resources: ResourceManager
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Pill backdrop
    ctx.fillStyle = "rgba(9, 18, 36, 0.86)";
    ctx.beginPath();
    ctx.roundRect(8, 8, 304, 56, 28);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 160, 37, 276);
  }

  const texture = resources.trackTexture(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = resources.trackMaterial(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    })
  );

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(13, 3.0, 1);
  return sprite;
}

/**
 * Renders floating 3D sky markers over the city's tallest landmark towers
 * so flying through the skyline feels alive and navigable.
 */
export class TowerLabels {
  readonly group = new THREE.Group();

  constructor(towers: TowerData[], resources: ResourceManager) {
    this.group.name = "LandmarkLabels";
    const landmarks = [...towers]
      .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
      .slice(0, 8);

    for (const tower of landmarks) {
      const sprite = createLabelSprite(
        `@${tower.developer.username}`,
        tower.accentColor,
        resources
      );
      const spireLift = tower.tier === 5 ? 9.5 : tower.tier === 4 ? 7.0 : 4.5;
      sprite.position.set(
        tower.worldX,
        tower.sceneHeight + spireLift + 3.2,
        tower.worldZ
      );
      this.group.add(sprite);
    }
  }
}
