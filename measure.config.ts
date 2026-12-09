/**
 * Serves the built site to the local network with the frame probe in it, so a
 * real phone can be measured by opening an address. `bun run measure`.
 */

import { networkInterfaces } from "node:os";
import { serveSite } from "./e2e/site.utils";

/** Where it listens. */
const PORT = 4600;

await serveSite(PORT, {
	lan: true,
	report: ({ agent, ...seen }) => {
		console.log(`\n${agent}`);
		console.log(seen);
	},
});

/** This machine's addresses on the network. */
const hosts = Object.values(networkInterfaces())
	.flatMap((list) => list ?? [])
	.filter((net) => net.family === "IPv4" && !net.internal)
	.map((net) => net.address);

console.log("On a phone on the same Wi-Fi, open one at a time and wait 15 s:");
for (const host of hosts) {
	console.log(`  cards  http://${host}:${PORT}/?measure=cards#blades`);
	console.log(`  cube   http://${host}:${PORT}/?measure=cube`);
}
