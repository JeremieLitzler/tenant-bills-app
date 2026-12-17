// The app footer fetches the latest release on mount: answer it locally so no spec reaches GitHub.
const realFetch = globalThis.fetch

globalThis.fetch = (input, init) =>
  String(input).endsWith('/releases/latest')
    ? Promise.resolve(Response.json({}))
    : realFetch(input, init)
