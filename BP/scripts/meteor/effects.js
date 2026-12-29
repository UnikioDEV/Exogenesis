import { system } from "@minecraft/server";

/**
 * Toca um som para cada jogador dentro do alcance. O som é posicionado perto do
 * jogador, na direção da origem, para ser audível mesmo muito longe.
 */
export function playFarSound(
    dimension,
    soundId,
    origin,
    { range, volume = 1, pitch = 1, minVolume = 0.15, emitDistance = 12, delayPerBlock = 0 }
) {
    for (const player of dimension.getPlayers()) {
        const dx = origin.x - player.location.x;
        const dy = origin.y - player.location.y;
        const dz = origin.z - player.location.z;
        const distance = Math.hypot(dx, dy, dz);
        if (distance > range) continue;

        const factor = distance > 0 ? Math.min(distance, emitDistance) / distance : 0;
        const location = {
            x: player.location.x + dx * factor,
            y: player.location.y + dy * factor,
            z: player.location.z + dz * factor,
        };
        const finalVolume = Math.max(minVolume, volume * (1 - distance / range));

        const play = () => {
            try {
                player.playSound(soundId, { location, volume: finalVolume, pitch });
            } catch {
                // jogador saiu do mundo
            }
        };

        const delay = Math.floor(distance * delayPerBlock);
        if (delay > 0) system.runTimeout(play, delay);
        else play();
    }
}