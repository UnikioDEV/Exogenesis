const between = ([min, max]) => min + Math.random() * (max - min);
const integer = ([min, max]) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const key = (x, y, z) => `${x},${y},${z}`;
const NEIGHBORS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * Sorteia o formato de um meteorito. Cada pedra nasce dentro do que já existe,
 * por isso o resultado é irregular, mas sem pedaços soltos.
 */
export function buildShape({ rocks, radius, ore }) {
	const blocks = new Map();
	const add = (x, y, z) => blocks.set(key(x, y, z), { x, y, z, isOre: false });
	add(0, 0, 0);

	const total = integer(rocks);
	for (let i = 0; i < total; i++) {
		const center = i === 0 ? { x: 0, y: 0, z: 0 } : pick([...blocks.values()]);
		const r = between(radius);

		if (r < 1) {
			// pedras minúsculas: só encosta um bloco no que já existe
			if (i > 0) {
				const [dx, dy, dz] = pick(NEIGHBORS);
				add(center.x + dx, center.y + dy, center.z + dz);
			}
			continue;
		}

		// achatamentos diferentes em cada eixo, para não parecer uma esfera
		const stretch = [between([0.75, 1.2]), between([0.6, 1]), between([0.75, 1.2])];
		const reach = Math.ceil(r * 1.2);
		for (let x = -reach; x <= reach; x++) {
			for (let y = -reach; y <= reach; y++) {
				for (let z = -reach; z <= reach; z++) {
					const distance = Math.hypot(x / stretch[0], y / stretch[1], z / stretch[2]);
					if (distance <= r) add(center.x + x, center.y + y, center.z + z);
				}
			}
		}
	}

	// Minério em pequenos grupos espalhados pela rocha
	const list = [...blocks.values()];
	let remaining = ore > 0 ? Math.max(1, Math.round(list.length * ore)) : 0;
	while (remaining > 0) {
		let block = pick(list.filter((b) => !b.isOre));
		for (let i = 0; i < 4 && block && !block.isOre && remaining > 0; i++) {
			block.isOre = true;
			remaining--;
			const [dx, dy, dz] = pick(NEIGHBORS);
			block = blocks.get(key(block.x + dx, block.y + dy, block.z + dz));
		}
	}

	return list;
}