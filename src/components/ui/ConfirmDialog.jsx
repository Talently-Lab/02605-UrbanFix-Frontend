import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Modal from './Modal.jsx'

// Pide confirmación antes de una acción que no se puede deshacer (cancelar, aceptar un trabajo).
// Si la acción falla, el error se muestra adentro del diálogo, que queda abierto.
export default function ConfirmDialog({
  open,
  title,
  confirmLabel,
  cancelLabel = 'Volver',
  variant = 'primary',
  loading = false,
  // Para pedir algo antes de confirmar (por ejemplo, tildar "Entiendo que…").
  confirmDisabled = false,
  error = '',
  onConfirm,
  onClose,
  children,
}) {
  // Mientras se envía no se puede cerrar: así no queda una acción a medias sin respuesta visible.
  const cerrar = () => !loading && onClose()

  return (
    <Modal
      open={open}
      title={title}
      onClose={cerrar}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={cerrar} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={variant} onClick={onConfirm} loading={loading} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {error && <Alert variant="error">{error}</Alert>}
        {children}
      </div>
    </Modal>
  )
}
