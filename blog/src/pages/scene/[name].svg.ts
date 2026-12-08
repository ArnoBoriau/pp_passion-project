import type { APIRoute } from 'astro';
import { drawScene, type Layer, type Mode } from '../../scene';

export function getStaticPaths() {
	return (['back', 'front'] as Layer[]).flatMap((layer) =>
		(['grey', 'colour'] as Mode[]).map((mode) => ({ params: { name: `${layer}-${mode}` }, props: { layer, mode } }))
	);
}

export const GET: APIRoute = ({ props }) =>
	new Response(drawScene(props.layer, props.mode), { headers: { 'Content-Type': 'image/svg+xml' } });
