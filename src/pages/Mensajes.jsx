import { useEffect, useState } from 'react'
import { Card, Container } from 'react-bootstrap'
import { mensajeDeError } from '../api/cliente'
import { listarMisMensajes } from '../api/mensajes'
import EstadoCarga from '../components/EstadoCarga'
import { formatearFecha } from '../utils/formato'

// Mis mensajes (solo inquilinos): los avisos de MS-Mensajería, por ejemplo la confirmación
// que envía MS-Reservas cuando una reserva se paga con Webpay.
function Mensajes() {
  const [mensajes, setMensajes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    listarMisMensajes()
      .then(setMensajes)
      .catch((errorCarga) => setError(mensajeDeError(errorCarga, 'No se pudieron cargar tus mensajes.')))
      .finally(() => setCargando(false))
  }, [])

  return (
    <Container className="py-5">
      <h1 className="titulo">Mis mensajes</h1>
      <p className="text-muted">Los avisos de tus reservas, del más nuevo al más antiguo.</p>

      <EstadoCarga cargando={cargando} error={error}>
        {mensajes.length === 0 ? (
          <p>Todavía no tienes mensajes. Cuando pagues una reserva, aquí llegará su confirmación.</p>
        ) : (
          <ul className="list-unstyled d-grid gap-3 mb-0">
            {mensajes.map((mensaje) => (
              <li key={mensaje.id}>
                <Card>
                  <Card.Body>
                    <Card.Subtitle className="text-muted small mb-2">{formatearFecha(mensaje.fecha)}</Card.Subtitle>
                    <Card.Text className="mb-0">{mensaje.contenido}</Card.Text>
                  </Card.Body>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </EstadoCarga>
    </Container>
  )
}

export default Mensajes