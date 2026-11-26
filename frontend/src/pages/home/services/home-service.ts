import { mockFreeRotation, respond } from './mocks'

export type FreeRotationDto = {
  champions: { championKey: string; championName: string }[]
}

export function getFreeRotation() {
  return respond<FreeRotationDto>(mockFreeRotation())
}
