// Client side of the meter pictures in the data proxy (ADR 0014): `period-attachments/<period>/<meter>.jpg`.
// Vue-free; reached through src/sync/meterPhotos.ts.
import type { Meter } from '@/domain/meters'
import { UnauthorizedError } from '@/sync/periodsApi'

const PROXY_PATH = '/.netlify/functions/github-api-proxy'
const FOLDER = 'period-attachments'

function throwWhenNotOk(response: Response, action: string) {
  if (response.status === 401) throw new UnauthorizedError()
  if (!response.ok) throw new Error(`${action} failed (${response.status})`)
}

// The picture, or undefined when none was uploaded for this meter.
export async function getAttachment(period: string, meter: Meter): Promise<Blob | undefined> {
  const response = await fetch(`${PROXY_PATH}?path=${FOLDER}/${period}/${meter}.jpg`)
  if (response.status === 404) return undefined
  throwWhenNotOk(response, `Loading the ${meter} picture`)
  return response.blob()
}

// The SHA of the picture to replace, or undefined when the meter has none yet.
async function getAttachmentSha(period: string, meter: Meter): Promise<string | undefined> {
  const response = await fetch(`${PROXY_PATH}?path=${FOLDER}/${period}`)
  if (response.status === 404) return undefined
  throwWhenNotOk(response, `Listing the pictures of ${period}`)
  const entries = (await response.json()) as { name: string; sha: string }[]
  return entries.find((entry) => entry.name === `${meter}.jpg`)?.sha
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCodePoint(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

// One commit; a second upload for the same meter replaces the file (the SHA is read first).
export async function putAttachment(
  period: string,
  meter: Meter,
  blob: Blob,
  message: string,
): Promise<void> {
  const response = await fetch(PROXY_PATH, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      path: `${FOLDER}/${period}/${meter}.jpg`,
      message,
      content: await toBase64(blob),
      sha: await getAttachmentSha(period, meter),
    }),
  })
  throwWhenNotOk(response, `Saving the ${meter} picture`)
}
