function count(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 && number <= 3
    ? number
    : null
}

// Older state responses may omit used. Recover it from the other counters.
export function drawProgress(state, lastUsed = 0) {
  const bonus = count(state?.bonus)
  const earned = count(state?.earned) ?? (bonus === null ? null : 1 + Math.min(2, bonus))
  const remaining = count(state?.remaining)
  const used = count(state?.used) ??
    (earned !== null && remaining !== null ? Math.max(0, earned - remaining) : null) ??
    count(lastUsed) ?? 0
  return {
    used,
    remaining: remaining ?? (earned === null ? 0 : Math.max(0, earned - used)),
  }
}
