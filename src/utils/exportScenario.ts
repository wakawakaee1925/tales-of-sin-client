import type { Scenario } from '../types/scenario'

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export function validateScenario(scenario: Scenario): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const detectives = scenario.characters.filter(c => c.role === 'detective')
  const culprits   = scenario.characters.filter(c => c.role === 'culprit')

  if (detectives.length !== 1)
    errors.push(`탐정은 정확히 1명이어야 합니다. (현재 ${detectives.length}명)`)

  if (culprits.length !== 1)
    errors.push(`범인은 정확히 1명이어야 합니다. (현재 ${culprits.length}명)`)

  if (culprits.length === 1 && scenario.truth.culpritId !== culprits[0].id)
    errors.push('truth.culpritId가 culprit 캐릭터 ID와 일치하지 않습니다.')

  const criticalEvidences = scenario.evidences.filter(e => e.isCritical)
  if (criticalEvidences.length === 0)
    errors.push('isCritical 증거가 최소 1개 필요합니다.')

  const locationIds = new Set(scenario.locations.map(l => l.id))
  for (const ev of scenario.evidences) {
    if (ev.locationId && !locationIds.has(ev.locationId))
      errors.push(`증거 "${ev.name}"의 locationId(${ev.locationId})가 존재하지 않는 장소를 참조합니다.`)
  }

  const evidenceIds = new Set(scenario.evidences.map(e => e.id))
  for (const trap of scenario.traps ?? []) {
    const { targetEvidenceId, targetLocationId } = trap.effect
    if (targetEvidenceId && !evidenceIds.has(targetEvidenceId))
      errors.push(`트랩 "${trap.name}"의 targetEvidenceId(${targetEvidenceId})가 존재하지 않는 증거를 참조합니다.`)
    if (targetLocationId && !locationIds.has(targetLocationId))
      errors.push(`트랩 "${trap.name}"의 targetLocationId(${targetLocationId})가 존재하지 않는 장소를 참조합니다.`)
  }

  // warnings
  if (scenario.characters.length < 4)
    warnings.push(`캐릭터가 4명 미만입니다. (현재 ${scenario.characters.length}명)`)

  if (criticalEvidences.length < 2)
    warnings.push(`핵심 증거(isCritical)가 2개 미만입니다. (현재 ${criticalEvidences.length}개)`)

  if (!scenario.truth.keyEvidenceIds || scenario.truth.keyEvidenceIds.length === 0)
    warnings.push('truth.keyEvidenceIds가 비어있습니다.')

  const traps = scenario.traps ?? []
  if (traps.length > 0) {
    const culprit = culprits[0]
    if (culprit && (!culprit.trapIds || culprit.trapIds.length === 0))
      warnings.push('트랩이 존재하지만 culprit.trapIds가 비어있습니다.')
  }

  return { valid: errors.length === 0, errors, warnings }
}

export function exportToJson(scenario: Scenario): string {
  const output: Scenario = {
    ...scenario,
    meta: {
      ...scenario.meta,
      id: scenario.meta.id || crypto.randomUUID(),
      createdAt: scenario.meta.createdAt || new Date().toISOString(),
    },
  }
  return JSON.stringify(output, null, 2)
}

export function downloadJson(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
