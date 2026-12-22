import { useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { mensajeDeError } from '../api/cliente'
import { iniciarPagoWebpay, irAWebpay } from '../api/pagos'
import { formatearPrecio } from '../utils/formato'

// Una reserva confirmada o finalizada ya se pagó (con Webpay, o la confirmó el administrador)
const ESTADOS_PAGADOS = ['CONFIRMADA', 'FINALIZADA']

// Columna "Pago" de Mis reservas: una reserva pendiente se paga con Webpay.
// MS-Pagos crea la transacción por la estadía más el seguro (si tiene) y el navegador va al formulario
// de Transbank; al terminar, Transbank lo devuelve a /pago/resultado.
// "monto" es lo que se muestra en el botón: el mismo total que calcula MS-Pagos.
function PagoReserva({ reserva, monto = reserva.montoTotal }) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (ESTADOS_PAGADOS.includes(reserva.estado)) {
    return <span className="small text-success">Pagada</span>
  }
  if (reserva.estado !== 'PENDIENTE') {
    return <span className="text-muted">—</span>
  }

  async function pagar() {
    setEnviando(true)
    setError('')
    try {
      irAWebpay(await iniciarPagoWebpay(reserva.id))
    } catch (errorPago) {
      setError(mensajeDeError(errorPago, 'No se pudo iniciar el pago. Intenta nuevamente.'))
      setEnviando(false)
    }
  }

  return (
    <>
      <Button size="sm" variant="success" className="text-nowrap" disabled={enviando} onClick={pagar}
        aria-label={`Pagar ${formatearPrecio(monto)} por la reserva N° ${reserva.id}`}>
        {enviando ? 'Abriendo Webpay…' : `Pagar ${formatearPrecio(monto)}`}
      </Button>
      {error && <Alert variant="danger" className="small py-1 px-2 mt-2 mb-0">{error}</Alert>}
    </>
  )
}

export default PagoReserva