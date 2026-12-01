import { readFileSync } from 'node:fs'
import { runInContext, createContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

// Reads the production build in dist/ (run `pnpm run build` first, see docs/architecture-tests.md).
const distUrl = (file: string) => new URL(`../../dist/${file}`, import.meta.url)
const dist = (file: string) => readFileSync(distUrl(file), 'utf8')

const ORIGIN = 'https://app.test'

type WorkerRequest = {
  url: string
  mode: string
  method: string
  headers: Headers
  destination: string
}

// Loads the built worker with the real Workbox file from dist/, a fake worker scope, a fake Cache
// API and a fake network that serves dist/ (or fails once `goOffline()` is called).
async function loadWorker() {
  const listeners: Record<string, ((event: unknown) => void)[]> = {}
  const stores = new Map<string, Map<string, Response>>()
  let online = true
  const key = (request: string | { url: string }) =>
    typeof request === 'string' ? request : request.url

  const caches = {
    open: async (name: string) => {
      const store = stores.get(name) ?? stores.set(name, new Map()).get(name)!
      return {
        match: async (request: string | { url: string }) => store.get(key(request))?.clone(),
        put: async (request: string | { url: string }, response: Response) =>
          void store.set(key(request), response),
        delete: async (request: string | { url: string }) => store.delete(key(request)),
        keys: async () => [...store.keys()].map((url) => ({ url })),
      }
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (request: string | { url: string }) => {
      for (const store of stores.values())
        if (store.has(key(request))) return store.get(key(request))!.clone()
    },
  }

  const network = async (request: string | { url: string }) => {
    if (!online) throw new TypeError('offline')
    const path = new URL(key(request), ORIGIN).pathname.slice(1)
    return new Response(readFileSync(distUrl(path)))
  }

  // Workbox tests `instanceof FetchEvent` before it answers.
  class FetchEvent {}
  const scope: Record<string, unknown> = {
    FetchEvent,
    Response,
    // In a worker, a relative URL resolves against the worker's own location.
    Request: class extends Request {
      constructor(input: string | Request, init?: RequestInit) {
        super(typeof input === 'string' ? new URL(input, ORIGIN).href : input, init)
      }
    },
    URL,
    Headers,
    setTimeout,
    clearTimeout,
    Promise,
    console,
    caches,
    fetch: network,
    location: new URL(`${ORIGIN}/sw.js`),
    registration: { scope: `${ORIGIN}/` },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (type: string, listener: (event: unknown) => void) =>
      (listeners[type] ??= []).push(listener),
    // Workbox is loaded by the worker with importScripts("./workbox-xxxx.js").
    importScripts: (url: string) => runInContext(dist(url.split('/').pop()!), context),
  }
  scope.self = scope
  const context = createContext(scope)
  runInContext(dist('sw.js'), context)
  await new Promise((resolve) => setTimeout(resolve, 0)) // the worker's module loader is asynchronous

  const waits: Promise<unknown>[] = []
  const fire = (type: string, extra: object = {}) => {
    let response: Promise<Response> | undefined
    const event = Object.assign(new FetchEvent(), {
      type,
      waitUntil: (done: Promise<unknown>) => waits.push(done),
      respondWith: (r: Promise<Response>) => (response = r),
      ...extra,
    })
    for (const listener of listeners[type] ?? []) listener(event)
    return { response }
  }
  // Workbox registers more waitUntil promises while it works, so drain until none is left.
  const settle = async () => {
    while (waits.length) await Promise.all(waits.splice(0))
  }
  const request = (path: string, mode: string): WorkerRequest => ({
    url: `${ORIGIN}${path}`,
    mode,
    method: 'GET',
    headers: new Headers(),
    destination: mode === 'navigate' ? 'document' : '',
  })

  return {
    async install() {
      fire('install')
      await settle()
      fire('activate')
      await Promise.all(waits.splice(0))
    },
    goOffline: () => void (online = false),
    // undefined when the worker lets the request go to the network.
    async answer(path: string, mode: string) {
      const { response } = fire('fetch', { request: request(path, mode) })
      return response && (await response).text()
    },
    cachedUrls: () => [...stores.values()].flatMap((store) => [...store.keys()]),
  }
}

describe('the production build', () => {
  const manifest = JSON.parse(dist('manifest.webmanifest'))
  const html = dist('index.html')

  it('declares the installed app identity', () => {
    expect(manifest).toMatchObject({
      name: 'Factures Locataire Simplifiées',
      short_name: 'FLS App',
      display: 'standalone',
      lang: 'fr',
      theme_color: '#0F766E',
      background_color: '#0F766E',
    })
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: '192x192' }),
        expect.objectContaining({ sizes: '512x512' }),
        expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
      ]),
    )
  })

  it('ships icons of the size the manifest declares', () => {
    for (const icon of manifest.icons as { src: string; sizes: string }[]) {
      const png = readFileSync(distUrl(icon.src))
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes) // PNG header: width, height
    }
  })

  it('precaches every file the app shell references', async () => {
    const worker = await loadWorker()
    await worker.install()
    const referenced = [...html.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((match) => match[1])
    expect(referenced).toEqual(expect.arrayContaining(['manifest.webmanifest']))
    for (const file of [
      ...referenced,
      ...manifest.icons.map((icon: { src: string }) => icon.src),
    ]) {
      expect(
        worker.cachedUrls().some((url) => new URL(url).pathname === `/${file}`),
        file,
      ).toBe(true)
    }
  })

  it('opens offline: a deep link is answered with the app shell from the precache', async () => {
    const worker = await loadWorker()
    await worker.install()
    worker.goOffline()
    expect(await worker.answer('/periods/2026-2027', 'navigate')).toBe(html)
  })

  it('never answers a request to the Netlify functions', async () => {
    const worker = await loadWorker()
    await worker.install()
    expect(await worker.answer('/.netlify/functions/github-auth-start', 'navigate')).toBeUndefined()
    expect(
      await worker.answer('/.netlify/functions/github-api-proxy?path=periods', 'cors'),
    ).toBeUndefined()
  })
})
