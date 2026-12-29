import { system, world, EquipmentSlot, GameMode } from "@minecraft/server";

const VERTICAL_RANGE = 5;
const randomRadius = () => 2 + Math.floor(Math.random() * 2); // 2 ou 3, como no vanilla

// Procura, numa coluna, o bloco de superfície (sólido com ar em cima).
function findGround(dimension, x, startY, z) {
	const get = (y) => dimension.getBlock({ x, y, z });
	let y = startY;
	for (let i = 0; i < VERTICAL_RANGE && get(y)?.isAir; i++) y--;
	for (let i = 0; i < VERTICAL_RANGE && get(y)?.isAir === false; i++) y++;
	const above = get(y);
	const ground = get(y - 1);
	if (!above?.isAir || !ground || ground.isAir || ground.isLiquid) return undefined;
	return { ground, above };
}

// Sorteia no máximo uma planta, de acordo com a chance de cada uma.
function pickVegetation(vegetation, chances) {
	let roll = Math.random();
	return vegetation.find((_, index) => (roll -= chances[index]) < 0);
}

function spread(origin, { replaceable, vegetation, vegetation_chances }) {
	const { dimension, typeId: moss } = origin;
	const { x, y, z } = origin.location;
	const radiusX = randomRadius();
	const radiusZ = randomRadius();

	for (let dx = -radiusX; dx <= radiusX; dx++) {
		for (let dz = -radiusZ; dz <= radiusZ; dz++) {
			const edgeX = Math.abs(dx) === radiusX;
			const edgeZ = Math.abs(dz) === radiusZ;
			if (edgeX && edgeZ) continue;
			if ((edgeX || edgeZ) && Math.random() > 0.75) continue;

			try {
				const column = findGround(dimension, x + dx, y + 1, z + dz);
				if (!column) continue;
				const { ground, above } = column;
				if (replaceable.includes(ground.typeId)) ground.setType(moss);
				else if (ground.typeId !== moss) continue;
				const plant = pickVegetation(vegetation, vegetation_chances);
				if (plant) above.setType(plant);
			} catch {
				// Coluna fora dos limites do mundo ou em chunk não carregado.
			}
		}
	}
}

const COMPONENT = "unikio_exog:moss_spread";

// Sem onPlayerInteract: esse gancho torna o bloco interativo e impede colocar blocos nele.
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
	blockComponentRegistry.registerCustomComponent(COMPONENT, {});
});

function useBoneMeal(block, player, params) {
	const equippable = player.getComponent("minecraft:equippable");
	const item = equippable?.getEquipment(EquipmentSlot.Mainhand);
	if (item?.typeId !== "minecraft:bone_meal" || !block.above()?.isAir) return;

	if (player.getGameMode() !== GameMode.Creative) {
		let remaining;
		if (item.amount > 1) {
			item.amount--;
			remaining = item;
		}
		equippable.setEquipment(EquipmentSlot.Mainhand, remaining);
	}

	const center = block.center();
	block.dimension.playSound("item.bone_meal.use", center);
	block.dimension.spawnParticle("minecraft:crop_growth_emitter", { x: center.x, y: center.y + 0.6, z: center.z });
	spread(block, params);
}

world.beforeEvents.playerInteractWithBlock.subscribe(({ block, player, itemStack, isFirstEvent }) => {
	if (!isFirstEvent || itemStack?.typeId !== "minecraft:bone_meal") return;
	const component = block.getComponent(COMPONENT);
	if (!component) return;
	const { params } = component.customComponentParameters;
	// Eventos "before" não podem alterar o mundo; a ação roda logo em seguida.
	system.run(() => useBoneMeal(block, player, params));
});