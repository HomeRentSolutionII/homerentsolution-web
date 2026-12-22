// Limpiezas: MS-Limpieza a través del Gateway (solo el administrador).
// MS-Limpieza agenda una limpieza por cada reserva nueva, para su día de salida,
// cuando recibe el evento reserva.creada (o el aviso de respaldo por Feign).
import cliente from './cliente'

// Texto y color (variante de Bootstrap) de cada estado
export const ESTADOS_LIMPIEZA = {
  PENDIENTE: { texto: 'Pendiente', color: 'warning' },
  EN_PROCESO: { texto: 'En proceso', color: 'info' },
  COMPLETADA: { texto: 'Completada', color: 'success' },
  CANCELADA_POR_SISTEMA: { texto: 'Cancelada por el sistema', color: 'secondary' },
  CANCELADA_POR_PERSONAL: { texto: 'Cancelada por el personal', color: 'secondary' },
}

// Botones de cada estado: son las mismas transiciones que permite MS-Limpieza
export const ACCIONES_LIMPIEZA = {
  PENDIENTE: [
    { estado: 'EN_PROCESO', texto: 'Iniciar', variante: 'outline-primary' },
    { estado: 'CANCELADA_POR_PERSONAL', texto: 'Cancelar', variante: 'outline-danger' },
  ],
  EN_PROCESO: [
    { estado: 'COMPLETADA', texto: 'Completar', variante: 'outline-success' },
    { estado: 'CANCELADA_POR_PERSONAL', texto: 'Cancelar', variante: 'outline-danger' },
  ],
}

// "2027-01-20T11:00:00" → "2027-01-20"
function soloFecha(fechaHora) {
  return fechaHora ? fechaHora.slice(0, 10) : ''
}

function desdeBackend(dto) {
  return {
    id: dto.idLimpieza,
    idReserva: dto.idReserva,
    idPropiedad: dto.idPropiedad,
    fechaProgramada: soloFecha(dto.fechaProgramada),
    fechaRealizada: soloFecha(dto.fechaRealizada),
    estado: dto.estadoLimpieza,
    observaciones: dto.observaciones || '',
  }
}

// GET /api/v1/limpiezas → ordenadas por fecha programada, la más próxima primero
export async function listarLimpiezas() {
  const respuesta = await cliente.get('/api/v1/limpiezas')
  return respuesta.data
    .map(desdeBackend)
    .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada) || a.id - b.id)
}

// GET /api/v1/limpiezas/reserva/{id} → la limpieza de la reserva, o null si no tiene
export async function obtenerLimpiezaDeReserva(idReserva) {
  const respuesta = await cliente.get(`/api/v1/limpiezas/reserva/${idReserva}`)
  return respuesta.data.length > 0 ? desdeBackend(respuesta.data[0]) : null
}

// PUT /api/v1/limpiezas/{id}/estado?nuevoEstado=...
export async function cambiarEstadoLimpieza(id, nuevoEstado) {
  const respuesta = await cliente.put(`/api/v1/limpiezas/${id}/estado`, null, { params: { nuevoEstado } })
  return desdeBackend(respuesta.data)
}