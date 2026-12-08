/** One thing the loading screen waits for; sent as each is made ready. */
type BootStep =
	| "fonts"
	| "cube"
	| "code"
	| "face0"
	| "face1"
	| "face2"
	| "face3";

export type { BootStep };
