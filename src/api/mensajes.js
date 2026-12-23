// Mis mensajes: avisos que recibe el inquilino, por ejemplo la confirmación de una reserva
// después de pagarla. Los guarda MS-Mensajería y solo los ve el inquilino de la sesión.
import cliente from './cliente'

// GET /api/v1/mensajes/mis-mensajes → [{ id, fecha: 'AAAA-MM-DD', contenido }], del más nuevo al más antiguo
export async function listarMisMensajes() {
  const respuesta = await cliente.get('/api/v1/mensajes/mis-mensajes')
  return respuesta.data.map((dto) => ({
    id: dto.idMensaje,
    fecha: String(dto.fecha || '').slice(0, 10),
    contenido: dto.contenido,
  }))
}