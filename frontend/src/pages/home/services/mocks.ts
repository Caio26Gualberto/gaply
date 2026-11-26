import type { FreeRotationDto } from './home-service'

export function respond<T>(data: T): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(data), 250))
}

export function mockFreeRotation(): FreeRotationDto {
  return {
    champions: ['Ahri', 'Garen', 'Jinx', 'Thresh', 'Lee Sin', 'Lux', 'Darius', 'Ezreal', 'Leona', 'Yasuo'].map(
      (championName) => ({ championKey: championName.replace(/[^A-Za-z]/g, ''), championName }),
    ),
  }
}
