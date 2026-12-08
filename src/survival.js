export const safetyTarget = 40

export function getSurvivalOutlook(united, table, totalMatches) {
  const remaining = totalMatches - united.played
  const maxPoints = united.points + 3 * remaining
  const others = table.filter(club => club.id !== united.id)
  const guaranteedSafe = others.filter(club => club.points + 3 * (totalMatches - club.played) < united.points).length >= 3
  const guaranteedDown = others.filter(club => club.points > maxPoints).length >= 17
  const final = table.every(club => club.played === totalMatches)
  const finalBoundaryTie = final && table[16].position === table[17].position && united.position === table[17].position
  const formPoints = united.form.reduce((points, result) => points + { W: 3, D: 1, L: 0 }[result], 0)
  const seasonPace = (united.points + 6) / (united.played + 5)
  const recentPace = (formPoints + 3 * seasonPace) / (united.form.length + 3)
  const predictedUnited = united.points + remaining * (0.75 * seasonPace + 0.25 * recentPace)
  const projectedCut = others
    .map(club => club.points + (totalMatches - club.played) * (club.points + 5) / (club.played + 5))
    .sort((first, second) => first - second)[2]
  const rankAdjustment = (united.position - 17) * remaining / totalMatches
  const projectionGap = predictedUnited - projectedCut - rankAdjustment
  const uncertainty = Math.max(2, Math.sqrt(remaining))
  const estimate = Math.round(100 / (1 + Math.exp(projectionGap / uncertainty)))

  let probability = Math.min(99, Math.max(1, estimate))
  if (finalBoundaryTie) probability = null
  else if (guaranteedSafe || (final && united.position <= 17)) probability = 0
  else if (guaranteedDown || final) probability = 100

  return {
    probability,
    pointsNeeded: Math.max(0, safetyTarget - united.points),
    progress: Math.min(100, united.points / safetyTarget * 100),
  }
}
