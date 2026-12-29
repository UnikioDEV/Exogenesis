import { system } from "@minecraft/server";
import { DEBRIS_TABLES, PROP_SIZE } from "./config.js";
import { pickDebris } from "./debris.js";
import { playBlast } from "./effects_impact.js";

/**
 * Explode um meteoro no ar e solta a loot correspondente aos destroços.
 * Serve para a explosão natural e para qualquer meio artificial (ex.: arma de defesa):
 * basta passar a entidade do meteoro. Retorna true se ele foi destruído.
 */
export function detonateMeteor(meteor) {
	try {
		if (!meteor.isValid) return false;
		const size = meteor.getProperty(PROP_SIZE);
		const entry = pickDebris(DEBRIS_TABLES[size]);
		if (!entry.loot) return false; // tamanho sem loot de explosão no ar

		const { dimension, location } = meteor;
		meteor.remove();
		playBlast(dimension, location, size);
		const { x, y, z } = location;
		dimension.runCommand(`loot spawn ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} loot "unikio_exog/meteor/${entry.loot}"`);
		return true;
	} catch (error) {
		console.warn(`[meteoro] falha na explosão no ar: ${error}`);
		return false;
	}
}

// Teste manual: /scriptevent unikio_exog:detonate
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
	if (id !== "unikio_exog:detonate" || !sourceEntity) return;
	for (const meteor of sourceEntity.dimension.getEntities({ type: "unikio_exog:meteor" })) {
		detonateMeteor(meteor);
	}
});