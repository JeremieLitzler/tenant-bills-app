// The subject (and body) of a drain commit. Vue-free.
//
// Subject: `data(<period>): <n> edit(s) in <where>`
// - <n> is the number of patches in the PUT, that is the distinct cells written, removals (`value: null`)
//   included. A retyped cell replaces its patch in the queue, so it counts once. After a 409 rebase the
//   count stays the number of patches sent. One edit is `1 edit`, otherwise `edits`.
// - <where> names a single month by its `YYYY-MM` key, or counts several months (`12 months`). Patches of the
//   top-level values (`closedOn`, `monthlyTenantBillAdvance`, `heatPumpInvoiceEstimate`) add `settings`, after
//   the months and joined with `and`.
//
//   data(2026-2027): 1 edit in settings
//   data(2026-2027): 3 edits in 2026-10
//   data(2026-2027): 6 edits in 2 months
//   data(2026-2027): 4 edits in 2026-10 and settings
//   data(2026-2027): 7 edits in 2 months and settings
//
// Body: when more than one group is edited (several months, or months and settings), or when a month is
// initialized next to other edits. A blank line, then one `<group>: <n> edit(s)` line per month in period
// order, then one for settings:
//
//   data(2026-2027): 7 edits in 2 months and settings
//
//   2026-10: 4 edits
//   2026-11: 2 edits
//   settings: 1 edit
//
// A drain whose patches include a month initialization (a whole month object, ADR 0010) uses the subject
// `data(<period>): initialize <YYYY-MM>`; any other edit queued with it is counted in the body as usual.
// The twelfth month's estimate and "Clôturer la période" are ordinary patches, counted like any edit (closing
// alone reads `1 edit in settings`). A retried write after a 409 keeps exactly the same message. The creation
// commit (`data(<period>): create period`, no body) is built in usePeriods.ts, not here.
import { MONTH_FIELD, type Patch } from './applyPatch'

const edits = (count: number) => `${count} ${count === 1 ? 'edit' : 'edits'}`

// `patches` all belong to `period`. A month initialization uses its own subject; the other edits
// queued with it are counted in the body.
export function commitMessage(period: string, patches: Patch[]): string {
  const initialized = patches.find((patch) => patch.field === MONTH_FIELD)
  const counted = patches.filter((patch) => patch.field !== MONTH_FIELD)
  const perMonth = new Map<string, number>()
  let settings = 0
  for (const patch of counted) {
    if (patch.month === null) settings++
    else perMonth.set(patch.month, (perMonth.get(patch.month) ?? 0) + 1)
  }
  const months = [...perMonth.keys()].sort()
  const lines = [
    ...months.map((month) => `${month}: ${edits(perMonth.get(month) as number)}`),
    ...(settings ? [`settings: ${edits(settings)}`] : []),
  ]
  const body = initialized || lines.length > 1 ? `\n\n${lines.join('\n')}` : ''
  if (initialized) {
    return `data(${period}): initialize ${initialized.month}${lines.length ? body : ''}`
  }
  const where = [
    ...(months.length ? [months.length === 1 ? months[0] : `${months.length} months`] : []),
    ...(settings ? ['settings'] : []),
  ].join(' and ')
  return `data(${period}): ${edits(counted.length)} in ${where}${body}`
}
