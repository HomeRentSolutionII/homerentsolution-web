// Anfitriones registrados en MS-Anfitriones (solo el administrador).
// El formulario de propiedades los usa para elegir a quién pertenece cada propiedad, y el panel
// de usuarios para verificarlos: MS-Propiedades solo acepta propiedades de anfitriones verificados.
import cliente from './cliente'

function desdeBackend(dto) {
  return { id: dto.idAnfitrion, nombre: dto.nombre, correo: dto.email, verificado: Boolean(dto.verificado) }
}

// GET /api/v1/anfitriones → [{ id, nombre, correo, verificado }]
export async function listarAnfitriones() {
  const respuesta = await cliente.get('/api/v1/anfitriones')
  return respuesta.data.map(desdeBackend)
}

// PUT /api/v1/anfitriones/{id}/verificar: si no estaba verificado lo verifica, y si lo estaba le quita la verificación
export async function cambiarVerificacionAnfitrion(id) {
  const respuesta = await cliente.put(`/api/v1/anfitriones/${id}/verificar`)
  return desdeBackend(respuesta.data)
}