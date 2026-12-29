import { MolangVariableMap } from "@minecraft/server";
import { FLIGHT, PARTICLES, SIZES, SOUNDS } from "./config.js";
import { playFarSound } from "./effects.js";

/** Partículas e sons de uma explosão de meteoro, no chão ou no ar. */
export function playBlast(dimension, location, size) {
	const variables = new MolangVariableMap();
	variables.setFloat("variable.scale", SIZES[size].particleScale);

	for (const particle of [PARTICLES.impact, PARTICLES.impactSmoke, PARTICLES.impactDebris]) {
		try {
			dimension.spawnParticle(particle, location, variables);
		} catch {
			// chunk não carregado
		}
	}

	for (const sound of SOUNDS.impact) {
		playFarSound(dimension, sound.id, location, {
			range: FLIGHT.impactRange,
			volume: sound.volume,
			pitch: sound.pitch,
			delayPerBlock: FLIGHT.soundDelayPerBlock,
		});
	}
}