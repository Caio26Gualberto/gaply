import { useSyncExternalStore } from 'react'

import { dataDragonVersion, subscribeDataDragon } from '../api/data-dragon'

export function useDataDragonVersion() {
  return useSyncExternalStore(subscribeDataDragon, dataDragonVersion)
}
