export async function defineCustomElements() {}

globalThis.window = {};
globalThis.document = { querySelector: () => ({}) };
globalThis.customElements = { whenDefined: async () => {} };
