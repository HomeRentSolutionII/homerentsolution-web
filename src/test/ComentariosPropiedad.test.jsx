import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarComentarios, publicarComentario } from '../api/comentarios'
import { listarReservas } from '../api/reservas'
import ComentariosPropiedad from '../components/ComentariosPropiedad'
import { ANFITRION, INQUILINO } from './datosPrueba'

// MS-Comentarios y MS-Reservas simulados
vi.mock('../api/comentarios')
vi.mock('../api/reservas')

const COMENTARIOS = [
  { id: 2, puntuacion: 4, texto: 'Muy buena experiencia', autor: 'Camila R.' },
  { id: 1, puntuacion: 5, texto: 'Excelente ubicación', autor: 'Matías S.' },
]

function mostrar(usuario) {
  render(
    <MemoryRouter>
      <ComentariosPropiedad idPropiedad={1} usuario={usuario} />
    </MemoryRouter>,
  )
}

describe('ComentariosPropiedad', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listarComentarios.mockResolvedValue(COMENTARIOS)
    // por defecto, el inquilino tiene una reserva confirmada de esta propiedad
    listarReservas.mockResolvedValue([{ id: 7, idPropiedad: 1, estado: 'CONFIRMADA' }])
  })

  it('Muestra las reseñas de la propiedad y su promedio', async () => {
    mostrar(null)
    expect(await screen.findByText('Muy buena experiencia')).toBeInTheDocument()
    expect(screen.getByText('Camila R.')).toBeInTheDocument()
    expect(screen.getByText(/4,5 · 2 reseñas/)).toBeInTheDocument()
    expect(listarComentarios).toHaveBeenCalledWith(1)
  })

  it('A un visitante lo invita a iniciar sesión y no muestra el formulario', async () => {
    mostrar(null)
    await screen.findByText('Muy buena experiencia')
    expect(screen.getByRole('link', { name: 'Inicia sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publicar comentario' })).not.toBeInTheDocument()
    expect(listarReservas).not.toHaveBeenCalled()
  })

  it('Un anfitrión no puede publicar', async () => {
    mostrar(ANFITRION)
    await screen.findByText('Muy buena experiencia')
    expect(screen.queryByRole('button', { name: 'Publicar comentario' })).not.toBeInTheDocument()
  })

  it('Un inquilino que no arrendó la propiedad ve el aviso y no el formulario', async () => {
    listarReservas.mockResolvedValue([
      { id: 8, idPropiedad: 1, estado: 'PENDIENTE' },
      { id: 9, idPropiedad: 2, estado: 'CONFIRMADA' },
    ])
    mostrar(INQUILINO)
    expect(await screen.findByText('Podrás dejar tu comentario cuando hayas arrendado esta propiedad.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publicar comentario' })).not.toBeInTheDocument()
  })

  it('No publica sin puntuación', async () => {
    const usuario = userEvent.setup()
    mostrar(INQUILINO)
    await usuario.type(await screen.findByLabelText('Tu comentario'), 'Linda casa')
    await usuario.click(screen.getByRole('button', { name: 'Publicar comentario' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Elige una puntuación y escribe tu comentario.')
    expect(publicarComentario).not.toHaveBeenCalled()
  })

  it('Un inquilino que arrendó publica su reseña y la lista se actualiza', async () => {
    const usuario = userEvent.setup()
    publicarComentario.mockResolvedValue({})
    mostrar(INQUILINO)
    await usuario.selectOptions(await screen.findByLabelText('Tu puntuación'), '5')
    await usuario.type(screen.getByLabelText('Tu comentario'), 'Todo impecable')
    listarComentarios.mockResolvedValue([
      { id: 3, puntuacion: 5, texto: 'Todo impecable', autor: 'Pedro G.' },
      ...COMENTARIOS,
    ])
    await usuario.click(screen.getByRole('button', { name: 'Publicar comentario' }))

    expect(publicarComentario).toHaveBeenCalledWith({ idPropiedad: 1, puntuacion: 5, texto: 'Todo impecable' })
    expect(await screen.findByText('¡Gracias! Tu comentario ya está publicado.')).toBeInTheDocument()
    expect(screen.getByText('Pedro G.')).toBeInTheDocument()
  })

  it('Muestra el error que responde el servicio', async () => {
    const usuario = userEvent.setup()
    publicarComentario.mockRejectedValue({ response: { data: { error: 'Ya publicaste un comentario para esta propiedad' } } })
    mostrar(INQUILINO)
    await usuario.selectOptions(await screen.findByLabelText('Tu puntuación'), '4')
    await usuario.type(screen.getByLabelText('Tu comentario'), 'Otra vez')
    await usuario.click(screen.getByRole('button', { name: 'Publicar comentario' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya publicaste un comentario para esta propiedad')
  })
})