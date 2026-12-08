/**
 * Rewrites the committed plain-text copies of the site's facts from its data.
 * Run with `bun run facts` after editing them.
 */

import { renderLlms, renderPage } from "./src/shared/utils/facts.utils";

/** The page whose marked blocks are rewritten. */
const page = Bun.file(`${import.meta.dir}/index.html`);

await Bun.write(page, renderPage(await page.text()));
await Bun.write(`${import.meta.dir}/public/llms.txt`, renderLlms());
