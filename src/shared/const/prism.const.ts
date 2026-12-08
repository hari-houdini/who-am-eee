import type { PrismLook } from "../types/space.types";

/** Depth of the glass sculpture's centre. */
const PRISM_Z = -17;

/** How the sculpture is cut, tinted and lit; every variation shows the same one. */
const PRISM_LOOK: PrismLook = {
	form: {
		sides: 4,
		length: 10,
		width: 3.6,
		twist: 3.6,
		taper: 0,
		aspect: 0.2,
	},
	scale: 1,
	ior: 1.54,
	dispersion: 10,
	tint: "#c9b8ff",
	absorb: 3.5,
	tumble: 0.9,
	rim: "#9a7bff",
};

export { PRISM_LOOK, PRISM_Z };
