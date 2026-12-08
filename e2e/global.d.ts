/** The parts of Selenium's BiDi network module the tests use; it ships no types. */
declare module "selenium-webdriver/bidi/network" {
	/** What BiDi reports when a response has arrived. */
	type ResponseCompleted = {
		/** What was received. */
		response: {
			/** Address fetched. */
			url: string;
			/** HTTP status. */
			status: number;
		};
	};

	/** Watches the session's network traffic. */
	export function Network(driver: unknown): Promise<{
		/** Calls back for every response. */
		responseCompleted(
			callback: (event: ResponseCompleted) => void,
		): Promise<unknown>;
		/** Stops watching. */
		close(): Promise<void>;
	}>;
}
