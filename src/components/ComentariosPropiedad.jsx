// Reseñas de una propiedad (MS-Comentarios). Cualquier visitante las ve; solo puede publicar
// un inquilino que haya arrendado la propiedad (el backend lo vuelve a revisar al guardar).
import { useEffect, useState } from 'react'
import { Alert, Button, Card, Form } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { mensajeDeError } from '../api/cliente'
import { listarComentarios, publicarComentario } from '../api/comentarios'
import { listarReservas } from '../api/reservas'
import { tieneRol } from '../utils/permisos'
import EstadoCarga from './EstadoCarga'

const MAXIMO_CARACTERES = 500
// Estados de reserva que cuentan como "arrendó la propiedad" (los mismos que en MS-Comentarios)
const ESTADOS_ARRENDADA = ['CONFIRMADA', 'FINALIZADA']

// MS-Comentarios responde los errores como { error: "..." }
function mensajeDelServicio(error) {
  return error.response?.data?.error || mensajeDeError(error)
}

function Estrellas({ puntuacion }) {
  const llenas = Math.min(Math.max(puntuacion, 0), 5)
  return (
    <span className="text-warning" role="img" aria-label={`${llenas} de 5 estrellas`}>
      {'★'.repeat(llenas)}
      {'☆'.repeat(5 - llenas)}
    </span>
  )
}

function ComentariosPropiedad({ idPropiedad, usuario }) {
  const esInquilino = tieneRol(usuario, 'INQUILINO')
  const [carga, setCarga] = useState({ cargando: true, comentarios: [], error: '' })
  const [arrendo, setArrendo] = useState(null) // null mientras se revisa; luego true o false
  const [puntuacion, setPuntuacion] = useState(0)
  const [texto, setTexto] = useState('')
  const [envio, setEnvio] = useState({ enviando: false, error: '', exito: false })

  // Reseñas de la propiedad
  useEffect(() => {
    let vigente = true
    listarComentarios(idPropiedad)
      .then((comentarios) => {
        if (vigente) setCarga({ cargando: false, comentarios, error: '' })
      })
      .catch((error) => {
        if (vigente) setCarga({ cargando: false, comentarios: [], error: mensajeDeError(error) })
      })
    return () => {
      vigente = false
    }
  }, [idPropiedad])

  // ¿El inquilino arrendó esta propiedad? (MS-Reservas le devuelve solo sus reservas)
  useEffect(() => {
    if (!esInquilino) return
    let vigente = true
    listarReservas()
      .then((reservas) => {
        if (vigente) {
          setArrendo(reservas.some((reserva) =>
            Number(reserva.idPropiedad) === Number(idPropiedad) && ESTADOS_ARRENDADA.includes(reserva.estado)))
        }
      })
      .catch(() => {
        if (vigente) setArrendo(false)
      })
    return () => {
      vigente = false
    }
  }, [esInquilino, idPropiedad])

  async function enviar(evento) {
    evento.preventDefault()
    if (puntuacion === 0 || texto.trim() === '') {
      setEnvio({ enviando: false, error: 'Elige una puntuación y escribe tu comentario.', exito: false })
      return
    }
    setEnvio({ enviando: true, error: '', exito: false })
    try {
      await publicarComentario({ idPropiedad, puntuacion, texto })
      const comentarios = await listarComentarios(idPropiedad)
      setCarga({ cargando: false, comentarios, error: '' })
      setPuntuacion(0)
      setTexto('')
      setEnvio({ enviando: false, error: '', exito: true })
    } catch (error) {
      setEnvio({ enviando: false, error: mensajeDelServicio(error), exito: false })
    }
  }

  const { comentarios } = carga
  const promedio = comentarios.length
    ? comentarios.reduce((suma, comentario) => suma + comentario.puntuacion, 0) / comentarios.length
    : 0

  return (
    <section className="mt-4" aria-labelledby="titulo-comentarios">
      <h2 id="titulo-comentarios" className="fs-5 fw-bold">
        Comentarios
        {comentarios.length > 0 && (
          <span className="fw-normal text-muted ms-2">
            ★ {promedio.toFixed(1).replace('.', ',')} · {comentarios.length} {comentarios.length === 1 ? 'reseña' : 'reseñas'}
          </span>
        )}
      </h2>

      <EstadoCarga cargando={carga.cargando} error={carga.error}>
        {comentarios.length === 0 ? (
          <p className="text-muted">Esta propiedad todavía no tiene comentarios.</p>
        ) : (
          <ul className="list-unstyled">
            {comentarios.map((comentario) => (
              <li key={comentario.id} className="border-bottom py-3">
                <div className="d-flex justify-content-between">
                  <strong>{comentario.autor}</strong>
                  <Estrellas puntuacion={comentario.puntuacion} />
                </div>
                <p className="mb-0">{comentario.texto}</p>
              </li>
            ))}
          </ul>
        )}
      </EstadoCarga>

      {!usuario && (
        <p className="text-muted">
          <Link to="/login">Inicia sesión</Link> como inquilino para dejar tu comentario.
        </p>
      )}

      {esInquilino && arrendo === false && (
        <p className="text-muted">Podrás dejar tu comentario cuando hayas arrendado esta propiedad.</p>
      )}

      {esInquilino && arrendo && (
        <Card className="shadow-sm mt-3">
          <Card.Body>
            <Form onSubmit={enviar} noValidate>
              <Form.Group className="mb-3" controlId="puntuacion">
                <Form.Label>Tu puntuación</Form.Label>
                <Form.Select value={puntuacion} onChange={(evento) => setPuntuacion(Number(evento.target.value))}>
                  <option value={0}>Elige de 1 a 5 estrellas</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3" controlId="comentario">
                <Form.Label>Tu comentario</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  maxLength={MAXIMO_CARACTERES}
                  value={texto}
                  onChange={(evento) => setTexto(evento.target.value)}
                />
                <Form.Text muted>{texto.length}/{MAXIMO_CARACTERES} caracteres</Form.Text>
              </Form.Group>
              {envio.error && <Alert variant="danger" className="py-2">{envio.error}</Alert>}
              {envio.exito && <Alert variant="success" className="py-2">¡Gracias! Tu comentario ya está publicado.</Alert>}
              <Button type="submit" variant="primary" disabled={envio.enviando}>
                {envio.enviando ? 'Publicando…' : 'Publicar comentario'}
              </Button>
            </Form>
          </Card.Body>
        </Card>
      )}
    </section>
  )
}

export default ComentariosPropiedad