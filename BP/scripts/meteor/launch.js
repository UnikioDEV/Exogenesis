import { MolangVariableMap } from "@minecraft/server";
import {
	FLIGHT,
	HEADINGS,
	METEOR_ID,
	PARTICLES,
	PROP_PITCH,
	SIZES,
	SOUNDS,
} from "./config.js";
import { getDirection } from "./direction.js";
import { playFarSound } from "./effects.js";
import { startFlight } from "./flight.js";

const toRad = (degrees) => (degrees * Math.PI) / 180;
const toDeg = (radians) => (radians * 180) / Math.PI;

/**
 * Sorteia o ponto de impacto num anel ao redor do jogador (sem depender da visão)
 * e calcula de onde o meteoro parte, contra a direção do dia.
 */
function planFlight(player, heading, { min, max }) {
	const dimension = player.dimension;
	const tilt = FLIGHT.tiltDegrees + (Math.random() * 2 - 1) * FLIGHT.tiltJitter;
	const tiltRad = toRad(tilt);
	const back = FLIGHT.spawnHeight * Math.tan(tiltRad);

	for (let attempt = 0; attempt < FLIGHT.placementAttempts; attempt++) {
		const angle = Math.random() * Math.PI * 2;
		const radius = min + Math.random() * (max - min);
		const targetXZ = {
			x: player.location.x + Math.cos(angle) * radius,
			z: player.location.z + Math.sin(angle) * radius,
		};
		const originX = targetXZ.x - heading.x * back;
		const originZ = targetXZ.z - heading.z * back;

		let ground;
		try {
			ground = dimension.getTopmostBlock(targetXZ);
		} catch {
			continue; // chunk do impacto não carregado
		}
		if (!ground) continue;

		const target = { x: targetXZ.x, y: ground.location.y + 1, z: targetXZ.z };
		const spawnY = target.y + FLIGHT.spawnHeight;
		if (spawnY > dimension.heightRange.max - FLIGHT.heightMargin) continue;

		const spawn = { x: originX, y: spawnY, z: originZ };
		if (!dimension.getBlock(spawn)) continue; // chunk da origem não carregado

		return { spawn, target, tiltRad };
	}

	return undefined;
}

/**
 * Cria um meteoro em `spawn` e o entrega ao sistema de voo.
 * Retorna false se a entidade não pôde ser criada.
 */
export function spawnMeteor(dimension, spawn, direction, size = "medium") {
	const config = SIZES[size];
	if (!config) {
		console.warn(`[meteoro] tamanho inválido: ${size}`);
		return false;
	}

	let meteor;
	try {
		meteor = dimension.spawnEntity(METEOR_ID, spawn, {
			spawnEvent: `unikio_exog:size_${size}`,
		});
	} catch (error) {
		console.warn(`[meteoro] falha ao criar a entidade: ${error}`);
		return false;
	}

	// Yaw pela rotação da entidade; inclinação (pitch) pela propriedade lida na animação
	meteor.setRotation({ x: 0, y: toDeg(Math.atan2(-direction.x, direction.z)) });
	meteor.setProperty(PROP_PITCH, Math.round(toDeg(Math.asin(-direction.y))));

	startFlight(meteor, direction, config.speed);

	// Onda de choque no céu, num plano perpendicular à trajetória
	const variables = new MolangVariableMap();
	variables.setFloat("variable.nx", direction.x);
	variables.setFloat("variable.ny", direction.y);
	variables.setFloat("variable.nz", direction.z);
	variables.setFloat("variable.size_scale", config.shockwaveScale);
	dimension.spawnParticle(PARTICLES.shockwave, spawn, variables);

	// Estrondo ao atravessar a atmosfera
	for (const sound of SOUNDS.boom) {
		playFarSound(dimension, sound.id, spawn, {
			range: FLIGHT.boomRange,
			volume: sound.volume,
			pitch: sound.pitch,
			delayPerBlock: FLIGHT.soundDelayPerBlock,
		});
	}

	return true;
}

/** Lança um meteoro que nasce ao redor do jogador. */
export function launchMeteorNear(player, size = "medium") {
	const heading = HEADINGS[getDirection()];
	const config = SIZES[size];
	if (!config) return false;
	const plan = planFlight(player, heading, config.impactDistance);

	if (!plan) {
		console.warn(
			`[meteoro] nenhum ponto válido em ${FLIGHT.placementAttempts} tentativas; reduza impactDistance no config.js`
		);
		return false;
	}

	const direction = {
		x: Math.sin(plan.tiltRad) * heading.x,
		y: -Math.cos(plan.tiltRad),
		z: Math.sin(plan.tiltRad) * heading.z,
	};

	return spawnMeteor(player.dimension, plan.spawn, direction, size);
}