import { useEffect, useState } from 'react'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { mensajeDeError } from '../../api/cliente'
import { ACCIONES_LIMPIEZA, ESTADOS_LIMPIEZA, cambiarEstadoLimpieza, listarLimpiezas } from '../../api/limpiezas'
import { listarPropiedades } from '../../api/propiedades'
import EstadoCarga from '../../components/EstadoCarga'
import EtiquetaEstado from '../../components/EtiquetaEstado'
import { formatearFecha } from '../../utils/formato'

// Limpiezas de MS-Limpieza: se agendan solas al crear una reserva, para su día de salida.
// El administrador las avanza: Pendiente → En proceso → Completada, o las cancela.
function AdminLimpiezas() {
  const [datos, setDatos] = useState({ cargando: true, error: '', limpiezas: [], propiedades: {} })
  const [estado, setEstado] = useState('') // filtro por estado ('' = todas)
  const [enCurso, setEnCurso] = useState(null) // id de la limpieza que se está actualizando
  const [errorAccion, setErrorAccion] = useState('')

  useEffect(() => {
    Promise.all([listarLimpiezas(), listarPropiedades()])
      .then(([limpiezas, propiedades]) => {
        const porId = Object.fromEntries(propiedades.map((propiedad) => [propiedad.id, propiedad]))
        setDatos({ cargando: false, error: '', limpiezas, propiedades: porId })
      })
      .catch((error) => setDatos({ cargando: false, error: mensajeDeError(error), limpiezas: [], propiedades: {} }))
  }, [])

  async function cambiarEstado(limpieza, nuevoEstado) {
    setEnCurso(limpieza.id)
    setErrorAccion('')
    try {
      const actualizada = await cambiarEstadoLimpieza(limpieza.id, nuevoEstado)
      setDatos((anteriores) => ({
        ...anteriores,
        limpiezas: anteriores.limpiezas.map((actual) => (actual.id === actualizada.id ? actualizada : actual)),
      }))
    } catch (error) {
      setErrorAccion(mensajeDeError(error, 'No se pudo cambiar el estado de la limpieza.'))
    } finally {
      setEnCurso(null)
    }
  }

  const resultado = datos.limpiezas.filter((limpieza) => !estado || limpieza.estado === estado)

  return (
    <section>
      <h1 className="titulo">Limpiezas</h1>
      <p className="text-muted">
        {resultado.length} de {datos.limpiezas.length} limpiezas. Se agendan solas para el día de salida de cada reserva.
      </p>

      <Form.Group className="mb-3" controlId="filtro-estado-limpieza" style={{ maxWidth: '16rem' }}>
        <Form.Label>Estado</Form.Label>
        <Form.Select value={estado} onChange={(evento) => setEstado(evento.target.value)}>
          <option value="">Todas</option>
          {Object.entries(ESTADOS_LIMPIEZA).map(([valor, { texto }]) => (
            <option key={valor} value={valor}>{texto}</option>
          ))}
        </Form.Select>
      </Form.Group>

      {errorAccion && <Alert variant="danger" dismissible onClose={() => setErrorAccion('')}>{errorAccion}</Alert>}

      <EstadoCarga cargando={datos.cargando} error={datos.error}>
        {resultado.length === 0 ? (
          <Alert variant="info">No hay limpiezas para mostrar.</Alert>
        ) : (
          <Table responsive hover className="align-middle">
            <thead>
              <tr>
                <th>N°</th>
                <th>Propiedad</th>
                <th>Reserva</th>
                <th>Programada</th>
                <th className="text-center">Estado</th>
                <th>Realizada</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {resultado.map((limpieza) => (
                <tr key={limpieza.id}>
                  <td>{limpieza.id}</td>
                  <td>{datos.propiedades[limpieza.idPropiedad]?.nombre || `Propiedad ${limpieza.idPropiedad}`}</td>
                  <td><Link to={`/admin/reservas/${limpieza.idReserva}`}>N° {limpieza.idReserva}</Link></td>
                  <td className="text-nowrap">{formatearFecha(limpieza.fechaProgramada)}</td>
                  <td className="text-center"><EtiquetaEstado estado={limpieza.estado} estados={ESTADOS_LIMPIEZA} /></td>
                  <td className="text-nowrap">{limpieza.fechaRealizada ? formatearFecha(limpieza.fechaRealizada) : '—'}</td>
                  <td className="text-center text-nowrap">
                    {(ACCIONES_LIMPIEZA[limpieza.estado] || []).map((accion) => (
                      <Button
                        key={accion.estado}
                        size="sm"
                        variant={accion.variante}
                        className="me-1"
                        disabled={enCurso === limpieza.id}
                        onClick={() => cambiarEstado(limpieza, accion.estado)}
                        aria-label={`${accion.texto} la limpieza ${limpieza.id}`}
                      >
                        {accion.texto}
                      </Button>
                    ))}
                    {!ACCIONES_LIMPIEZA[limpieza.estado] && <span className="text-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </EstadoCarga>
    </section>
  )
}

export default AdminLimpiezas