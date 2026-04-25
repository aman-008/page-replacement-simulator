export type AlgorithmId = 'fifo' | 'lru' | 'optimal' | 'clock'

export type SimulationStep = {
  /** 0-based request index */
  i: number
  request: number
  frames: Array<number | null>
  hit: boolean
  evicted: number | null
  inserted: number | null
  victimFrame: number | null
  note: string | null
}

export type SimulationMetrics = {
  requests: number
  frames: number
  hits: number
  faults: number
  hitRate: number
  faultRate: number
}

export type SimulationResult = {
  algorithm: AlgorithmId
  steps: SimulationStep[]
  metrics: SimulationMetrics
}

