import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityBlock, CityConfig, TreeInstanceData } from "@/types/city";

const FOLIAGE_PALETTES = [
  "#2f855a",
  "#38a169",
  "#48bb78",
  "#276749",
  "#68d391",
] as const;

/**
 * Populates parks, public squares, and block corners with stylized voxel/low-poly trees.
 */
export function generateTrees(
  config: CityConfig,
  blocks: CityBlock[]
): TreeInstanceData[] {
  const rng = new SeededRandom(hashString(`trees:${config.id}:${config.seed}`));
  const trees: TreeInstanceData[] = [];
  let idx = 0;

  for (const block of blocks) {
    if (block.isPark) {
      const treeTarget = block.isPublicSquare ? 10 : rng.int(7, 13);
      const halfW = block.width * 0.4;
      const halfD = block.depth * 0.4;

      for (let i = 0; i < treeTarget; i += 1) {
        const localX = rng.range(-halfW, halfW);
        const localZ = rng.range(-halfD, halfD);
        // Leave central plaza open for fountain/monument in public squares
        if (block.isPublicSquare && Math.hypot(localX, localZ) < 4.5) {
          continue;
        }
        trees.push({
          id: `tree-${idx++}`,
          x: block.x + localX,
          y: 0.25,
          z: block.z + localZ,
          scale: rng.range(0.85, 1.45),
          rotationY: rng.range(0, Math.PI * 2),
          variant: rng.pick(["oak", "pine", "voxel"]),
          foliageColor: rng.pick(FOLIAGE_PALETTES),
        });
      }
    } else if (rng.chance(0.55)) {
      // Subtle sidewalk corner tree outside non-park blocks
      const cornerSignX = rng.chance(0.5) ? 1 : -1;
      const cornerSignZ = rng.chance(0.5) ? 1 : -1;
      trees.push({
        id: `tree-${idx++}`,
        x: block.x + cornerSignX * (block.width * 0.47),
        y: 0.2,
        z: block.z + cornerSignZ * (block.depth * 0.47),
        scale: rng.range(0.68, 0.92),
        rotationY: rng.range(0, Math.PI * 2),
        variant: "voxel",
        foliageColor: rng.pick(FOLIAGE_PALETTES),
      });
    }
  }

  return trees;
}
