// Seguros de estadía: MS-Seguros a través del Gateway.
// Ver los planes es público; contratar un seguro y ver los propios es solo para inquilinos.
// La cobertura y el precio los calcula MS-Seguros según el plan y las noches de la reserva.
import cliente from './cliente'

// Nombre de cada plan para mostrarlo en pantalla
export const NOMBRES_PLAN = { basico: 'Básico', premium: 'Premium' }

function desdeBackend(dto) {
  return {
    id: dto.idSeguro,
    idReserva: dto.idReserva,
    tipo: dto.tipo,
    nombre: NOMBRES_PLAN[dto.tipo] || dto.tipo,
    cobertura: Math.round(Number(dto.cobertura) || 0),
    noches: dto.noches,
    precio: Math.round(Number(dto.precio) || 0),
  }
}

// GET /api/v1/seguros/planes → [{ tipo, nombre, cobertura, precioNoche }]
export async function listarPlanesSeguro() {
  const respuesta = await cliente.get('/api/v1/seguros/planes')
  return respuesta.data
}

// GET /api/v1/seguros/mis-seguros → los seguros de las reservas del inquilino de la sesión
export async function listarMisSeguros() {
  const respuesta = await cliente.get('/api/v1/seguros/mis-seguros')
  return respuesta.data.map(desdeBackend)
}

// GET /api/v1/seguros/reserva/{id} (administrador) → el seguro de la reserva, o null si no tiene
export async function obtenerSeguroDeReserva(idReserva) {
  const respuesta = await cliente.get(`/api/v1/seguros/reserva/${idReserva}`)
  return respuesta.data.length > 0 ? desdeBackend(respuesta.data[0]) : null
}

// POST /api/v1/seguros
export async function contratarSeguro({ idReserva, tipo }) {
  const respuesta = await cliente.post('/api/v1/seguros', { idReserva, tipo })
  return desdeBackend(respuesta.data)
}