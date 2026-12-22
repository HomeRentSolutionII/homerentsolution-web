import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { mensajeDeError } from '../api/cliente'
import { contratarSeguro } from '../api/seguros'
import { calcularNoches, formatearPrecio } from '../utils/formato'

// Solo se aseguran reservas pendientes: el seguro se paga junto con la reserva (MS-Seguros aplica la misma regla)
const ESTADOS_ASEGURABLES = ['PENDIENTE']

// Columna "Seguro" de Mis reservas: muestra el seguro contratado o permite agregar uno.
// El precio que se muestra es el mismo que calcula MS-Seguros: noches × precio por noche del plan.
function SeguroReserva({ reserva, seguro, planes, onContratado }) {
  const [abierto, setAbierto] = useState(false)
  const [tipo, setTipo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (seguro) {
    return (
      <span className="small">
        <strong>{seguro.nombre}</strong> · {formatearPrecio(seguro.precio)}
        <br />
        <span className="text-muted">Cubre hasta {formatearPrecio(seguro.cobertura)}</span>
      </span>
    )
  }

  if (!ESTADOS_ASEGURABLES.includes(reserva.estado) || planes.length === 0) {
    return <span className="text-muted">—</span>
  }

  const noches = calcularNoches(reserva.llegada, reserva.salida)

  function cerrar() {
    setAbierto(false)
    setTipo('')
    setError('')
  }

  async function contratar() {
    setEnviando(true)
    setError('')
    try {
      const nuevo = await contratarSeguro({ idReserva: reserva.id, tipo })
      onContratado(nuevo)
      cerrar()
    } catch (falla) {
      setError(mensajeDeError(falla, 'No se pudo contratar el seguro.'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline-primary"
        onClick={() => setAbierto(true)}
        aria-label={`Agregar seguro a la reserva N° ${reserva.id}`}
      >
        Agregar seguro
      </Button>

      <Modal show={abierto} onHide={cerrar} centered>
        <Modal.Header closeButton>
          <Modal.Title as="h2" className="fs-5">Seguro para la reserva N° {reserva.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="small text-muted">Cubre daños en la propiedad durante tu estadía de {noches} noches.</p>
          <Form>
            {planes.map((plan) => (
              <Form.Check
                key={plan.tipo}
                type="radio"
                id={`plan-${reserva.id}-${plan.tipo}`}
                name={`plan-${reserva.id}`}
                className="mb-2"
                checked={tipo === plan.tipo}
                onChange={() => setTipo(plan.tipo)}
                label={`${plan.nombre}: cubre hasta ${formatearPrecio(plan.cobertura)} · ${formatearPrecio(plan.precioNoche)} por noche`}
              />
            ))}
          </Form>
          {tipo && (
            <p className="fw-bold mb-0">
              Total del seguro: {formatearPrecio(noches * planes.find((plan) => plan.tipo === tipo).precioNoche)}
            </p>
          )}
          {error && <Alert variant="danger" className="mt-3 mb-0">{error}</Alert>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-dark" onClick={cerrar}>Cancelar</Button>
          <Button variant="primary" onClick={contratar} disabled={!tipo || enviando}>
            {enviando ? 'Contratando...' : 'Contratar seguro'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default SeguroReserva