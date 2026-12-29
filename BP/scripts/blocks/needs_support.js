import { system } from "@minecraft/server";

// Quebra o bloco (com drop) quando o bloco abaixo deixa de existir.
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent("unikio_exog:needs_support", {
        onNeighborChanged({ block, dimension }) {
            if (!block.isValid) return;
            const below = block.below();
            if (!below || !(below.isAir || below.isLiquid)) return;

            const { x, y, z } = block.location;
            dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
        }
    });
});