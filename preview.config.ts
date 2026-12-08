/**
 * Serves the built `dist/` the way Cloudflare does: `bun run serve:prod`. It is
 * the server the browser tests use.
 */

import { serveSite } from "./e2e/site.utils";

const site = await serveSite(Bun.env.PORT ? Number(Bun.env.PORT) : 3000);

console.log(`Listening on ${site.url}`);
