import { describe, expect, it } from 'vitest'
import { fr } from './fr'

describe('fr.upgrade.list', () => {
  it('joins periods with commas and a final "et"', () => {
    expect(fr.upgrade.list(['2025-2026'])).toContain('La période 2025-2026 est')
    expect(fr.upgrade.list(['2025-2026', '2026-2027'])).toContain('2025-2026 et 2026-2027 sont')
    expect(fr.upgrade.list(['2025-2026', '2026-2027', '2027-2028'])).toContain(
      '2025-2026, 2026-2027 et 2027-2028 sont',
    )
  })
})
