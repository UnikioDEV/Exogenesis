import { system } from "@minecraft/server";
import { detonateMeteor } from "./airburst.js";
import { AIRBURST_HEIGHT, PROP_SIZE, SIZES } from "./config.js";
import { handleMeteorImpact } from "./impact.js";

const MAX_FLIGHT_TICKS = 20 * 40;
const MIN_TICKS_BEFORE_BLOCK_CHECK = 4;
const BLOCKED_RATIO = 0.6; // abaixo disso, o meteoro bateu em algo

const flights = new Set();

/** Registra um meteoro para ser conduzido a cada tick até o impacto. */
export function startFlight(meteor, direction, speed) {
    flights.add({
        meteor,
        direction,
        speed,
        velocity: {
            x: direction.x * speed,
            y: direction.y * speed,
            z: direction.z * speed,
        },
        ticks: 0,
    });
}

// Sorteado após o primeiro tick, quando o tamanho do meteoro já está definido.
function rollAirburst(meteor) {
    const chance = SIZES[meteor.getProperty(PROP_SIZE)]?.airburstChance ?? 0;
    if (Math.random() >= chance) return 0;
    return AIRBURST_HEIGHT.min + Math.random() * (AIRBURST_HEIGHT.max - AIRBURST_HEIGHT.min);
}

function impact(meteor, location, dimension) {
    let size = "medium";
    try {
        size = meteor.getProperty(PROP_SIZE) ?? size;
    } catch {
        // usa o tamanho padrão
    }

    handleMeteorImpact(dimension, location, size);

    try {
        meteor.remove();
    } catch {
        // já removido
    }
}

/** Retorna false quando o voo terminou (impacto ou entidade removida). */
function tickFlight(flight) {
    const { meteor, direction, speed, velocity } = flight;

    let location;
    let dimension;
    let current;
    try {
        if (!meteor.isValid) return false;
        location = meteor.location;
        dimension = meteor.dimension;
        current = meteor.getVelocity();
    } catch {
        return false;
    }

    flight.ticks++;
    if (flight.ticks > MAX_FLIGHT_TICKS) {
        meteor.remove();
        return false;
    }

    // Explosão no ar: acontece quando o chão está a menos de burstHeight blocos
    if (flight.ticks === 2) flight.burstHeight = rollAirburst(meteor);
    if (flight.burstHeight > 0) {
        try {
            const ground = dimension.getBlockFromRay(location, direction, {
                maxDistance: flight.burstHeight,
                includeLiquidBlocks: true,
            });
            if (ground && detonateMeteor(meteor)) return false;
        } catch {
            // chunk não carregado: tenta no próximo tick
        }
    }

    // Raio à frente: o meteoro bate quando o próximo passo atinge um bloco
    try {
        const hit = dimension.getBlockFromRay(location, direction, {
            maxDistance: speed + 1,
            includeLiquidBlocks: true,
        });
        if (hit) {
            const point = hit.faceLocation;
            const distance = Math.hypot(
                point.x - location.x,
                point.y - location.y,
                point.z - location.z
            );
            if (distance <= speed + 0.5) {
                impact(meteor, point, dimension);
                return false;
            }
        }
    } catch {
        // chunk não carregado: segue voando
    }

    // Se o meteoro deixou de avançar na direção do voo, ele colidiu com algo
    const along = current.x * direction.x + current.y * direction.y + current.z * direction.z;
    if (flight.ticks > MIN_TICKS_BEFORE_BLOCK_CHECK && along < speed * BLOCKED_RATIO) {
        impact(meteor, location, dimension);
        return false;
    }

    // Mantém a velocidade constante, compensando o atrito
    meteor.applyImpulse({
        x: velocity.x - current.x,
        y: velocity.y - current.y,
        z: velocity.z - current.z,
    });

    return true;
}

system.runInterval(() => {
    for (const flight of flights) {
        if (!tickFlight(flight)) flights.delete(flight);
    }
});