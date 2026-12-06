import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TowerData } from "@/types/developer";
import { getTowerSummitPosition } from "./CrownMarker";

function getRankBadgeStyle(rank: number): {
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  usernameColor: string;
  rankLabel: string;
} {
  if (rank === 1) {
    return {
      borderColor: "#fbbf24",
      badgeBg: "#fbbf24",
      badgeText: "#091224",
      usernameColor: "#fef08a",
      rankLabel: "👑 #1",
    };
  }
  if (rank === 2) {
    return {
      borderColor: "#e2e8f0",
      badgeBg: "#e2e8f0",
      badgeText: "#091224",
      usernameColor: "#f8fafc",
      rankLabel: "👑 #2",
    };
  }
  if (rank === 3) {
    return {
      borderColor: "#d97736",
      badgeBg: "#d97736",
      badgeText: "#091224",
      usernameColor: "#fed7aa",
      rankLabel: "👑 #3",
    };
  }
  return {
    borderColor: "#38bdf8",
    badgeBg: "rgba(56, 189, 248, 0.22)",
    badgeText: "#7dd3fc",
    usernameColor: "#f8fafc",
    rankLabel: `#${rank}`,
  };
}

function createLabelSprite(
  tower: TowerData,
  resources: ResourceManager
): THREE.Sprite {
  const rank = tower.cityRank > 0 ? tower.cityRank : 10;
  const style = getRankBadgeStyle(rank);

  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 84;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Outer pill backdrop
    ctx.fillStyle = rank <= 3 ? "rgba(15, 23, 42, 0.94)" : "rgba(9, 18, 36, 0.88)";
    ctx.beginPath();
    ctx.roundRect(8, 8, 384, 68, 34);
    ctx.fill();

    ctx.lineWidth = rank <= 3 ? 4 : 3;
    ctx.strokeStyle = style.borderColor;
    ctx.stroke();

    // Rank badge pill on the left
    const badgeWidth = rank <= 3 ? 92 : rank >= 10 ? 74 : 64;
    ctx.fillStyle = style.badgeBg;
    ctx.beginPath();
    ctx.roundRect(18, 18, badgeWidth, 48, 24);
    ctx.fill();

    ctx.fillStyle = style.badgeText;
    ctx.font = "bold 23px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(style.rankLabel, 18 + badgeWidth / 2, 43);

    // Username on the right
    const textStartX = 18 + badgeWidth + 14;
    const maxTextWidth = 384 - textStartX - 10;
    ctx.fillStyle = style.usernameColor;
    ctx.font = "bold 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`@${tower.developer.username}`, textStartX, 43, maxTextWidth);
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
  if (rank === 1) {
    sprite.scale.set(16.2, 3.5, 1);
  } else if (rank <= 3) {
    sprite.scale.set(15.2, 3.25, 1);
  } else {
    sprite.scale.set(14.0, 3.0, 1);
  }
  return sprite;
}

function createNameSprite(
  tower: TowerData,
  resources: ResourceManager
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(9, 18, 36, 0.78)";
    ctx.beginPath();
    ctx.roundRect(4, 6, 248, 44, 22);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
    ctx.stroke();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 22px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`@${tower.developer.username}`, 128, 29, 228);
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
  sprite.scale.set(7.2, 1.58, 1);
  return sprite;
}

/**
 * Renders dynamic floating 3D rank sky markers over the city's Top 10 towers
 * so users can immediately spot the Top 3 Gold/Silver/Bronze crowns and Top 10 leaders.
 */
export class TowerLabels {
  readonly group = new THREE.Group();

  constructor(towers: TowerData[], resources: ResourceManager) {
    this.group.name = "LandmarkLabels";
    const landmarks = towers
      .filter((t) => t.isTopTen)
      .sort((a, b) => a.cityRank - b.cityRank);

    for (const tower of landmarks) {
      const sprite = createLabelSprite(tower, resources);
      const summit = getTowerSummitPosition(tower, 1);
      const verticalOffset =
        tower.cityRank === 1 ? 8.2 : tower.cityRank <= 3 ? 7.5 : 5.4;
      sprite.position.set(summit.x, summit.y + verticalOffset, summit.z);
      this.group.add(sprite);
    }

    for (const tower of towers) {
      if (tower.isTopTen) continue;
      const sprite = createNameSprite(tower, resources);
      const summit = getTowerSummitPosition(tower, 1);
      sprite.position.set(summit.x, summit.y + 2.4, summit.z);
      this.group.add(sprite);
    }
  }
}
