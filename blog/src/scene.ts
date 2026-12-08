// Draws the landscape as SVG. Everything exists twice, once in grey and once in colour,
// so one can be uncovered from behind the other.

export type Mode = 'grey' | 'colour';
export type Layer = 'back' | 'front'; // the title stands between these two

const W = 1600;
const H = 900;

//                 grey       colour
const palette = {
	sky: ['#f0f0f0', '#8fdcf2'],
	sun: ['#ffffff', '#ffd52e'],
	cloud: ['#fbfbfb', '#ffffff'],
	mountain: ['#d9d9d9', '#6f7df0'],
	mountainShade: ['#c9c9c9', '#4f58cf'],
	far: ['#e6e6e6', '#ff8db4'],
	field: ['#d2d2d2', '#ffc629'],
	fieldRow: ['#c4c4c4', '#f79a1c'],
	meadow: ['#ebebeb', '#35bd78'],
	ground: ['#ffffff', '#9bdc4c'],
	road: ['#dedede', '#ffe3b8'],
	trunk: ['#8a8a8a', '#553073'],
	wall: ['#ffffff', '#fff4d9'],
	wallShade: ['#dcdcdc', '#f5cf9d'],
	roof: ['#858585', '#ea3b2e'],
	roofAlt: ['#9a9a9a', '#2757d8'],
	glass: ['#a8a8a8', '#2a6fdb'],
} as const;

const treeColours = [
	['#a3a3a3', '#ff6a2b'],
	['#8f8f8f', '#007a55'],
	['#b1b1b1', '#e83e6b'],
	['#999999', '#1d4fa8'],
	['#adadad', '#0fa37f'],
];
const flowerColours = [
	['#dcdcdc', '#ff4f79'],
	['#d0d0d0', '#ffffff'],
	['#e2e2e2', '#ff8a00'],
	['#d6d6d6', '#7a3ff2'],
];

export function drawScene(layer: Layer, mode: Mode) {
	const pick = (pair: readonly string[]) => pair[mode === 'grey' ? 0 : 1];
	const fill = (name: keyof typeof palette) => `fill="${pick(palette[name])}"`;
	const n = (value: number) => value.toFixed(1);

	// Seeded, so the grey and the coloured world line up exactly.
	let seed = 4711;
	const random = (min = 0, max = 1) => {
		seed = (seed * 16807) % 2147483647;
		return min + (seed / 2147483647) * (max - min);
	};

	type Ridge = (x: number) => number;
	const ridge =
		(base: number, ...waves: [height: number, length: number, shift: number][]): Ridge =>
		(x) =>
			waves.reduce((y, [height, length, shift]) => y + height * Math.sin((x / length) * 2 * Math.PI + shift), base);

	const hillPath = (top: Ridge) => {
		let d = `M0 ${H}`;
		for (let x = 0; x <= W; x += 20) d += `L${x} ${n(top(x))}`;
		return `${d}L${W} ${H}Z`;
	};

	// A round shape with a slightly unsteady hand
	const blob = (x: number, y: number, r: number, attributes: string) => {
		const corners = 9;
		const points = Array.from({ length: corners }, (_, i) => {
			const angle = (i / corners) * Math.PI * 2;
			const reach = r * random(0.88, 1.1);
			return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
		});
		const middle = (i: number) => {
			const [a, b] = [points[i % corners], points[(i + 1) % corners]];
			return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
		};
		let d = `M${middle(corners - 1)}`;
		points.forEach(([px, py], i) => (d += `Q${n(px)} ${n(py)} ${middle(i)}`));
		return `<path d="${d}Z" ${attributes}/>`;
	};

	const tree = (x: number, y: number, size: number) => {
		const colour = `fill="${pick(treeColours[Math.floor(random(0, treeColours.length))])}"`;
		const light = 'fill="#fff" opacity=".22"';
		const trunk = `<path d="M${n(x - size * 0.05)} ${n(y)}L${n(x - size * 0.03)} ${n(y - size * 0.7)}h${n(size * 0.06)}L${n(x + size * 0.05)} ${n(y)}Z" ${fill('trunk')}/>`;
		if (random() < 0.4) {
			const w = size * 0.42;
			const top = y - size * 1.55;
			const low = y - size * 0.15;
			const cypress = (side: number) =>
				`M${n(x)} ${n(top)}C${n(x + w * 0.5 * side)} ${n(y - size)} ${n(x + w * side)} ${n(low)} ${n(x)} ${n(low)}`;
			return `${trunk}<path d="${cypress(1)}${cypress(-1)}" ${colour}/><path d="${cypress(-1)}Z" ${light}/>`;
		}
		const r = size * 0.42;
		return trunk + blob(x, y - size * 0.95, r, colour) + blob(x - r * 0.25, y - size * 0.95 - r * 0.25, r * 0.5, light);
	};

	// Back to front, so nearer trees overlap the ones behind
	const trees = (count: number, top: Ridge, depth: number, min: number, max: number, skip = (_x: number) => false) =>
		Array.from({ length: count }, () => {
			const x = random(0, W);
			return { x, y: top(x) + random(4, depth), size: random(min, max) };
		})
			.filter(({ x }) => !skip(x))
			.sort((a, b) => a.y - b.y)
			.map(({ x, y, size }) => tree(x, y, size))
			.join('');

	const house = (x: number, y: number, s: number, roof: 'roof' | 'roofAlt') => {
		const eaves = y - s * 0.7;
		const peak = y - s * 1.2;
		const window = (wx: number) =>
			`<path d="M${n(wx)} ${n(y - s * 0.5)}h${n(s * 0.24)}v${n(s * 0.24)}h${n(-s * 0.24)}Z" ${fill('glass')}/>`;
		return `<path d="M${n(x + s)} ${n(eaves)}h${n(s * 1.1)}v${n(s * 0.7)}h${n(-s * 1.1)}Z" ${fill('wallShade')}/>
			<path d="M${n(x + s * 1.5)} ${n(peak - s * 0.2)}h${n(s * 0.2)}v${n(s * 0.5)}h${n(-s * 0.2)}Z" ${fill('wallShade')}/>
			<path d="M${n(x)} ${n(y)}V${n(eaves)}L${n(x + s / 2)} ${n(peak)}L${n(x + s)} ${n(eaves)}V${n(y)}Z" ${fill('wall')}/>
			<path d="M${n(x + s / 2)} ${n(peak)}h${n(s * 1.1)}L${n(x + s * 2.2)} ${n(eaves + s * 0.06)}h${n(-s * 1.14)}Z" ${fill(roof)}/>
			<path d="M${n(x - s * 0.06)} ${n(eaves + s * 0.06)}L${n(x + s / 2)} ${n(peak)}" stroke="${pick(palette[roof])}" stroke-width="${n(s * 0.08)}" stroke-linecap="round"/>
			<path d="M${n(x + s * 0.38)} ${n(y)}v${n(-s * 0.42)}h${n(s * 0.24)}V${n(y)}Z" ${fill(roof)}/>
			${window(x + s * 1.2)}${window(x + s * 1.65)}`;
	};

	const cloud = (x: number, y: number, s: number) =>
		`<path d="M${n(x - s)} ${n(y)}a${n(s * 0.4)} ${n(s * 0.4)} 0 0 1 ${n(s * 0.4)} ${n(-s * 0.4)}a${n(s * 0.55)} ${n(s * 0.55)} 0 0 1 ${n(s)} ${n(-s * 0.1)}a${n(s * 0.35)} ${n(s * 0.35)} 0 0 1 ${n(s * 0.6)} ${n(s * 0.5)}Z" ${fill('cloud')}/>`;

	let art: string;
	if (layer === 'back') {
		art = `<path d="M0 0H${W}V${H}H0Z" ${fill('sky')}/>
			<circle cx="1120" cy="190" r="105" ${fill('sun')}/>
			${cloud(230, 170, 110)}${cloud(660, 110, 70)}${cloud(1400, 230, 95)}${cloud(930, 270, 60)}`;
	} else {
		const peaks = [
			[-60, 520], [110, 448], [250, 506], [400, 462], [520, 508], [670, 452], [800, 510],
			[950, 468], [1060, 506], [1170, 470], [1400, 552], [1530, 450], [1660, 510],
		];
		const mountains = `<path d="M${peaks.map((p) => p.join(' ')).join('L')}V${H}H-60Z" ${fill('mountain')}/>`;
		const shades = peaks
			.map(([x, y], i) =>
				i % 2 ? `<path d="M${x} ${y}L${peaks[i + 1].join(' ')}L${x + 70} 640L${x - 25} 560L${x + 12} 510Z" ${fill('mountainShade')}/>` : ''
			)
			.join('');

		const far = ridge(566, [22, 900, 0.6], [10, 370, 2]);
		const field = ridge(640, [26, 1100, 3.4], [10, 480, 1]);
		const meadow = ridge(722, [24, 1300, 0.4], [9, 420, 4]);
		const ground = ridge(822, [18, 1500, 2.6], [6, 500, 1]);

		const rows = Array.from({ length: 41 }, (_, i) => {
			const spread = i - 20;
			return `<path d="M${780 + spread * 46} 600L${780 + spread * 120} 800" />`;
		}).join('');

		const homeX = 836;
		const homeY = meadow(homeX) + 34;
		const door = homeX + 35;
		const road = `<path d="M${door - 8} ${n(homeY)}C${door - 70} ${n(homeY + 50)} ${door + 110} ${n(homeY + 60)} ${door - 120} ${H}H${door + 90}C${door + 220} ${n(homeY + 60)} ${door + 10} ${n(homeY + 50)} ${door + 8} ${n(homeY)}Z" ${fill('road')}/>`;

		const flowers = Array.from({ length: 150 }, () => {
			const x = random(0, W);
			const y = ground(x) + random(8, 80);
			const colour = pick(flowerColours[Math.floor(random(0, flowerColours.length))]);
			return Math.abs(x - door) < 190 ? '' : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(random(2.5, 5.5))}" fill="${colour}"/>`;
		}).join('');

		art = `<clipPath id="field"><path d="${hillPath(field)}"/></clipPath>
			${mountains}${shades}
			<path d="${hillPath(far)}" ${fill('far')}/>${trees(60, far, 40, 12, 22)}
			<path d="${hillPath(field)}" ${fill('field')}/>
			<g clip-path="url(#field)" stroke="${pick(palette.fieldRow)}" stroke-width="9">${rows}</g>
			${house(330, field(330) + 26, 34, 'roofAlt')}${house(1270, field(1270) + 24, 30, 'roof')}
			${trees(22, field, 30, 30, 48, (x) => Math.abs(x - 365) < 60 || Math.abs(x - 1300) < 60)}
			<path d="${hillPath(meadow)}" ${fill('meadow')}/>
			${trees(26, meadow, 36, 55, 84, (x) => x < 140 || (x > homeX - 60 && x < homeX + 210))}
			<path d="${hillPath(ground)}" ${fill('ground')}/>
			${road}${house(homeX, homeY, 70, 'roof')}${flowers}
			${tree(640, 850, 120)}${tree(150, 868, 190)}${tree(250, 850, 130)}${tree(1400, 872, 205)}${tree(1500, 852, 150)}`;
	}

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">${art}</svg>`;
}
