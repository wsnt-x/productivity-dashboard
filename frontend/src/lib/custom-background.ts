const DB_NAME = 'dayflow-appearance'
const DB_VERSION = 1
const STORE_NAME = 'custom-backgrounds'
const CUSTOM_BACKGROUND_KEY = 'custom'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Браузер не поддерживает сохранение фона'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error('Не удалось открыть хранилище фона'))
  })
}

export async function loadCustomBackgroundBlob(): Promise<Blob | null> {
  const database = await openDatabase()
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(CUSTOM_BACKGROUND_KEY)
      request.onsuccess = () => {
        const result: unknown = request.result
        resolve(result instanceof Blob ? result : null)
      }
      request.onerror = () =>
        reject(request.error ?? new Error('Не удалось прочитать фон'))
    })
  } finally {
    database.close()
  }
}

export async function saveCustomBackgroundBlob(blob: Blob): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const request = transaction.objectStore(STORE_NAME).put(blob, CUSTOM_BACKGROUND_KEY)
      request.onsuccess = () => resolve()
      request.onerror = () =>
        reject(request.error ?? new Error('Не удалось сохранить фон'))
    })
  } finally {
    database.close()
  }
}

export async function deleteCustomBackgroundBlob(): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const request = transaction.objectStore(STORE_NAME).delete(CUSTOM_BACKGROUND_KEY)
      request.onsuccess = () => resolve()
      request.onerror = () =>
        reject(request.error ?? new Error('Не удалось удалить фон'))
    })
  } finally {
    database.close()
  }
}
