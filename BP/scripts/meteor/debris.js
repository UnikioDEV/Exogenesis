import { system } from "@minecraft/server";
import { DEBRIS_BLOCKS, DEBRIS_TABLES } from "./config.js";
import { buildShape } from "./shape.js";

const PROTECTED = new Set(["minecraft:bedrock", "minecraft:barrier", "minecraft:end_portal_frame"]);
const BLOCKS_PER_STEP = 64; // divide o trabalho para não travar o jogo

export function pickDebris(table) {
	let roll = Math.random() * table.reduce((sum, entry) => sum + entry.weight, 0);
	return table.find((entry) => (roll -= entry.weight) < 0);
}

/** Desce a partir do impacto até o fundo da cratera (ou do lago). */
function findFloor(dimension, { x, y, z }) {
	for (let blockY = Math.floor(y) + 2; blockY > dimension.heightRange.min; blockY--) {
		const block = dimension.getBlock({ x, y: blockY, z });
		if (!block) return undefined;
		if (!block.isAir && !block.isLiquid) return blockY;
	}
	return undefined;
}

function* build(dimension, center, shape) {
	let count = 0;
	for (const { x, y, z, isOre } of shape) {
		try {
			const block = dimension.getBlock({ x: center.x + x, y: center.y + y, z: center.z + z });
			if (block && !PROTECTED.has(block.typeId)) {
				block.setType(isOre ? DEBRIS_BLOCKS.ore : DEBRIS_BLOCKS.rock);
			}
		} catch {
			// fora dos limites do mundo ou em chunk não carregado
		}
		if (++count % BLOCKS_PER_STEP === 0) yield;
	}
}

export function placeDebris(dimension, location, size) {
	try {
		const floor = findFloor(dimension, location);
		if (floor === undefined) return;

		const entry = pickDebris(DEBRIS_TABLES[size]);
		const center = {
			x: Math.floor(location.x),
			y: floor + 1 + entry.lift,
			z: Math.floor(location.z),
		};
		system.runJob(build(dimension, center, buildShape(entry)));
	} catch (error) {
		console.warn(`[meteoro] falha ao criar os destroços: ${error}`);
	}
}