import { system } from "@minecraft/server";

const NS = "unikio_exog";
const DIRS = ["north", "south", "east", "west"];

// A Script API estável não informa o formato do bloco de cima, então usamos o ID.
// Ajuste estas listas se algum bloco se comportar diferente do esperado.
const NO_COVER = /(button|lever|rail|sapling|short_grass|tall_grass|fern|flower|vine|redstone_wire|ladder)/;
const POST_ONLY = /(torch|sign|banner|pressure_plate|trip_wire|fence|_bars|glass_pane)$/;

/** O que o bloco de cima exige desta parede */
function readAbove(above) {
    const tall = { north: false, south: false, east: false, west: false };
    const result = { tall, post: false };
    if (!above || above.isAir || above.isLiquid) return result;

    const perm = above.permutation;

    // Parede deste add-on em cima: copia os lados dela
    if (perm.getState(`${NS}:post`) !== undefined) {
        for (const d of DIRS) tall[d] = perm.getState(`${NS}:${d}`) !== "none";
        result.post = perm.getState(`${NS}:post`) === true;
        return result;
    }

    // Parede vanilla em cima
    if (perm.getState("wall_post_bit") !== undefined) {
        for (const d of DIRS) tall[d] = perm.getState(`wall_connection_type_${d}`) !== "none";
        result.post = perm.getState("wall_post_bit") === true;
        return result;
    }

    const id = above.typeId;
    if (POST_ONLY.test(id)) {
        result.post = true;
    } else if (!NO_COVER.test(id) && perm.getState("minecraft:vertical_half") !== "top") {
        for (const d of DIRS) tall[d] = true;
    }
    return result;
}

/** A parede deve se ligar ao vizinho dessa direção, mesmo que o trait não ligue? */
function joins(neighbor, dir) {
    if (!neighbor) return false;
    const perm = neighbor.permutation;
    // Paredes deste add-on (qualquer variante) e paredes vanilla
    if (perm.getState(`${NS}:post`) !== undefined || perm.getState("wall_post_bit") !== undefined) return true;
    if (/(_bars|glass_pane)$/.test(neighbor.typeId)) return true;
    // Portão: só liga se estiver alinhado com a parede
    if (neighbor.typeId.endsWith("fence_gate")) {
        const facing = perm.getState("minecraft:cardinal_direction");
        const gateNS = facing === "north" || facing === "south";
        return gateNS === (dir === "east" || dir === "west");
    }
    return false;
}

function updateWall(block) {
    if (!block?.isValid || block.permutation.getState(`${NS}:post`) === undefined) return;

    const current = block.permutation;
    const above = readAbove(block.above());

    const con = {};
    const tall = {};
    for (const d of DIRS) {
        // o trait cuida dos blocos sólidos; joins() cuida do resto
        con[d] = current.getState(`minecraft:connection_${d}`) === true || joins(block[d](), d);
        tall[d] = con[d] && above.tall[d];
    }

    // Em linha reta ou cruz, o poste só aparece se o bloco de cima exigir
    const symmetric = con.north === con.south && con.east === con.west && (con.north || con.east);
    const post = !symmetric || above.post;

    let next = current.withState(`${NS}:post`, post);
    for (const d of DIRS) next = next.withState(`${NS}:${d}`, !con[d] ? "none" : tall[d] ? "tall" : "low");

    // Só grava se mudou (evita atualizações em loop)
    const changed = [`${NS}:post`, ...DIRS.map((d) => `${NS}:${d}`)]
        .some((s) => current.getState(s) !== next.getState(s));
    if (changed) block.setPermutation(next);
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(`${NS}:wall`, {
        onPlace: ({ block }) => system.run(() => updateWall(block)),
        onNeighborChanged: ({ block }) => updateWall(block),
    });
});