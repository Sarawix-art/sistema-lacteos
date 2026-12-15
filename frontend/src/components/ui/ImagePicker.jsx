import { useRef, useState } from 'react'
import {
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react'
import Button from './Button'
import { compressImageFile } from '../../utils/productPhotos'
import { getErrorMessage } from '../../services/api'

export default function ImagePicker({
  id = 'image-picker',
  value = '',
  onChange,
  label = 'Foto de referencia',
  hint = 'JPG, PNG o WEBP · la imagen se optimiza automáticamente',
  disabled = false,
  compact = false,
}) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const handleFile = async (file) => {
    if (!file || disabled || busy) return
    setError('')
    setBusy(true)
    try {
      const dataUrl = await compressImageFile(file)
      await onChange?.(dataUrl)
    } catch (fileError) {
      setError(getErrorMessage(fileError, 'No se pudo procesar la imagen'))
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const handleRemove = async () => {
    if (disabled || busy) return
    setError('')
    setBusy(true)
    try {
      await onChange?.(null)
    } catch (removeError) {
      setError(getErrorMessage(removeError, 'No se pudo quitar la foto'))
    } finally {
      setBusy(false)
    }
  }

  const openFileDialog = () => {
    if (disabled || busy) return
    inputRef.current?.click()
  }

  return (
    <div className={`image-picker ${compact ? 'image-picker-compact' : ''}`.trim()}>
      <button
        type="button"
        className={`image-picker-preview ${dragging ? 'is-dragging' : ''} ${
          value ? 'has-image' : ''
        }`.trim()}
        onClick={openFileDialog}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled && !busy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          handleFile(event.dataTransfer.files?.[0])
        }}
        disabled={disabled || busy}
        aria-label={value ? 'Cambiar foto de referencia' : 'Subir foto de referencia'}
      >
        {value ? (
          <img src={value} alt={label} />
        ) : (
          <span className="image-picker-placeholder">
            <ImagePlus />
            <strong>{label}</strong>
            <span>{hint}</span>
          </span>
        )}
        {busy && (
          <span className="image-picker-busy">
            <Loader2 />
            Procesando...
          </span>
        )}
      </button>

      <div className="image-picker-actions">
        <Button
          variant="soft"
          size="sm"
          onClick={openFileDialog}
          disabled={disabled || busy}
        >
          {value ? <RefreshCw /> : <Upload />}
          {value ? 'Cambiar foto' : 'Subir foto'}
        </Button>
        {value && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRemove}
            disabled={disabled || busy}
          >
            <Trash2 />
            Quitar
          </Button>
        )}
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
