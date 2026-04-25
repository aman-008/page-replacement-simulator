import type { AlgorithmId, SimulationMetrics, SimulationResult, SimulationStep } from './types'

function computeMetrics(steps: SimulationStep[], frames: number): SimulationMetrics {
  const requests = steps.length
  const hits = steps.filter((s) => s.hit).length
  const faults = requests - hits
  return {
    requests,
    frames,
    hits,
    faults,
    hitRate: requests === 0 ? 0 : hits / requests,
    faultRate: requests === 0 ? 0 : faults / requests,
  }
}

function initFrames(frameCount: number): Array<number | null> {
  return Array.from({ length: frameCount }, () => null)
}

function firstEmpty(frames: Array<number | null>): number {
  return frames.findIndex((p) => p === null)
}

export function simulate(algorithm: AlgorithmId, reference: number[], frameCount: number): SimulationResult {
  switch (algorithm) {
    case 'fifo':
      return simulateFIFO(reference, frameCount)
    case 'lru':
      return simulateLRU(reference, frameCount)
    case 'optimal':
      return simulateOptimal(reference, frameCount)
    case 'clock':
      return simulateClock(reference, frameCount)
  }
}

export function simulateFIFO(reference: number[], frameCount: number): SimulationResult {
  const frames = initFrames(frameCount)
  const steps: SimulationStep[] = []

  // Queue of frame indices in load order.
  const queue: number[] = []

  for (let i = 0; i < reference.length; i++) {
    const request = reference[i]
    const hitIndex = frames.findIndex((p) => p === request)

    let evicted: number | null = null
    let inserted: number | null = null
    let victimFrame: number | null = null
    let note: string | null = null

    if (hitIndex !== -1) {
      note = `Hit: page ${request} already in a frame.`
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted, victimFrame, note })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      queue.push(empty)
      inserted = request
      victimFrame = empty
      note = `Fault: empty frame available → loaded page ${request}.`
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
      continue
    }

    // Evict the oldest loaded frame.
    victimFrame = queue.shift()!
    evicted = frames[victimFrame]
    frames[victimFrame] = request
    queue.push(victimFrame)
    inserted = request
    note = `Fault: FIFO evicted oldest-loaded page ${evicted} from frame ${victimFrame + 1}.`
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
  }

  return { algorithm: 'fifo', steps, metrics: computeMetrics(steps, frameCount) }
}

export function simulateLRU(reference: number[], frameCount: number): SimulationResult {
  const frames = initFrames(frameCount)
  const steps: SimulationStep[] = []

  // lastUsed[frameIndex] = last request index where that frame's page was used
  const lastUsed = Array.from({ length: frameCount }, () => -1)

  for (let i = 0; i < reference.length; i++) {
    const request = reference[i]
    const hitIndex = frames.findIndex((p) => p === request)

    let evicted: number | null = null
    let inserted: number | null = null
    let victimFrame: number | null = null
    let note: string | null = null

    if (hitIndex !== -1) {
      lastUsed[hitIndex] = i
      note = `Hit: page ${request} was most recently used at step ${i + 1}.`
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted, victimFrame, note })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      lastUsed[empty] = i
      inserted = request
      victimFrame = empty
      note = `Fault: empty frame available → loaded page ${request}.`
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
      continue
    }

    // Evict the least recently used frame (smallest lastUsed).
    victimFrame = 0
    for (let f = 1; f < frameCount; f++) {
      if (lastUsed[f] < lastUsed[victimFrame]) victimFrame = f
    }
    evicted = frames[victimFrame]
    frames[victimFrame] = request
    lastUsed[victimFrame] = i
    inserted = request
    note = `Fault: LRU evicted page ${evicted} (least recently used; last used at step ${Math.max(0, lastUsed[victimFrame]) + 1}).`
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
  }

  return { algorithm: 'lru', steps, metrics: computeMetrics(steps, frameCount) }
}

function nextUseIndex(reference: number[], from: number, page: number): number {
  for (let j = from; j < reference.length; j++) {
    if (reference[j] === page) return j
  }
  return Number.POSITIVE_INFINITY
}

export function simulateOptimal(reference: number[], frameCount: number): SimulationResult {
  const frames = initFrames(frameCount)
  const steps: SimulationStep[] = []

  for (let i = 0; i < reference.length; i++) {
    const request = reference[i]
    const hitIndex = frames.findIndex((p) => p === request)

    let evicted: number | null = null
    let inserted: number | null = null
    let victimFrame: number | null = null
    let note: string | null = null

    if (hitIndex !== -1) {
      note = `Hit: page ${request} already in a frame.`
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted, victimFrame, note })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      inserted = request
      victimFrame = empty
      note = `Fault: empty frame available → loaded page ${request}.`
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
      continue
    }

    // Evict the page whose next use is farthest in the future (or never).
    victimFrame = 0
    let victimNext = nextUseIndex(reference, i + 1, frames[0]!)
    for (let f = 1; f < frameCount; f++) {
      const page = frames[f]!
      const nu = nextUseIndex(reference, i + 1, page)
      if (nu > victimNext) {
        victimNext = nu
        victimFrame = f
      }
    }

    evicted = frames[victimFrame]
    frames[victimFrame] = request
    inserted = request
    note =
      victimNext === Number.POSITIVE_INFINITY
        ? `Fault: Optimal evicted page ${evicted} (never used again).`
        : `Fault: Optimal evicted page ${evicted} (next used at step ${victimNext + 1}, farthest in future).`
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
  }

  return { algorithm: 'optimal', steps, metrics: computeMetrics(steps, frameCount) }
}

export function simulateClock(reference: number[], frameCount: number): SimulationResult {
  const frames = initFrames(frameCount)
  const steps: SimulationStep[] = []

  // Reference bit (second chance) per frame.
  const refBit = Array.from({ length: frameCount }, () => 0)
  let hand = 0

  for (let i = 0; i < reference.length; i++) {
    const request = reference[i]
    const hitIndex = frames.findIndex((p) => p === request)

    let evicted: number | null = null
    let inserted: number | null = null
    let victimFrame: number | null = null
    let note: string | null = null

    if (hitIndex !== -1) {
      refBit[hitIndex] = 1
      note = `Hit: set reference bit of frame ${hitIndex + 1} to 1 (second chance).`
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted, victimFrame, note })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      refBit[empty] = 1
      victimFrame = empty
      inserted = request
      note = `Fault: empty frame available → loaded page ${request}, ref bit = 1.`
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
      continue
    }

    // Find a victim: skip frames with refBit=1 (set them to 0), evict first with refBit=0.
    let scans = 0
    while (refBit[hand] === 1 && scans < frameCount * 2) {
      refBit[hand] = 0
      hand = (hand + 1) % frameCount
      scans++
    }

    victimFrame = hand
    evicted = frames[victimFrame]
    frames[victimFrame] = request
    inserted = request
    refBit[victimFrame] = 1
    note = `Fault: Clock evicted page ${evicted} from frame ${victimFrame + 1} (first ref bit = 0 at hand).`
    hand = (hand + 1) % frameCount
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted, victimFrame, note })
  }

  return { algorithm: 'clock', steps, metrics: computeMetrics(steps, frameCount) }
}

