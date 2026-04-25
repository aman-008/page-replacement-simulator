export function parseReferenceString(raw: string): number[] {
  // Accept "7 0 1 2", "7,0,1,2", "7|0|1|2", newlines, etc.
  const tokens = raw
    .trim()
    .split(/[\s,|]+/g)
    .map((t) => t.trim())
    .filter(Boolean)

  const nums: number[] = []
  for (const t of tokens) {
    const n = Number(t)
    if (!Number.isFinite(n)) continue
    // Page IDs are typically integers; round safely.
    nums.push(Math.trunc(n))
  }
  return nums
}

export function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  const v = Math.trunc(n)
  return Math.min(max, Math.max(min, v))
}

