import { useState } from 'react'
import Alert from '../components/ui/Alert.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { getEspecialidadLabel } from '../constants/especialidades.js'
import { MENSAJES } from '../constants/mensajes.js'
import { aceptarOferta, completarTrabajo, iniciarTrabajo, rechazarOferta } from '../services/solicitudesService.js'

const servicioEn = (s) => `${getEspecialidadLabel(s.category).toLowerCase()} en ${s.neighborhoodName}`

// Las cuatro acciones del técnico. Todas piden confirmación porque ninguna se puede deshacer.
const ACCIONES = {
  aceptar: {
    titulo: '¿Aceptar esta solicitud?',
    confirmar: 'Sí, aceptar',
    ejecutar: aceptarOferta,
    exito: MENSAJES.ofertaAceptada,
    texto: (s) =>
      `Vas a aceptar la solicitud de ${servicioEn(s)}. Pasa a ser tu trabajo activo: hasta terminarlo no recibís solicitudes nuevas, y las otras que tenés para revisar vuelven a sus clientes.`,
  },
  rechazar: {
    titulo: '¿Rechazar esta solicitud?',
    confirmar: 'Sí, rechazar',
    variant: 'danger',
    ejecutar: rechazarOferta,
    exito: MENSAJES.ofertaRechazada,
    texto: (s) =>
      `Vas a rechazar la solicitud de ${servicioEn(s)}. El cliente va a elegir a otro técnico y vos no vas a poder volver a recibirla.`,
  },
  iniciar: {
    titulo: '¿Empezaste el trabajo?',
    confirmar: 'Sí, marcar en curso',
    ejecutar: iniciarTrabajo,
    exito: MENSAJES.trabajoIniciado,
    texto: (s) => `Vas a marcar como en curso el trabajo de ${servicioEn(s)}. El cliente lo va a ver en su panel.`,
  },
  completar: {
    titulo: '¿Terminaste el trabajo?',
    confirmar: 'Sí, marcar completado',
    ejecutar: completarTrabajo,
    exito: MENSAJES.trabajoCompletado,
    texto: (s) =>
      `Vas a marcar como completado el trabajo de ${servicioEn(s)}. Después ya no vas a ver la dirección ni el teléfono del cliente.`,
  },
}

// Maneja las acciones del técnico sobre una solicitud: pide confirmación, la envía y muestra el resultado.
// Si falla (por ejemplo, la oferta venció o la tomó otro técnico: 409), muestra el error y llama igual a
// `onCambio({ accion, ok })` para que la lista se actualice.
// Devuelve `pedir(accion, solicitud)`, el diálogo y el aviso, que cada pantalla ubica donde corresponde.
export function useAccionesTecnico(onCambio) {
  const [pendiente, setPendiente] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState(null)

  const accion = pendiente && ACCIONES[pendiente.accion]

  const pedir = (nombre, solicitud) => {
    setResultado(null)
    setPendiente({ accion: nombre, solicitud })
  }

  const confirmar = async () => {
    setEnviando(true)
    let ok = false
    try {
      await accion.ejecutar(pendiente.solicitud.id)
      setResultado({ variant: 'success', texto: accion.exito })
      ok = true
    } catch (err) {
      setResultado({ variant: 'error', texto: err.message })
    } finally {
      setEnviando(false)
      setPendiente(null)
      onCambio({ accion: pendiente.accion, ok })
    }
  }

  const dialogo = (
    <ConfirmDialog
      open={Boolean(pendiente)}
      title={accion?.titulo}
      confirmLabel={accion?.confirmar}
      variant={accion?.variant}
      loading={enviando}
      onConfirm={confirmar}
      onClose={() => setPendiente(null)}
    >
      {pendiente && <p>{accion.texto(pendiente.solicitud)}</p>}
    </ConfirmDialog>
  )

  const aviso = resultado && <Alert variant={resultado.variant}>{resultado.texto}</Alert>

  return { pedir, enviando, dialogo, aviso }
}
