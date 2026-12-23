// Perfiles de inquilino de MS-Inquilinos (solo el administrador).
// El panel de usuarios los usa para bloquear o desbloquear a un inquilino: uno bloqueado no puede hacer reservas.
import cliente from './cliente'

function desdeBackend(dto) {
  return { id: dto.idInquilino, nombre: dto.nombre, correo: dto.email, bloqueado: Boolean(dto.bloqueado) }
}

// GET /api/v1/inquilinos → [{ id, nombre, correo, bloqueado }]
export async function listarInquilinos() {
  const respuesta = await cliente.get('/api/v1/inquilinos')
  return respuesta.data.map(desdeBackend)
}

// PUT /api/v1/inquilinos/{id}/bloquear: si estaba activo lo bloquea y si estaba bloqueado lo desbloquea
export async function cambiarBloqueoInquilino(id) {
  const respuesta = await cliente.put(`/api/v1/inquilinos/${id}/bloquear`)
  return desdeBackend(respuesta.data)
}