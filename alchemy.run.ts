import * as Alchemy from 'alchemy';
import * as Cloudflare from 'alchemy/Cloudflare';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';

/**
 * Alchemy infrastructure stack for the HariHoudini portfolio.
 *
 * Deploys a Cloudflare Workers + Workers Assets site:
 * - `StaticSite` runs the production build, content-hashes `dist/`, and
 *   uploads static assets to Cloudflare's globally-distributed CDN.
 * - No Worker code of our own runs: there are no APIs to serve.
 * - Run with `bun alchemy.run.ts` (requires CLOUDFLARE_API_TOKEN +
 *   CLOUDFLARE_ACCOUNT_ID env vars).
 */
export default Alchemy.Stack(
  'HariHoudiniPortfolio',
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    // Alchemy reads `_headers` from the build but never sends it (beta.58), so
    // without this Cloudflare serves the site with none of these headers.
    const headers = yield* fs
      .readFileString('public/_headers')
      .pipe(Effect.orDie);

    const site = yield* Cloudflare.StaticSite('Portfolio', {
      dev: {
        command: 'bun run dev',
      },
      command: 'bun run build:prod',
      outdir: 'dist',
      // Assets only: `headers` adds the security and cache headers, and any
      // other path gets `public/404.html` with a 404.
      assets: { headers, notFoundHandling: '404-page' },
      domain: ['harihoudini.dev', 'www.harihoudini.dev'],
    });

    return { url: site.url };
  }),
);
