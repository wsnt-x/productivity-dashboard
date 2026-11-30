export type BlockedSite = {
  id: string
  domain: string
  isActive: boolean
  createdAt: string
}

export type BlockerSource = 'manual' | 'focus'

export type BlockerState = {
  blocking: boolean
  activeUntil: string | null
  source: BlockerSource
  blockOnFocus: boolean
  sites: string[]
}

export type BlockerActivation = {
  minutes?: number
  until?: string
  source?: BlockerSource
}
