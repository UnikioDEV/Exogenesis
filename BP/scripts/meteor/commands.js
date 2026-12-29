import {
	CommandPermissionLevel,
	CustomCommandParamType,
	CustomCommandStatus,
	Player,
	system,
} from "@minecraft/server";
import { DIRECTIONS, SIZES } from "./config.js";
import {
	clearOverride,
	getAutoDirection,
	getDirection,
	hasOverride,
	setOverride,
} from "./direction.js";
import { launchMeteorNear } from "./launch.js";

const DIRECTION_NAMES = { north: "norte", west: "oeste", south: "sul", east: "leste" };

function meteorCommand(origin, size = "medium") {
	const player = origin.sourceEntity;
	if (!(player instanceof Player)) {
		return {
			status: CustomCommandStatus.Failure,
			message: "Este comando só pode ser executado por um jogador.",
		};
	}

	// O resultado é enviado depois que o lançamento acontece
	system.run(() => {
		if (launchMeteorNear(player, size)) {
			player.sendMessage(`Meteoro (${size}) lançado.`);
		} else {
			player.sendMessage("§cNão foi possível lançar o meteoro aqui. Veja o Content Log.");
		}
	});

	return { status: CustomCommandStatus.Success };
}

function directionCommand(origin, direction) {
	if (direction === undefined) {
		const current = DIRECTION_NAMES[getDirection()];
		const auto = DIRECTION_NAMES[getAutoDirection()];
		const mode = hasOverride() ? `ajustada manualmente (automática do dia: ${auto})` : "automática";
		return {
			status: CustomCommandStatus.Success,
			message: `Os meteoros hoje caem para o ${current} (${mode}).`,
		};
	}

	if (direction === "auto") {
		system.run(() => clearOverride());
		return {
			status: CustomCommandStatus.Success,
			message: `Direção automática restaurada: ${DIRECTION_NAMES[getAutoDirection()]}.`,
		};
	}

	system.run(() => setOverride(direction));
	return {
		status: CustomCommandStatus.Success,
		message: `Direção ajustada para o ${DIRECTION_NAMES[direction]} (vale até o fim do dia).`,
	};
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
	customCommandRegistry.registerEnum("unikio_exog:meteor_size", Object.keys(SIZES));
	customCommandRegistry.registerEnum("unikio_exog:meteor_direction", [...DIRECTIONS, "auto"]);

	customCommandRegistry.registerCommand(
		{
			name: "unikio_exog:meteor",
			description: "Lança um meteoro do céu, num ponto ao redor de quem executa o comando.",
			permissionLevel: CommandPermissionLevel.GameDirectors,
			cheatsRequired: true,
			optionalParameters: [
				{ type: CustomCommandParamType.Enum, name: "unikio_exog:meteor_size" },
			],
		},
		meteorCommand
	);

	customCommandRegistry.registerCommand(
		{
			name: "unikio_exog:meteordirection",
			description: "Consulta ou altera a direção em que os meteoros caem hoje.",
			permissionLevel: CommandPermissionLevel.GameDirectors,
			cheatsRequired: true,
			optionalParameters: [
				{ type: CustomCommandParamType.Enum, name: "unikio_exog:meteor_direction" },
			],
		},
		directionCommand
	);
});