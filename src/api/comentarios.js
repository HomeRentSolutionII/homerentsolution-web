// Comentarios: reseñas de las propiedades, en MS-Comentarios a través del Gateway.
// Leerlas es público; publicar es solo para inquilinos (el autor sale del token, no de aquí).
import cliente from './cliente'

// GET /api/v1/comentarios/propiedad/{id}, de la más nueva a la más antigua
export async function listarComentarios(idPropiedad) {
  const respuesta = await cliente.get(`/api/v1/comentarios/propiedad/${idPropiedad}`)
  return respuesta.data.map((dto) => ({
    id: dto.idComentario,
    puntuacion: dto.puntuacion,
    texto: dto.comentario,
    autor: dto.autor,
  }))
}

// POST /api/v1/comentarios
export async function publicarComentario({ idPropiedad, puntuacion, texto }) {
  const respuesta = await cliente.post('/api/v1/comentarios', {
    idPropiedad,
    puntuacion,
    comentario: texto.trim(),
  })
  return respuesta.data
}