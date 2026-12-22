import { Alert, Button, Container } from 'react-bootstrap'
import { Link, useSearchParams } from 'react-router-dom'

// Mensaje de cada resultado que envía MS-Pagos al volver de Webpay
const RESULTADOS = {
  aprobado: {
    titulo: '¡Pago aprobado!',
    variante: 'success',
    texto: (reserva) => `Tu reserva ${reserva} quedó confirmada. Te enviamos la confirmación por mensaje.`,
  },
  rechazado: {
    titulo: 'Pago rechazado',
    variante: 'danger',
    texto: (reserva) => `Webpay no aprobó el pago de tu reserva ${reserva}. Puedes intentarlo de nuevo desde Mis reservas.`,
  },
  anulado: {
    titulo: 'Pago anulado',
    variante: 'warning',
    texto: (reserva) => `No se completó el pago de tu reserva ${reserva}: sigue pendiente y puedes pagarla desde Mis reservas.`,
  },
  error: {
    titulo: 'No se pudo completar el pago',
    variante: 'danger',
    texto: () => 'Hubo un problema al confirmar el pago con Webpay. Revisa tus reservas o intenta nuevamente.',
  },
}

// Página a la que MS-Pagos redirige después del formulario de Webpay:
// /pago/resultado?estado=aprobado|rechazado|anulado|error&reserva=N
function PagoResultado() {
  const [parametros] = useSearchParams()
  const resultado = RESULTADOS[parametros.get('estado')] || RESULTADOS.error
  const reserva = parametros.get('reserva') ? `N° ${parametros.get('reserva')}` : ''

  return (
    <Container className="py-5" style={{ maxWidth: '40rem' }}>
      <h1 className="titulo">{resultado.titulo}</h1>
      <Alert variant={resultado.variante}>{resultado.texto(reserva)}</Alert>
      <Button as={Link} to="/reservas" variant="dark">Ir a Mis reservas</Button>
    </Container>
  )
}

export default PagoResultado