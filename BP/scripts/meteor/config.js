export const METEOR_ID = "unikio_exog:meteor";

// speed: blocos por tick | shockwaveScale: tamanho do anel
// impactDistance: distância do impacto até o jogador
// explosion: raio e quantidade máxima de focos de fogo
// particleScale: tamanho das partículas | airburstChance: chance de explodir no ar
export const SIZES = {
    small: {
        speed: 4.8, shockwaveScale: 0.25,
        impactDistance: { min: 10, max: 35 },
        explosion: { radius: 2, fires: 0 },
        particleScale: 1.5,
        airburstChance: 1 / 6,
    },
    medium: {
        speed: 4.0, shockwaveScale: 0.5,
        impactDistance: { min: 16, max: 40 },
        explosion: { radius: 4, fires: 0 },
        particleScale: 2.0,
        airburstChance: 1 / 10,
    },
    large: {
        speed: 3.4, shockwaveScale: 0.75,
        impactDistance: { min: 24, max: 48 },
        explosion: { radius: 7, fires: 5 },
        particleScale: 3.0,
        airburstChance: 0,
    },
    colossal: {
        speed: 2.8, shockwaveScale: 1,
        impactDistance: { min: 36, max: 56 },
        explosion: { radius: 11, fires: 10 },
        particleScale: 3.8,
        airburstChance: 0,
    },
};

// Altura (blocos acima do chão) em que acontece a explosão no ar
export const AIRBURST_HEIGHT = { min: 30, max: 55 };

// false = o impacto não quebra blocos nem causa fogo (os destroços ainda aparecem)
export const BREAKS_BLOCKS = true;

export const DEBRIS_BLOCKS = {
    rock: "unikio_exog:exolith",
    ore: "unikio_exog:exolith_iron_ore",
};

// Tabelas de destroços. Quanto maior o weight, mais comum.
// rocks: quantas "pedras" se fundem [mín, máx] | radius: raio de cada uma [mín, máx]
// ore: fração de minério (0.08 = 8%) | lift: altura do centro (negativo = mais enterrado)
// loot: tabela em loot_tables/unikio_exog/meteor, usada se explodir no ar
const debris = (weight, rocks, radius, ore, lift, loot) => ({ weight, rocks, radius, ore, lift, loot });

export const DEBRIS_TABLES = {
    small: [
        debris(60, [1, 1], [0, 0], 0, 0, "small_exolith"), // bloco único
        debris(25, [2, 4], [0.5, 0.9], 0, 0, "small_cluster"), // pequeno aglomerado
        debris(15, [1, 1], [0, 0], 1, 0, "small_iron"), // minério único
    ],
    medium: [
        debris(75, [2, 3], [1.0, 1.3], 0, 0, "medium_exolith"),
        debris(25, [2, 3], [1.0, 1.3], 0.15, 0, "medium_iron"),
    ],
    large: [
        debris(70, [3, 4], [1.4, 1.9], 0, 0),
        debris(30, [3, 4], [1.4, 1.9], 0.08, 0),
    ],
    colossal: [
        debris(65, [5, 7], [2.0, 2.8], 0, 0),
        debris(35, [5, 7], [2.0, 2.8], 0.08, 0),
    ],
};

// Ordem do ciclo diário: um dia por direção, depois volta ao norte
export const DIRECTIONS = ["north", "west", "south", "east"];

// Direção em que o meteoro VIAJA na horizontal
export const HEADINGS = {
    north: { x: 0, z: -1 },
    west: { x: -1, z: 0 },
    south: { x: 0, z: 1 },
    east: { x: 1, z: 0 },
};

export const FLIGHT = {
    tiltDegrees: 20, // inclinação em relação à vertical
    tiltJitter: 4,
    spawnHeight: 100, // altura inicial acima do ponto de impacto
    minHeight: 80,
    heightMargin: 4,
    placementAttempts: 8,
    boomRange: 320,
    impactRange: 240,
    soundDelayPerBlock: 0.1, // ticks de atraso por bloco de distância
};

// Sons provisórios do jogo; troque pelos seus depois
export const SOUNDS = {
    boom: [
        { id: "ambient.weather.thunder", volume: 1.3, pitch: 0.7 },
        { id: "random.explode", volume: 0.9, pitch: 0.5 },
    ],
    impact: [{ id: "random.explode", volume: 1.4, pitch: 0.8 }],
};

export const PARTICLES = {
    shockwave: "unikio_exog:meteor_shockwave",
    impact: "minecraft:huge_explosion_emitter",
    impactSmoke: "unikio_exog:meteor_impact_smoke",
    impactDebris: "unikio_exog:meteor_impact_debris",
};

export const PROP_SIZE = "unikio_exog:size";
export const PROP_PITCH = "unikio_exog:pitch";