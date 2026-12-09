/**
 * Runs inside the page, in any browser: it drives the thing being measured,
 * times every frame and sends what it saw back to the server that served it.
 * Nothing here depends on a driver, so a phone opened by hand reports the same
 * way a driven browser does.
 */

/** What can be driven. */
type Scenario = "cards" | "cube";

/** What one run saw. */
type ProbeReport = {
	/** What was driven. */
	scenario: Scenario;
	/** Which browser, in its own words. */
	agent: string;
	/** Page size in CSS pixels and the screen's pixel ratio. */
	view: string;
	/** Frames painted while driving. */
	frames: number;
	/** Median milliseconds between frames. */
	median: number;
	/** 95th percentile of milliseconds between frames. */
	p95: number;
	/** The longest wait for a frame. */
	worst: number;
	/** Frames that kept the visitor waiting more than a tenth of a second. */
	stalls: number;
	/** Costs switched off for this run with `&off=`, to see what each one adds. */
	off: string;
	/** Where the script time of a frame went: each loop's share, dearest first. */
	loops: string[];
	/** Script errors, policy refusals, and anything that stopped the run. */
	errors: string[];
};

/**
 * Does nothing unless the address asks with `?measure=cards` or `cube`.
 *
 * @remarks
 * Handed to the browser as source text, so it must not use anything outside
 * its own body.
 */
function runProbe(): void {
	const asked = new URLSearchParams(location.search).get("measure");
	if (asked !== "cards" && asked !== "cube") return;
	const scenario: Scenario = asked;
	// `&off=stage,blur,blend,shadow` turns costs off one by one, to see what each
	// adds. The stage stops by the same switch the page's own reduced-motion
	// and frozen modes use.
	const off = new URLSearchParams(location.search).get("off") ?? "";
	const switched = off.split(",");
	const rules: Record<string, string> = {
		blur: "*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important}",
		blend:
			"*{mix-blend-mode:normal!important;background-blend-mode:normal!important}",
		shadow: "*{box-shadow:none!important;text-shadow:none!important}",
	};
	const css = switched
		.map((name) => rules[name])
		.filter(Boolean)
		.join("");
	if (switched.includes("stage"))
		document.documentElement.setAttribute("data-frozen", "");
	const errors: string[] = [];
	window.addEventListener("error", (event) =>
		errors.push(String(event.message)),
	);
	window.addEventListener("unhandledrejection", (event) =>
		errors.push(String(event.reason)),
	);
	document.addEventListener("securitypolicyviolation", (event) =>
		errors.push(`${event.violatedDirective} ${event.blockedURI}`),
	);

	const find = (root: Document | ShadowRoot, query: string): Element | null => {
		const hit = root.querySelector(query);
		if (hit) return hit;
		for (const element of Array.from(root.querySelectorAll("*"))) {
			const inner = element.shadowRoot && find(element.shadowRoot, query);
			if (inner) return inner;
		}
		return null;
	};
	const wait = (ms: number): Promise<void> =>
		new Promise((done) => setTimeout(done, ms));

	const gaps: number[] = [];
	let counting = false;
	let last = 0;
	// Each loop that asks for a frame is timed under the place that asked.
	const spent = new Map<string, number>();
	const ask = window.requestAnimationFrame.bind(window);
	window.requestAnimationFrame = (callback) => {
		const site =
			(new Error().stack ?? "")
				.split("\n")
				.map((line) => line.trim())
				.find(
					(line) => line && line !== "Error" && !line.includes("__probe"),
				) ?? "?";
		return ask((now) => {
			const began = performance.now();
			callback(now);
			if (counting)
				spent.set(site, (spent.get(site) ?? 0) + performance.now() - began);
		});
	};
	const frame = (now: number): void => {
		if (counting && last) gaps.push(now - last);
		last = now;
		requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);

	const ready = (): boolean =>
		!!document.body &&
		!document.querySelector("boot-veil") &&
		(scenario === "cube" || !!find(document, ".carousel__step--next"));

	const run = async (): Promise<void> => {
		for (let i = 0; i < 300 && !ready(); i++) await wait(200);
		if (!ready()) errors.push("the page never became ready");
		// Let the arrival finish: it is not what is being measured.
		await wait(3000);
		if (css) {
			const roots: (Document | ShadowRoot)[] = [document];
			for (let i = 0; i < roots.length; i++) {
				const root = roots[i] as Document | ShadowRoot;
				for (const element of Array.from(root.querySelectorAll("*")))
					if (element.shadowRoot) roots.push(element.shadowRoot);
				const style = document.createElement("style");
				style.textContent = css;
				(root instanceof Document ? document.head : root).appendChild(style);
			}
			await wait(500);
		}
		counting = true;
		if (ready() && scenario === "cards") {
			for (let i = 0; i < 12; i++) {
				const way = i % 6 < 3 ? "next" : "prev";
				(find(document, `.carousel__step--${way}`) as HTMLElement).click();
				await wait(700);
			}
		} else if (ready()) {
			// A first tap beside the cube brings up the name.
			dispatchEvent(
				new PointerEvent("pointerdown", {
					pointerType: "touch",
					clientX: 8,
					clientY: innerHeight / 2,
				}),
			);
			await wait(900);
			for (let i = 0; i < 8; i++) {
				dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
				await wait(900);
			}
		}
		counting = false;
		const sorted = gaps.slice().sort((a, b) => a - b);
		const at = (share: number): number =>
			Math.round(sorted[Math.floor((sorted.length - 1) * share)] ?? 0);
		const report: ProbeReport = {
			scenario,
			agent: navigator.userAgent,
			view: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
			frames: sorted.length,
			median: at(0.5),
			p95: at(0.95),
			worst: at(1),
			stalls: sorted.filter((gap) => gap > 100).length,
			off,
			loops: Array.from(spent)
				.sort((a, b) => b[1] - a[1])
				.slice(0, 6)
				.map(
					([site, ms]) =>
						`${(ms / Math.max(1, sorted.length)).toFixed(1)}ms ${site.replace(/https?:\/\/[^/]+\//, "")}`,
				),
			errors,
		};
		await fetch("/__report", { method: "POST", body: JSON.stringify(report) });
	};
	void run();
}

export type { ProbeReport, Scenario };
export { runProbe };
