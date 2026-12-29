import { world } from "@minecraft/server";
import { DIRECTIONS } from "./config.js";

const OVERRIDE_KEY = "unikio_exog:meteor_direction_override";

export function getAutoDirection() {
    return DIRECTIONS[world.getDay() % DIRECTIONS.length];
}

function readOverride() {
    const raw = world.getDynamicProperty(OVERRIDE_KEY);
    if (typeof raw !== "string") return undefined;

    try {
        const data = JSON.parse(raw);
        // O ajuste manual vale só no dia em que foi feito
        return data.day === world.getDay() ? data.direction : undefined;
    } catch {
        return undefined;
    }
}

export function hasOverride() {
    return readOverride() !== undefined;
}

export function getDirection() {
    return readOverride() ?? getAutoDirection();
}

export function setOverride(direction) {
    world.setDynamicProperty(
        OVERRIDE_KEY,
        JSON.stringify({ day: world.getDay(), direction })
    );
}

export function clearOverride() {
    world.setDynamicProperty(OVERRIDE_KEY, undefined);
}