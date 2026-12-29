import { system } from "@minecraft/server";
import { BREAKS_BLOCKS, SIZES } from "./config.js";
import { placeDebris } from "./debris.js";
import { playBlast } from "./effects_impact.js";

const DEBRIS_DELAY = 2; // ticks entre a explosão e os destroços
const FIRE_DELAY = 30; // espera os destroços terminarem de aparecer

/** Acende até `amount` focos de fogo espalhados sobre o chão da cratera. */
function scatterFire(dimension, location, radius, amount) {
	for (let i = 0; i < amount; i++) {
		const x = Math.floor(location.x + (Math.random() * 2 - 1) * radius);
		const z = Math.floor(location.z + (Math.random() * 2 - 1) * radius);

		try {
			for (let y = Math.floor(location.y + radius); y > location.y - radius * 2; y--) {
				const block = dimension.getBlock({ x, y, z });
				if (!block || block.isAir) continue;
				const above = block.above();
				if (!block.isLiquid && above?.isAir) above.setType("minecraft:fire");
				break;
			}
		} catch {
			// fora dos limites do mundo ou em chunk não carregado
		}
	}
}

export function handleMeteorImpact(dimension, location, size) {
	const { explosion } = SIZES[size];
	playBlast(dimension, location, size);

	try {
		dimension.createExplosion(location, explosion.radius, {
			breaksBlocks: BREAKS_BLOCKS,
			causesFire: false, // o fogo é controlado pelo scatterFire
			allowUnderwater: false, // preserva a água
		});
	} catch (error) {
		console.warn(`[meteoro] falha na explosão: ${error}`);
	}

	system.runTimeout(() => placeDebris(dimension, location, size), DEBRIS_DELAY);
	if (BREAKS_BLOCKS && explosion.fires > 0) {
		system.runTimeout(() => scatterFire(dimension, location, explosion.radius, explosion.fires), FIRE_DELAY);
	}
}