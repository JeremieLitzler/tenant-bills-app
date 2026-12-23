// The schema v3 > v4 step of /upgrade (ADR 0013, ADR 0015): renames each period file and its meter
// pictures, straight through the proxy. Every run replays the whole step and each action is safe to
// repeat, so a second run finishes one stopped at any point. Nothing old is deleted before its copy
// exists under the new name. Vue-free.
import { METERS } from '@/domain/meters'
import type { PeriodFile } from '@/domain/periodFile'
import { upgradedPeriodId } from '@/domain/upgradePeriodFile'
import { serializePeriodFile } from '@/domain/serializePeriodFile'
import {
  isRealDate,
  SCHEMA_VERSION_3,
  sendableProblems,
  SUPPORTED_SCHEMA_VERSION,
  validatePeriodFile,
} from '@/domain/validatePeriodFile'
import {
  deleteAttachment,
  getAttachment,
  listAttachments,
  putAttachment,
} from '@/sync/attachmentsApi'
import { listPatches } from '@/sync/patchQueue'
import {
  deletePeriodFile,
  getPeriodFile,
  listPeriodIds,
  putPeriodFile,
  UnauthorizedError,
} from '@/sync/periodsApi'

const NEW_FILE = 'chore(schema-upgrade): add new v4 file'
const OLD_FILE = 'chore(schema-upgrade): discontinue v3 file'
const NEW_PICTURE = 'chore(schema-upgrade): add moved meter picture'
const OLD_PICTURE = 'chore(schema-upgrade): discontinue moved meter picture'

// The step stopped on `periodId` and deleted nothing of it. `bad-file`: the file cannot be relied on,
// nothing at all was written. `mismatch`: the old period and its new copy differ.
// `clash`: two old files would get the same new name, nothing was written.
export class UpgradeRefusedError extends Error {
  constructor(
    readonly periodId: string,
    readonly reason: 'bad-file' | 'mismatch' | 'clash' = 'bad-file',
  ) {
    super('The upgrade stopped')
    this.name = 'UpgradeRefusedError'
  }
}

interface Period {
  id: string
  sha: string
  file: PeriodFile
}

// One period file that the step can rely on: loaded, v3 or v4, no other rule broken, a start date.
async function readPeriod(id: string): Promise<Period> {
  try {
    const { json, sha } = await getPeriodFile(id)
    const { file, problems } = validatePeriodFile(json)
    const version = file?.schemaVersion
    if (
      file &&
      (version === SCHEMA_VERSION_3 || version === SUPPORTED_SCHEMA_VERSION) &&
      !sendableProblems(file, problems).length &&
      isRealDate(file.months[0].common?.startDate)
    ) {
      return { id, sha, file }
    }
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error
  }
  throw new UpgradeRefusedError(id)
}

async function movePictures(from: string, to: string): Promise<void> {
  const old = await listAttachments(from)
  const copied = new Map((await listAttachments(to)).map((entry) => [entry.name, entry.sha]))
  const found = METERS.flatMap((meter) => {
    const entry = old.find((candidate) => candidate.name === `${meter}.jpg`)
    return entry ? [{ meter, ...entry }] : []
  })
  // Same content, same git SHA: a copy that differs stops the step before anything is deleted.
  if (found.some(({ name, sha }) => copied.has(name) && copied.get(name) !== sha)) {
    throw new UpgradeRefusedError(from, 'mismatch')
  }
  for (const { meter, name } of found) {
    if (copied.has(name)) continue
    const picture = await getAttachment(from, meter)
    if (!picture) throw new Error(`The ${meter} picture of ${from} could not be read`)
    await putAttachment(to, meter, picture, NEW_PICTURE)
  }
  // Every one of `found` now exists under the new name: a failed copy has thrown above.
  for (const { meter, sha } of found) await deleteAttachment(from, meter, sha, OLD_PICTURE)
}

// Oldest first. `onRenamed` is told each old id once its file is gone, with the ids now in the repo.
export async function upgradeToV4(
  onRenamed: (oldId: string, ids: string[]) => Promise<void>,
): Promise<void> {
  let ids = await listPeriodIds()
  const periods: Period[] = []
  for (const id of ids) periods.push(await readPeriod(id))

  const done = periods.filter((p) => p.file.schemaVersion === SUPPORTED_SCHEMA_VERSION)
  const renames = periods
    .filter((p) => p.file.schemaVersion === SCHEMA_VERSION_3)
    .map((period) => {
      const start = period.file.months[0].common.startDate!
      // A new file left by an earlier run wins, whatever end date this run would find.
      const existing = done.find((p) => p.id.startsWith(`${start}_`))?.id
      const copy = done.find((p) => p.id === existing)
      return { ...period, newId: existing ?? upgradedPeriodId(period.file), copy }
    })
    .sort((a, b) => a.newId.localeCompare(b.newId))
  // Two old files with one new name would lose one of them.
  const clash = renames.find((r, i) => r.newId === renames[i - 1]?.newId)
  if (clash) throw new UpgradeRefusedError(clash.id, 'clash')

  const chain = [...new Set([...done.map((p) => p.id), ...renames.map((r) => r.newId)])].sort(
    (a, b) => a.localeCompare(b),
  )
  for (const { id, sha, file, newId, copy } of renames) {
    const upgraded = serializePeriodFile({
      ...file,
      schemaVersion: SUPPORTED_SCHEMA_VERSION,
      periodName: newId,
      previousPeriodId: chain[chain.indexOf(newId) - 1],
    })
    // No SHA: the proxy creates the file and never overwrites one.
    if (!copy) await putPeriodFile(newId, upgraded, undefined, NEW_FILE)
    // Either file may have been edited since an earlier run made the copy.
    else if (serializePeriodFile(copy.file) !== upgraded) {
      throw new UpgradeRefusedError(id, 'mismatch')
    }
    await movePictures(id, newId)
    await deletePeriodFile(id, sha, OLD_FILE)
    ids = [...new Set([...ids.filter((other) => other !== id), newId])].sort((a, b) =>
      a.localeCompare(b),
    )
    await onRenamed(id, ids)
  }
}

export async function hasPendingPatches(): Promise<boolean> {
  return (await listPatches()).length > 0
}
