import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../services/api'

/**
 * Ejecuta una carga asíncrona y expone estado de carga/error y recarga manual.
 * El loader debe devolver una promesa. Se vuelve a ejecutar cuando cambian
 * los valores de `deps`.
 */
export function useApiResource(loader, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const load = useCallback(async (options = {}) => {
    const { silent = false } = options
    if (!silent) setLoading(true)
    setError('')
    try {
      const result = await loaderRef.current()
      setData(result)
      return result
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      return null
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.resolve(loaderRef.current())
      .then((result) => {
        if (active) setData(result)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return {
    data,
    setData,
    loading,
    error,
    reload: load,
  }
}
