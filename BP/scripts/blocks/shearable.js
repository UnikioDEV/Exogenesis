import { system, EquipmentSlot, GameMode, ItemStack } from "@minecraft/server";

// Quebrado com tesoura, o bloco dropa ele mesmo.
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent("unikio_exog:shearable", {
        onPlayerBreak({ block, player, brokenBlockPermutation, dimension }) {
            if (!player || player.getGameMode() === GameMode.Creative) return;
            const item = player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
            if (item?.typeId !== "minecraft:shears") return;
            dimension.spawnItem(new ItemStack(brokenBlockPermutation.type.id), block.center());
        }
    });
});