import { system, world, EquipmentSlot, GameMode } from "@minecraft/server";

const COMPONENT = "unikio_exog:bone_meal_grow";

// Sem onPlayerInteract, para não impedir a colocação de blocos sobre a planta.
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
	blockComponentRegistry.registerCustomComponent(COMPONENT, {});
});

function grow(block, player, into) {
	const equippable = player.getComponent("minecraft:equippable");
	const item = equippable?.getEquipment(EquipmentSlot.Mainhand);
	// A planta pode ter mudado entre o clique e a execução.
	if (item?.typeId !== "minecraft:bone_meal" || !block.getComponent(COMPONENT)) return;

	if (player.getGameMode() !== GameMode.Creative) {
		let remaining;
		if (item.amount > 1) {
			item.amount--;
			remaining = item;
		}
		equippable.setEquipment(EquipmentSlot.Mainhand, remaining);
	}

	const center = block.center();
	block.setType(into);
	block.dimension.playSound("item.bone_meal.use", center);
	block.dimension.spawnParticle("minecraft:crop_growth_emitter", center);
}

world.beforeEvents.playerInteractWithBlock.subscribe(({ block, player, itemStack, isFirstEvent }) => {
	if (!isFirstEvent || itemStack?.typeId !== "minecraft:bone_meal") return;
	const component = block.getComponent(COMPONENT);
	if (!component) return;
	const { into } = component.customComponentParameters.params;
	system.run(() => grow(block, player, into));
});