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

    if (hitIndex !== -1) {
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      queue.push(empty)
      inserted = request
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
      continue
    }

    // Evict the oldest loaded frame.
    const victimFrame = queue.shift()!
    evicted = frames[victimFrame]
    frames[victimFrame] = request
    queue.push(victimFrame)
    inserted = request
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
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

    if (hitIndex !== -1) {
      lastUsed[hitIndex] = i
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      lastUsed[empty] = i
      inserted = request
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
      continue
    }

    // Evict the least recently used frame (smallest lastUsed).
    let victimFrame = 0
    for (let f = 1; f < frameCount; f++) {
      if (lastUsed[f] < lastUsed[victimFrame]) victimFrame = f
    }
    evicted = frames[victimFrame]
    frames[victimFrame] = request
    lastUsed[victimFrame] = i
    inserted = request
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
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

    if (hitIndex !== -1) {
      steps.push({ i, request, frames: [...frames], hit: true, evicted, inserted })
      continue
    }

    const empty = firstEmpty(frames)
    if (empty !== -1) {
      frames[empty] = request
      inserted = request
      steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
      continue
    }

    // Evict the page whose next use is farthest in the future (or never).
    let victimFrame = 0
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
    steps.push({ i, request, frames: [...frames], hit: false, evicted, inserted })
  }

  return { algorithm: 'optimal', steps, metrics: computeMetrics(steps, frameCount) }
}

