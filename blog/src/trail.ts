/** One spot of the colour trail, as sent out every frame by the `colour-trail` event. In page coordinates. */
export interface TrailBlob {
	x: number;
	y: number;
	size: number;
	alpha: number;
}
