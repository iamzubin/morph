import type { MorphAPI } from '../../shared/types'

declare global {
  interface Window {
    api: MorphAPI
  }
}
