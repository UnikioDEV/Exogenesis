import { world, system, GameMode } from "@minecraft/server";

// Funciona com qualquer laje que tenha o estado "unikio_exog:double"
const DOUBLE = "unikio_exog:double";
const HALF = "minecraft:vertical_half";
const OFFSET = { Up: "above", Down: "below", North: "north", South: "south", East: "east", West: "west" };

const isSingle = (block, typeId) =>
    block?.typeId === typeId && block.permutation.getState(DOUBLE) === false;

/** Qual laje simples deve virar dupla com este clique? */
function findTarget(block, face, typeId) {
    if (isSingle(block, typeId)) {
        const half = block.permutation.getState(HALF);
        // Clique direto na face "vazia" da laje
        if ((half === "bottom" && face === "Up") || (half === "top" && face === "Down")) return block;
    }
    // Clique num bloco vizinho, mirando o espaço onde já há uma laje
    const next = block[OFFSET[face]]();
    return isSingle(next, typeId) ? next : undefined;
}

function combine(player, block, typeId) {
    const container = player.getComponent("minecraft:inventory").container;
    const slot = player.selectedSlotIndex;
    const item = container.getItem(slot);
    if (!isSingle(block, typeId) || item?.typeId !== typeId) return;

    block.setWaterlogged(false);
    block.setPermutation(block.permutation.withState(DOUBLE, true).withState(HALF, "bottom"));
    block.dimension.playSound("use.stone", block.center());

    if (player.getGameMode() === GameMode.Creative) return;
    if (item.amount > 1) {
        item.amount -= 1;
        container.setItem(slot, item);
    } else {
        container.setItem(slot, undefined);
    }
}

world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    const { block, blockFace, itemStack, player } = event;
    if (!itemStack) return;

    const target = findTarget(block, blockFace, itemStack.typeId);
    if (!target) return;

    event.cancel = true; // impede a colocação normal
    if (event.isFirstEvent) system.run(() => combine(player, target, itemStack.typeId));
});