import { useEffect, useState } from 'react'
import { Alert, Form, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { mensajeDeError } from '../../api/cliente'
import { ESTADOS_PAGO, listarPagos } from '../../api/pagos'
import { listarPropiedades } from '../../api/propiedades'
import EstadoCarga from '../../components/EstadoCarga'
import EtiquetaEstado from '../../components/EtiquetaEstado'
import { formatearFecha, formatearPrecio } from '../../utils/formato'

// Pagos de MS-Pagos: se crean solos con cada reserva y se pagan con Webpay (ambiente de prueba).
// Si una reserva pagada se cancela, el pago guarda el reembolso que corresponde.
function AdminPagos() {
  const [datos, setDatos] = useState({ cargando: true, error: '', pagos: [], propiedades: {} })
  const [estado, setEstado] = useState('') // filtro por estado ('' = todos)

  useEffect(() => {
    Promise.all([listarPagos(), listarPropiedades()])
      .then(([pagos, propiedades]) => {
        const porId = Object.fromEntries(propiedades.map((propiedad) => [propiedad.id, propiedad]))
        setDatos({ cargando: false, error: '', pagos, propiedades: porId })
      })
      .catch((error) => setDatos({ cargando: false, error: mensajeDeError(error), pagos: [], propiedades: {} }))
  }, [])

  const resultado = datos.pagos.filter((pago) => !estado || pago.estado === estado)
  const recaudado = datos.pagos
    .filter((pago) => pago.estado === 'PAGADO')
    .reduce((suma, pago) => suma + pago.montoPagado, 0)

  return (
    <section>
      <h1 className="titulo">Pagos</h1>
      <p className="text-muted">
        {resultado.length} de {datos.pagos.length} pagos. Recaudado: {formatearPrecio(recaudado)}.
      </p>

      <Form.Group className="mb-3" controlId="filtro-estado-pago" style={{ maxWidth: '16rem' }}>
        <Form.Label>Estado</Form.Label>
        <Form.Select value={estado} onChange={(evento) => setEstado(evento.target.value)}>
          <option value="">Todos</option>
          {Object.entries(ESTADOS_PAGO).map(([valor, { texto }]) => (
            <option key={valor} value={valor}>{texto}</option>
          ))}
        </Form.Select>
      </Form.Group>

      <EstadoCarga cargando={datos.cargando} error={datos.error}>
        {resultado.length === 0 ? (
          <Alert variant="info">No hay pagos para mostrar.</Alert>
        ) : (
          <Table responsive hover className="align-middle">
            <thead>
              <tr>
                <th>N°</th>
                <th>Reserva</th>
                <th>Propiedad</th>
                <th className="text-end">Monto</th>
                <th className="text-center">Estado</th>
                <th>Pagado el</th>
                <th>Tarjeta</th>
                <th>Autorización</th>
                <th className="text-end">Reembolso</th>
              </tr>
            </thead>
            <tbody>
              {resultado.map((pago) => (
                <tr key={pago.id}>
                  <td>{pago.id}</td>
                  <td><Link to={`/admin/reservas/${pago.idReserva}`}>N° {pago.idReserva}</Link></td>
                  <td>{datos.propiedades[pago.idPropiedad]?.nombre || `Propiedad ${pago.idPropiedad}`}</td>
                  <td className="text-end">
                    <span className="fw-bold">{formatearPrecio(pago.montoTotal)}</span>
                    {pago.montoSeguro > 0 && <><br /><span className="small text-muted text-nowrap">incluye seguro {formatearPrecio(pago.montoSeguro)}</span></>}
                  </td>
                  <td className="text-center"><EtiquetaEstado estado={pago.estado} estados={ESTADOS_PAGO} /></td>
                  <td className="text-nowrap">{pago.fechaPago ? formatearFecha(pago.fechaPago) : '—'}</td>
                  <td className="text-nowrap">{pago.ultimosDigitos ? `•••• ${pago.ultimosDigitos}` : '—'}</td>
                  <td>{pago.codigoAutorizacion || '—'}</td>
                  <td className="text-end">{pago.montoReembolso > 0 ? formatearPrecio(pago.montoReembolso) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </EstadoCarga>
    </section>
  )
}

export default AdminPagos