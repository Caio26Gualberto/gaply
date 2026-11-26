import { mockFreeRotation, respond } from './mocks'

export type FreeRotationDto = {
  championNames: string[]
}

export function getFreeRotation() {
  return respond<FreeRotationDto>(mockFreeRotation())
}
