/** 브라우저 영구 저장소(Storage API) 요청/상태. 미지원이어도 앱 동작에는 영향 없음. */
export type PersistStatus = 'granted' | 'denied' | 'unsupported'

const supported = () => typeof navigator !== 'undefined' && !!navigator.storage && typeof navigator.storage.persist === 'function'

export async function persistStatus(): Promise<PersistStatus> {
  if (!supported()) return 'unsupported'
  try {
    return (await navigator.storage.persisted()) ? 'granted' : 'denied'
  } catch {
    return 'unsupported'
  }
}

/** 아직 영구 저장이 아니면 요청 */
export async function requestPersist(): Promise<PersistStatus> {
  if (!supported()) return 'unsupported'
  try {
    if (await navigator.storage.persisted()) return 'granted'
    return (await navigator.storage.persist()) ? 'granted' : 'denied'
  } catch {
    return 'unsupported'
  }
}

export const PERSIST_LABEL: Record<PersistStatus, string> = {
  granted: '허용됨',
  denied: '브라우저가 거부함',
  unsupported: '미지원',
}
