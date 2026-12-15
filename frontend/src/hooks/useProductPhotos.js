import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAllPhotos,
  removePhoto,
  setPhoto,
  subscribePhotos,
} from '../utils/productPhotos'
import { getErrorMessage } from '../services/api'

/**
 * Mantiene en memoria las fotos guardadas en este navegador y se actualiza
 * cuando otra vista (por ejemplo, el catálogo del cliente) las modifica.
 */
export function useProductPhotos() {
  const [photos, setPhotos] = useState({})
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const activeRef = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const stored = await getAllPhotos()
      if (activeRef.current) {
        setPhotos(stored)
        setError('')
      }
      return stored
    } catch (storageError) {
      if (activeRef.current) {
        setError(getErrorMessage(storageError, 'No se pudieron leer las fotos'))
      }
      return {}
    } finally {
      if (activeRef.current) setReady(true)
    }
  }, [])

  useEffect(() => {
    activeRef.current = true
    refresh()
    const unsubscribe = subscribePhotos(() => {
      refresh()
    })
    return () => {
      activeRef.current = false
      unsubscribe()
    }
  }, [refresh])

  const save = useCallback(
    async (key, dataUrl) => {
      await setPhoto(key, dataUrl)
      await refresh()
    },
    [refresh],
  )

  const remove = useCallback(
    async (key) => {
      await removePhoto(key)
      await refresh()
    },
    [refresh],
  )

  return { photos, ready, error, refresh, save, remove }
}
