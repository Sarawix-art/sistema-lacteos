const DB_NAME = 'lacteos_plus_media'
const DB_VERSION = 1
const STORE_NAME = 'fotos'
const FALLBACK_KEY = 'lacteos_plus_fotos'
const CHANGE_EVENT = 'lacteos:fotos-cambiadas'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const MAX_DIMENSION = 1280
const JPEG_QUALITY = 0.82

let databasePromise = null

export function photoKeyProducto(id) {
  return `producto:${id}`
}

export function photoKeyPresentacion(id) {
  return `presentacion:${id}`
}

function indexedDbAvailable() {
  return (
    typeof window !== 'undefined' &&
    typeof window.indexedDB !== 'undefined' &&
    Boolean(window.indexedDB)
  )
}

function openDatabase() {
  if (!indexedDbAvailable()) {
    return Promise.reject(
      new Error('Este navegador no permite guardar fotos localmente'),
    )
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION)

      request.onupgradeneeded = () => {
        const database = request.result
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME)
        }
      }

      request.onsuccess = () => resolve(request.result)
      request.onerror = () =>
        reject(
          request.error ??
            new Error('No se pudo abrir el almacenamiento de fotos'),
        )
      request.onblocked = () =>
        reject(new Error('El almacenamiento de fotos está bloqueado'))
    })
  }

  return databasePromise
}

function readFallback() {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeFallback(photos) {
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(photos))
  } catch {
    throw new Error(
      'No hay espacio disponible en este navegador para guardar la foto',
    )
  }
}

function emitChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

function isDataImage(value) {
  return typeof value === 'string' && value.startsWith('data:image/')
}

export function subscribePhotos(listener) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(CHANGE_EVENT, listener)
  return () => window.removeEventListener(CHANGE_EVENT, listener)
}

export async function getAllPhotos() {
  if (!indexedDbAvailable()) return readFallback()

  try {
    const database = await openDatabase()
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const store = transaction.objectStore(STORE_NAME)
      const request = store.openCursor()
      const photos = {}

      request.onsuccess = () => {
        const cursor = request.result
        if (cursor) {
          photos[cursor.key] = cursor.value
          cursor.continue()
        }
      }
      request.onerror = () =>
        reject(request.error ?? new Error('No se pudieron leer las fotos'))
      transaction.oncomplete = () => resolve(photos)
      transaction.onerror = () =>
        reject(
          transaction.error ?? new Error('No se pudieron leer las fotos'),
        )
    })
  } catch {
    return readFallback()
  }
}

export async function getPhoto(key) {
  const photos = await getAllPhotos()
  return photos[key] ?? null
}

export async function setPhoto(key, dataUrl) {
  if (!key) throw new Error('La foto no tiene una referencia válida')
  if (!isDataImage(dataUrl)) throw new Error('La foto no es una imagen válida')

  if (!indexedDbAvailable()) {
    const photos = readFallback()
    photos[key] = dataUrl
    writeFallback(photos)
    emitChange()
    return
  }

  try {
    const database = await openDatabase()
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(dataUrl, key)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () =>
        reject(
          transaction.error ?? new Error('No se pudo guardar la foto'),
        )
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('No se pudo guardar la foto'))
    })
  } catch {
    const photos = readFallback()
    photos[key] = dataUrl
    writeFallback(photos)
  }

  emitChange()
}

export async function removePhoto(key) {
  if (!key) return

  if (!indexedDbAvailable()) {
    const photos = readFallback()
    delete photos[key]
    writeFallback(photos)
    emitChange()
    return
  }

  try {
    const database = await openDatabase()
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).delete(key)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('No se pudo quitar la foto'))
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('No se pudo quitar la foto'))
    })
  } catch {
    const photos = readFallback()
    delete photos[key]
    writeFallback(photos)
  }

  emitChange()
}

export async function exportPhotos() {
  const photos = await getAllPhotos()
  return {
    app: 'lacteos-plus',
    version: 1,
    exportedAt: new Date().toISOString(),
    photos,
  }
}

export async function importPhotos(payload) {
  const photos = payload?.photos
  if (!photos || typeof photos !== 'object' || Array.isArray(photos)) {
    throw new Error('El archivo no tiene el formato de fotos esperado')
  }

  const entries = Object.entries(photos).filter(
    ([key, value]) => typeof key === 'string' && isDataImage(value),
  )

  if (entries.length === 0) {
    throw new Error('El archivo no contiene fotos válidas')
  }

  for (const [key, value] of entries) {
    await setPhoto(key, value)
  }

  return entries.length
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () =>
      reject(new Error('No se pudo leer el archivo seleccionado'))
    reader.readAsDataURL(file)
  })
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () =>
      reject(new Error('El archivo no parece ser una imagen válida'))
    image.src = source
  })
}

/**
 * Convierte una imagen del disco en un data URL JPEG reducido.
 * Se guarda en el navegador, por lo que conviene mantenerla liviana.
 */
export async function compressImageFile(file) {
  if (!file) throw new Error('Selecciona una imagen')
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo seleccionado no es una imagen')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('La imagen supera el límite de 10 MB')
  }

  const original = await readFileAsDataUrl(file)
  const image = await loadImage(original)

  const longestSide = Math.max(image.width, image.height)
  const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')

  if (!context) throw new Error('El navegador no pudo procesar la imagen')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}
