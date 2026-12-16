// The IndexedDB database behind the patch queue and the period copies. Vue-free. Version 2 added
// the `period-copies` store, version 3 the `estimates` store, version 4 the `period-list` store, version 5 the `meter-photos` store; an upgrade keeps the other stores untouched.
const DB_NAME = 'tenant-bills'
export const QUEUE_STORE = 'patch-queue'
export const COPY_STORE = 'period-copies'
export const ESTIMATE_STORE = 'estimates'
export const LIST_STORE = 'period-list'
export const PHOTO_STORE = 'meter-photos'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 5)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains(COPY_STORE)) {
        db.createObjectStore(COPY_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(ESTIMATE_STORE)) {
        db.createObjectStore(ESTIMATE_STORE, { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains(LIST_STORE)) {
        db.createObjectStore(LIST_STORE, { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

export function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'))
  })
}

export async function withStore<T>(
  name: string,
  run: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await open()
  try {
    return await run(db.transaction(name, 'readwrite').objectStore(name))
  } finally {
    db.close()
  }
}
