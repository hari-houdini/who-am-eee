# Project Guidelines

> These rules apply to every file in this repository. All agents and contributors
> must follow them exactly. No exceptions without an explicit comment explaining why.

---

## Runtime & Tooling

Use **Bun** exclusively. Never use Node.js, npm, yarn, pnpm, npx, jest, vitest,
webpack, vite, or esbuild.

| Task | Command |
|------|---------|
| Run dev server | `bun --hot run index.ts` |
| Build | `bun run build.config.ts` |
| Test | `bun test` |
| Lint & format check | `bunx biome check src/` |
| Lint & format fix | `bunx biome check --write src/` |
| Type check | `bunx tsc --noEmit` |
| Install deps | `bun install` |
| Execute script | `bunx <package> <cmd>` |
| Run a file | `bun <file>` |

After every code change, run `bunx biome check src/` and resolve all errors before
considering the task done. Use `bunx biome check --write src/` to auto-fix formatting
and safe lint fixes. Also run `bunx tsc --noEmit` to confirm zero type errors.

Bun APIs to use instead of third-party equivalents:

- `Bun.serve()` — HTTP server (no express)
- `bun:sqlite` — SQLite (no better-sqlite3)
- `Bun.redis` — Redis (no ioredis)
- `Bun.sql` — Postgres (no pg)
- `Bun.file` — file I/O (no fs.readFile/writeFile)
- `WebSocket` built-in (no ws)
- `` Bun.$`cmd` `` — shell commands (no execa)
- Bun auto-loads `.env` — never use dotenv

---

## File Naming Convention

Format: `<domain>.<subtype?>.<type>.<extension>`

| Type suffix | Purpose | Example |
|-------------|---------|---------|
| `.element.ts` | Web component class + registration | `hyper.element.ts` |
| `.template.html` | Shadow DOM HTML template | `hyper.template.html` |
| `.module.css` | Shadow DOM scoped styles | `hyper.module.css` |
| `.types.ts` | TypeScript interfaces and type aliases | `hyper.types.ts` |
| `.const.ts` | Constants and configuration data | `hyper.const.ts` |
| `.animation.ts` | RAF animation logic | `hyper.animation.ts` |
| `.service.ts` | Server-side service or API client | `spotify.service.ts` |
| `.plugin.ts` | Bun build plugin | `html-placeholder-replace.plugin.ts` |
| `.worker.ts` | Web Worker | `worker.ts` |
| `.test.ts` | Tests (co-located with source file) | `hyper.animation.test.ts` |
| `.config.ts` | Build or tool configuration | `build.config.ts` |

Global (cross-domain) files use `global.<type>.<extension>`:
- `global.css`, `global.const.ts`, `global.d.ts`

**No other naming patterns are permitted.** No `index.ts` barrel files anywhere in `src/`.

---

## Architecture & Dependency Layers

```
Layer 0  src/shared/types/    TypeScript interfaces. Zero imports from src/.
Layer 1  src/shared/const/    Global constants. Imports: Layer 0 only.
Layer 2  src/shared/utils/    Pure utility functions. Imports: Layers 0–1.
Layer 3  src/components/      Web components. Imports: Layers 0–2 (shared only).
Layer 4  src/services/        Server-side services. Imports: Layers 0–2.
Layer 5  index.ts             Bun server (outermost). Imports: all layers.
```

Page HTML files (`index.html`, `blog/index.html`, etc.) reference component scripts
via `<script type="module">` and are entry points, not a source layer.

**Rules:**

- Dependencies flow inward only — outer layers import inner layers, never the reverse.
- Components never import from other components.
- Services never import from components or pages.
- No circular dependencies.
- No barrel files (`index.ts` re-exports) anywhere in `src/`.
- Shared logic between two components must be extracted to `src/shared/utils/`.

**Within a component folder, intra-domain import order:**

```
<name>.types.ts → <name>.const.ts → <name>.[logic].ts → <name>.element.ts
```

---

## TypeScript

### Compiler flags

All of the following must be enabled in `tsconfig.json`:

- `strict: true`
- `noUncheckedIndexedAccess: true` — `arr[i]` returns `T | undefined`
- `noImplicitOverride: true` — use `override` on any method that overrides a typed base-class method
- `exactOptionalPropertyTypes: true` — `{ x?: T }` ≠ `{ x: T | undefined }`
- `forceConsistentCasingInFileNames: true`
- `noFallthroughCasesInSwitch: true`

### Style rules

- Prefer `type` over `interface` for object shapes unless declaration merging is needed.
- Use `import type` for type-only imports.
- Never mix value and type exports in one statement (`export { Foo, type Bar }` — split them).
- Never use `any`. Never use `@ts-ignore` without a comment explaining why.
- Use `as const` for literal constant objects.
- Custom element lifecycle callbacks (`connectedCallback`, `disconnectedCallback`,
  `adoptedCallback`, `attributeChangedCallback`) are **not** declared on `HTMLElement`
  in the TypeScript DOM lib, so `override` must NOT be used on them — it causes TS4113.
  Define them as plain methods. Use `override` only when the base class declares the method.
- Prefer `unknown` over `any` when the type is genuinely unknown.
- Use `satisfies` to validate object literals against a type without widening.

---

## Web Components

### Structure

Every component lives in `src/components/<name>/` and contains exactly:

```
<name>.types.ts       Domain-specific types (optional if using shared types only)
<name>.const.ts       Domain constants (optional)
<name>.template.html  Shadow DOM HTML template
<name>.module.css     Shadow DOM scoped styles
<name>.element.ts     Web component class and customElements.define()
```

### Shadow DOM

- Always attach shadow DOM with `mode: 'open'`.
- Inject styles via `adoptedStyleSheets` using the `CSSStyleSheet` API.
- Safari 14 does not support `adoptedStyleSheets` — fall back to a `<style>` element:

```typescript
if (shadowRoot.adoptedStyleSheets !== undefined) {
  shadowRoot.adoptedStyleSheets = [sheet];
} else {
  const style = document.createElement('style');
  style.textContent = cssText;
  shadowRoot.appendChild(style);
}
```

- Import template and CSS as text: `import x from './x.html' with { type: 'text' }`.
- Clone template content into shadow root: `template.content.cloneNode(true)`.

### Lifecycle methods

All four lifecycle callbacks must be present. Do NOT use `override` — the TS DOM lib
does not declare them on `HTMLElement`, so `override` causes TS4113:

```typescript
connectedCallback(): void { ... }
disconnectedCallback(): void { ... }
adoptedCallback(): void { ... }
attributeChangedCallback(
  name: string,
  oldValue: string | null,
  newValue: string | null,
): void { ... }
```

### Slots

Use `<slot>` for any content a parent consumer is expected to supply or override.

**Use slots when:**

- The component is a layout shell (card, dialog, page section wrapper).
- The component renders content that varies per usage site.
- Different consumers need different content in the same structural region.

**Do NOT use slots when:**

- All content is derived from internal JS constants or computed data.
- The component is fully self-contained with no consumer-facing content regions.

Named slot convention: `<slot name="<component>-<region>">` (e.g. `<slot name="card-header">`).
Always provide fallback content inside every named slot.

### DOM construction

**`innerHTML` is banned.** Never assign to `element.innerHTML` or call `insertAdjacentHTML`.

All dynamic DOM must be built via DOM APIs:

```typescript
const el = document.createElement('div');
el.textContent = data.title;
el.setAttribute('data-id', data.id);
el.classList.add('card', 'card--m');
parent.appendChild(el);
```

For repeated element creation, write a typed factory function:

```typescript
function createCard(data: Card): HTMLDivElement { ... }
```

### Custom element naming

Format: `<domain>-<name>` (e.g. `hyper-space`, `blog-card`).
Always kebab-case, always two parts minimum.

---

## CSS

### Layer stack

All global CSS (`global.css`) must declare and use `@layer` in this order:

```css
@layer reset, base, layout, components, utilities, overrides;
```

- `reset` — box-sizing, margin/padding zero, etc.
- `base` — body, typography, `:root` custom properties
- `layout` — page-level structural classes
- `components` — global component styles (avoid; prefer Shadow DOM)
- `utilities` — single-purpose helpers (`.visually-hidden`, `.sr-only`)
- `overrides` — `prefers-reduced-motion`, print styles, last-resort specificity fixes

Shadow DOM CSS (`*.module.css`) does **not** use `@layer` — Shadow DOM is already scoped.

### BEM (Block Element Modifier)

Strict BEM is enforced everywhere, with no exceptions.

```
.block {}
.block__element {}
.block--modifier {}
.block__element--modifier {}
```

Rules:

- Block name matches the component's semantic purpose (`.card`, `.viewport`, `.nav`).
- Never nest deeper than one element level (`.card__header`, never `.card__header__title`).
- Modifiers describe state or variant (`.card--active`, `.card--large`), never appearance (`.card--red`).
- No plain element selectors (`div {}`, `h2 {}`) inside Shadow DOM CSS.
- No ID selectors in CSS.
- No utility classes inside Shadow DOM (`.flex`, `.mt-4`); all styling is BEM-scoped.

### CSS custom properties

All design tokens live in `:root` in `global.css`. Shadow DOM inherits them.
Never hard-code color, spacing, or font values outside of `:root` definitions.

### 60fps & rendering performance

- **Compositor-only properties** in all animation: `transform` and `opacity` only.
  Never animate `top`, `left`, `width`, `height`, `margin`, `padding`, or `color` in `requestAnimationFrame`.
- **Read-then-write** in every RAF callback: all DOM reads must complete before any writes
  in the same frame. Never interleave `getBoundingClientRect()` and `element.style.*` inside a loop.
- Apply `will-change: transform` only immediately before an animation begins; remove it when done.
- Use `backface-visibility: hidden` and `transform: translateZ(0)` to promote composited layers
  only when genuinely needed.
- Avoid `backdrop-filter` on more than 2–3 elements simultaneously.

### Browser-safe features (Chrome 90+, Firefox 90+, Safari 14+)

Allowed without guard:

- CSS custom properties, `clamp()`, `min()`, `max()`
- `aspect-ratio`, CSS Grid, Flexbox
- `ResizeObserver`, `IntersectionObserver`
- ES modules, Web Workers

Requires `@supports` guard or progressive enhancement:

| Feature | Available from | Approach |
|---------|---------------|----------|
| CSS `@layer` | Chrome 99, FF 97, Safari 15.4 | `@supports` guard |
| `adoptedStyleSheets` | Chrome 73, FF 101, Safari 16.4 | `<style>` fallback for Safari 14 |
| `:has()` | Chrome 105, FF 121, Safari 15.4 | `@supports selector(:has(*))` |
| View Transitions API | Chrome 111, FF 131, Safari 18 | JS progressive enhancement only |
| Declarative Shadow DOM | Not universal | Avoid — use imperative `attachShadow()` |
| Container queries | Chrome 105, FF 110, Safari 16 | `@supports` guard |

---

## Security

### DOM construction

`innerHTML` is banned (see Web Components section). This is the primary XSS defense.

Also banned:

- `document.write()`
- `eval()`, `new Function()`
- `setTimeout(string)` / `setInterval(string)`
- `insertAdjacentHTML()`

### Server security headers

`public/_headers` is the one copy of these headers. Cloudflare sends them, and
the dev server and browser tests read them from it. Change them there. Its
comments say where it differs from the example below, and why.

Every `Bun.serve()` response must include these headers.
Define them once and spread into every `Response`:

```typescript
/** Applied to every server response. Remove upgrade-insecure-requests in local dev. */
const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; " +
    "script-src 'self'; " +
    "style-src 'self' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data: blob:; " +
    "connect-src 'self'; " +
    "media-src 'none'; " +
    "object-src 'none'; " +
    "frame-src 'none'; " +
    "worker-src 'self'; " +
    "base-uri 'self'; " +
    "form-action 'self'; " +
    "frame-ancestors 'none'; " +
    "upgrade-insecure-requests",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), ' +
    'accelerometer=(), gyroscope=(), magnetometer=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-site',
};
```

### Input validation

All data entering the server from external sources (URL params, request body, query strings)
must be validated and sanitized before use. Never pass external strings directly to SQL,
file paths, or DOM construction.

### External packages (approved list)

Adding any new package requires all of the following:

1. No Bun built-in equivalent exists.
2. Package is actively maintained (commit within 6 months).
3. Gzipped size < 50 KB.
4. Zero transitive dependencies, or each is explicitly audited.
5. Decision documented in this approved list.

**Currently approved:**

- `lenis@^1.3.23` — smooth scroll with lerp control (no native CSS equivalent)
- `three@^0.187.0` — WebGL renderer, planar reflector and bloom post-processing for the spaces inside the home page's cube (no Bun built-in does 3D). Dev dependency, loaded lazily after the cube is on screen.
- `selenium-webdriver@4.49.0` (with `@types/selenium-webdriver`), `playwright-core@1.65.2` and `lighthouse@13.7.0` — browser tests and audits, asked for by the owner. Dev dependencies only, never shipped, so the size and transitive-dependency limits above are waived for them.

Self-host all CDN-linked CSS/fonts where feasible to avoid loosening the CSP.

---

## Performance Budget

| Metric | Limit |
|--------|-------|
| JS bundle per page (gzipped) | ≤ 150 KB |
| CSS per page (gzipped) | ≤ 30 KB |
| Initial DOM node count | ≤ 1 500 |
| RAF callback duration | ≤ 8 ms |
| Web font families | ≤ 2 |
| Image file size | ≤ 500 KB each; WebP/AVIF format; lazy-loaded |
| Largest Contentful Paint | ≤ 2.5 s |
| Cumulative Layout Shift | ≤ 0.1 |

Animation rules:

- Only `transform` and `opacity` in RAF loops.
- No layout reads (`offsetWidth`, `scrollTop`, `getBoundingClientRect`) inside the RAF write phase.
- `will-change` is transient — set before animation starts, removed when it ends.
- Background particles: max 200 per scene.

---

## Accessibility (WCAG 2.2 AA)

- Every interactive element is keyboard-reachable with a visible focus indicator.
- All images have meaningful `alt` text. Decorative images use `alt=""`.
- Color is never the sole means of conveying information.
- Contrast ratios: 4.5:1 for body text, 3:1 for large text and UI components.
- Custom interactive web components must implement appropriate ARIA roles and states.
- Dynamically rendered content uses `aria-live` regions where appropriate.
- Navigation landmarks (`<main>`, `<nav>`, `<header>`, `<footer>`) on every page.
- Skip-navigation link is the first focusable element on every page.
- Never use `tabindex` > 0.
- Wrap all non-trivial animations in `@media (prefers-reduced-motion: reduce)` with a no-motion fallback.

---

## Documentation (JSDoc)

Every symbol — function, class, method, property, type alias, interface, constant —
must have a JSDoc comment. No exceptions.

```typescript
/**
 * Computes the camera Z position from the current scroll offset.
 *
 * @param scroll - Raw scroll value in pixels.
 * @param camSpeed - Multiplier from {@link SpaceConfig.camSpeed}.
 * @returns Camera Z position in 3D space units.
 */
function computeCameraZ(scroll: number, camSpeed: number): number {
  return scroll * camSpeed;
}
```

Rules:

- Use `@param`, `@returns`, `@throws` where applicable.
- Use `{@link TargetName}` for cross-references.
- Web component classes use `@customElement` with the element name.
- Types and interfaces use `@remarks` for non-obvious constraints.
- `@internal` for symbols intentionally private but not yet using `#` private fields.
- Document the WHY and non-obvious constraints — never restate what the name already says.

---

## Testing

Use `bun test` exclusively. Test files are co-located: `<name>.test.ts` next to the source file.

### Unit tests

Test every exported function in `*.animation.ts`, `*.const.ts`, `*.utils.ts` files.

```typescript
import { describe, expect, test } from 'bun:test';
import { computeCameraZ } from './hyper.animation';

describe('computeCameraZ', () => {
  test('returns 0 at scroll 0', () => {
    expect(computeCameraZ(0, 2.5)).toBe(0);
  });
});
```

### Component tests

Test web component lifecycle and attribute behavior:

- `connectedCallback` produces the expected shadow DOM structure.
- `attributeChangedCallback` reacts correctly to observed attribute changes.
- `disconnectedCallback` cleans up event listeners and RAF loops.

Component tests must not rely on visual rendering — test structure and state, not pixels.

### Coverage requirements

- All exported functions: 100% branch coverage.
- Web component lifecycle methods: one test per callback.
- No snapshot tests.

---

## Browser automation

Use Selenium 4.49.0 for behaviour tests (`e2e/smoke.test.ts`, `e2e/agent.test.ts`).
Playwright (`playwright-core`, driving the installed Chrome) is used only for
`e2e/frames.test.ts`, which must run code in the page before the page's own.

### Docs
- Index: https://www.selenium.dev/llms.txt
- Reference: https://www.selenium.dev/documentation/
- Examples: https://github.com/SeleniumHQ/seleniumhq.github.io/tree/trunk/examples
- Fetch the relevant page before using an API you are not certain about.
- Do not use the legacy or CDP pages as a basis for new code.
- Do not use APIs from Selenium 3 or earlier. If an API is not in the
  current documentation or API reference, it does not exist.

### Drivers and browsers
- Selenium Manager downloads and caches the drivers. Do not add a
  driver-manager dependency, do not download drivers, and do not set
  a path to a driver binary.
- Browser configuration goes in that browser's Options class. Do not
  use DesiredCapabilities and do not pass raw capability maps.
- Headless is a browser argument: `--headless=new`.

### Waiting
- Never sleep in a test.
- Use an explicit wait, and wait for the condition the next line
  actually depends on.
- Do not set an implicit wait and also use explicit waits in the
  same session.
- When a test is flaky, find the condition that was not yet true.
  Do not increase a timeout.

### Locators
- Prefer `id` and `name`, then a CSS selector on a stable attribute
  such as `data-test`.
- Do not write absolute XPath and do not use generated class names.
- Declare locators separately from the code that finds the element
  (`e2e/site.const.ts`).

### Sessions
- One fresh session per test. Always quit the driver in teardown -
  `quit`, not `close`.
- Do not share a driver between tests or hold one in a global.

### Events and network
- Use WebDriver BiDi for console logs, JavaScript errors, and network
  interception. Do not use the Chrome DevTools Protocol.
- BiDi's log events do not report content-security-policy refusals; the frame
  tests check for those.

### Running tests
- The tests read `dist/`, served by `e2e/site.utils.ts` the way Cloudflare
  serves it (`bun run serve:prod` starts the same server). They are skipped unless `E2E` is set, so `bun test` stays quick.
  They need a local Chrome and a real graphics chip, and do not run in CI.
- All tests (builds first): `bun run test:e2e`
- Frame rates across browsers (builds first): `bun run test:browsers`. It runs
  Chrome, and also Firefox (when yours is closed), Safari (once "Allow Remote
  Automation" is on) and Mobile Safari (when a simulator is booted).
  `ONLY=ios,chrome` picks some. The targets are `browserslist` in `package.json`.
- A real phone: `bun run measure`, then open the printed addresses on it.
- A single file: `E2E=1 bun test ./e2e/smoke.test.ts`
- A single test: `E2E=1 bun test ./e2e/smoke.test.ts -t "opens Journey"`
- If you are unsure whether a locator or a flow works, write a
  throwaway script and run it against the application instead of
  guessing.

---

## MPA Navigation

All cross-page links use standard `<a href="...">` elements as the accessible and SEO baseline.

Enhance with the **View Transitions API** as progressive enhancement:

```typescript
document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) => {
  link.addEventListener('click', async (e: MouseEvent) => {
    const target = e.currentTarget as HTMLAnchorElement;
    if (target.origin !== location.origin) return;
    if (!document.startViewTransition) return; // fallback: standard navigation
    e.preventDefault();
    document.startViewTransition(async () => {
      const response = await fetch(target.href);
      const html = await response.text();
      const parser = new DOMParser();
      const newDoc = parser.parseFromString(html, 'text/html');
      document.head.replaceChildren(...Array.from(newDoc.head.childNodes));
      document.body.replaceChildren(...Array.from(newDoc.body.childNodes));
      history.pushState({}, '', target.href);
    });
  });
});
```

- Browsers without `startViewTransition` (FF < 131, Safari < 18) fall back to normal navigation.
- Transitioning elements use the `view-transition-name` CSS property.
- Wrap transition CSS in `@media (prefers-reduced-motion: no-preference)`.

---

## Bun Server Pattern

```typescript
// index.ts — canonical structure
import indexPage from './index.html';

const server = Bun.serve({
  port: Bun.env.PORT ? Number(Bun.env.PORT) : 3000,
  routes: {
    '/': indexPage,
    '/api/example': {
      GET: () =>
        new Response(JSON.stringify({ ok: true }), {
          headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS },
        }),
    },
  },
  development: Bun.env.NODE_ENV !== 'production'
    ? { hmr: true, console: true }
    : undefined,
});
```

- Import HTML pages as modules (`import page from './page.html'`).
- Every `Response` must include `SECURITY_HEADERS`.
- Use `Bun.env` (not `process.env`) for environment variable access.
- Never log secrets or tokens.

---

## Quick Reference: What NOT to Do

| Banned | Use instead |
|--------|-------------|
| `innerHTML =` | `createElement` + `textContent` / `setAttribute` |
| `insertAdjacentHTML()` | DOM APIs |
| `document.write()` | — (forbidden) |
| `eval()` / `new Function()` | — (forbidden) |
| Barrel files (`index.ts`) | Direct file imports |
| `any` type | `unknown` + type narrowing |
| Cross-component imports | Extract to `src/shared/utils/` |
| CDN CSS `<link>` in HTML | Self-host via Bun |
| `npm` / `yarn` / `pnpm` | `bun` |
| Express / Fastify | `Bun.serve()` |
| Inline `<style>` in HTML | `adoptedStyleSheets` or `*.module.css` |
| TypeScript decorators | Plain class methods |
| Default exports from utility files | Named exports |
| Nested BEM (`.a__b__c`) | Max one level deep (`.a__b`) |
| Animating layout properties | `transform` + `opacity` only |
| `tabindex` > 0 | Correct DOM order |

---

## Agent skills

Skills that support this repository's engineering workflow read from the following files for configuration:

### Issue tracker

Issues are tracked in [GitHub Issues](https://github.com/hari-houdini/who-am-eee/issues). See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage labels route issues through the workflow. See `docs/agents/triage-labels.md`.

### Domain docs

Architecture decisions and domain context live in a single-context layout (`CONTEXT.md` + `docs/adr/`). See `docs/agents/domain.md`.
