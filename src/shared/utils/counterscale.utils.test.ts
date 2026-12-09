import { describe, expect, test } from "bun:test";
import { COUNTERSCALE } from "../const/counterscale.const";
import {
	type CounterscaleNet,
	campaignOf,
	collectUrl,
	hitOf,
	pathFor,
	referrerFor,
	startCounterscale,
} from "./counterscale.utils";

/** A Worker that answers every ask the same way and keeps what is sent. */
function fakeNet(answer: Promise<string | undefined>): {
	net: CounterscaleNet;
	asked: string[];
	sent: string[];
} {
	const asked: string[] = [];
	const sent: string[] = [];
	return {
		asked,
		sent,
		net: {
			ask: (url) => {
				asked.push(url);
				return answer;
			},
			send: (url) => {
				sent.push(url);
			},
		},
	};
}

/** Lets every pending promise settle. */
const settle = () => new Promise((done) => setTimeout(done, 0));

/** The query of a sent view. */
const queryOf = (url: string) => new URL(url).searchParams;

const live = {
	hostname: "harihoudini.dev",
	search: "",
	referrer: "",
};

describe("pathFor", () => {
	test("names a section as the page does", () => {
		expect(pathFor({ kind: "opened", section: "blades" })).toBe("/journey");
		expect(pathFor({ kind: "opened", section: "nebula" })).toBe("/skills");
	});

	test("files a link off the site under /out/", () => {
		expect(pathFor({ kind: "linked", to: "github.com" })).toBe(
			"/out/github.com",
		);
	});
});

describe("referrerFor", () => {
	test("drops the query of a page elsewhere", () => {
		expect(
			referrerFor("harihoudini.dev", "https://www.google.com/search?q=hari"),
		).toBe("https://www.google.com/search");
	});

	test("says nothing for this site or no referrer", () => {
		expect(referrerFor("harihoudini.dev", "https://harihoudini.dev/")).toBe("");
		expect(referrerFor("harihoudini.dev", "")).toBe("");
	});
});

describe("campaignOf", () => {
	test("keeps campaign tags by their short names", () => {
		expect(campaignOf("?utm_source=linkedin&utm_campaign=cv&x=1")).toEqual({
			us: "linkedin",
			uc: "cv",
		});
	});

	test("is empty without them", () => {
		expect(campaignOf("")).toEqual({});
	});
});

describe("hitOf", () => {
	test("reads the Worker's answer", () => {
		expect(hitOf('{"ht":2}')).toBe(2);
	});

	test("takes a first visit when the answer is missing or broken", () => {
		expect(hitOf(undefined)).toBe(1);
		expect(hitOf("nope")).toBe(1);
		expect(hitOf('{"ht":"2"}')).toBe(1);
	});
});

describe("collectUrl", () => {
	test("carries the view the way the Worker reads it", () => {
		const url = collectUrl(COUNTERSCALE, {
			path: "/journey",
			referrer: "",
			campaign: { us: "linkedin" },
			hit: 2,
		});
		expect(url.startsWith(`${COUNTERSCALE.origin}/collect?`)).toBe(true);
		const query = queryOf(url);
		expect(query.get("p")).toBe("/journey");
		expect(query.get("h")).toBe("https://harihoudini.dev");
		expect(query.get("sid")).toBe(COUNTERSCALE.site);
		expect(query.get("ht")).toBe("2");
		expect(query.get("us")).toBe("linkedin");
	});
});

describe("startCounterscale", () => {
	test("sends nothing off the real host", async () => {
		const { net, asked, sent } = fakeNet(Promise.resolve('{"ht":1}'));
		const sink = startCounterscale(
			COUNTERSCALE,
			{ ...live, hostname: "localhost" },
			net,
		);
		await settle();
		expect(sink).toBeNull();
		expect(asked).toEqual([]);
		expect(sent).toEqual([]);
	});

	test("counts the visit with where it came from", async () => {
		const { net, asked, sent } = fakeNet(Promise.resolve('{"ht":1}'));
		startCounterscale(
			COUNTERSCALE,
			{
				...live,
				search: "?utm_source=linkedin",
				referrer: "https://www.linkedin.com/in/someone?trk=x",
			},
			net,
		);
		await settle();
		expect(asked).toEqual([
			`${COUNTERSCALE.origin}/cache?sid=${COUNTERSCALE.site}`,
		]);
		expect(sent).toHaveLength(1);
		const query = queryOf(sent[0] ?? "");
		expect(query.get("p")).toBe("/");
		expect(query.get("r")).toBe("https://www.linkedin.com/in/someone");
		expect(query.get("us")).toBe("linkedin");
	});

	test("counts each section as a page, without the referrer", async () => {
		const { net, sent } = fakeNet(Promise.resolve('{"ht":3}'));
		const sink = startCounterscale(
			COUNTERSCALE,
			{ ...live, referrer: "https://www.google.com/" },
			net,
		);
		sink?.({ kind: "opened", section: "shards" });
		await settle();
		const section = queryOf(sent[1] ?? "");
		expect(section.get("p")).toBe("/projects");
		expect(section.get("r")).toBe("");
		expect(section.get("ht")).toBe("3");
	});

	test("still counts when the Worker cannot be asked", async () => {
		const { net, sent } = fakeNet(Promise.reject(new Error("offline")));
		startCounterscale(COUNTERSCALE, live, net);
		await settle();
		expect(queryOf(sent[0] ?? "").get("ht")).toBe("1");
	});

	test("never throws when sending fails", async () => {
		const net: CounterscaleNet = {
			ask: () => Promise.resolve(undefined),
			send: () => {
				throw new Error("blocked");
			},
		};
		expect(() => startCounterscale(COUNTERSCALE, live, net)).not.toThrow();
		await settle();
	});
});

describe("the security policy", () => {
	test("lets the page reach the Worker", async () => {
		const headers = await Bun.file(
			new URL("../../../public/_headers", import.meta.url),
		).text();
		const policy = headers.match(/Content-Security-Policy: (.*)/)?.[1] ?? "";
		const connect = policy.match(/connect-src ([^;]*)/)?.[1]?.split(" ");
		expect(connect).toContain(COUNTERSCALE.origin);
	});
});
