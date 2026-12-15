// The three meters photographed for the Settlement statement (ADR 0014). The file name in
// `period-attachments/<period>/<meter>.jpg` is the only link between a picture and its meter.
// Same names as the proxy (netlify/functions/github-api-proxy), which does not import from src.
export const METERS = ['electricity', 'softened-water', 'non-softened-water'] as const
export type Meter = (typeof METERS)[number]

export const attachmentCommitMessage = (period: string, meter: Meter) =>
  `data(${period}): ${meter} meter picture`
