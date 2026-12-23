import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarMisMensajes } from '../api/mensajes'
import RutaProtegida from '../components/RutaProtegida'
import Mensajes from '../pages/Mensajes'
import { ANFITRION } from './datosPrueba'

// MS-Mensajería simulado: las pruebas no necesitan el backend encendido
vi.mock('../api/mensajes')

// Avisos como los entrega src/api/mensajes.js, del más nuevo al más antiguo
const AVISOS = [
  { id: 5, fecha: '2026-12-22', contenido: 'Tu reserva N° 6 está confirmada: del 10-01-2027 al 12-01-2027. ¡Te esperamos!' },
  { id: 2, fecha: '2026-12-18', contenido: 'Tu reserva N° 2 está confirmada: del 21-12-2026 al 24-12-2026. ¡Te esperamos!' },
]

beforeEach(() => {
  vi.clearAllMocks()
})

function renderizar() {
  render(<MemoryRouter><Mensajes /></MemoryRouter>)
}

describe('Mis mensajes', () => {
  it('Muestra los avisos del inquilino con su fecha, del más nuevo al más antiguo', async () => {
    listarMisMensajes.mockResolvedValue(AVISOS)
    renderizar()

    const avisos = await screen.findAllByRole('listitem')
    expect(avisos).toHaveLength(2)
    expect(avisos[0]).toHaveTextContent('22-12-2026')
    expect(avisos[0]).toHaveTextContent('Tu reserva N° 6 está confirmada')
    expect(avisos[1]).toHaveTextContent('18-12-2026')
  })

  it('Si todavía no hay avisos, explica cuándo llegarán', async () => {
    listarMisMensajes.mockResolvedValue([])
    renderizar()

    expect(await screen.findByText(/Todavía no tienes mensajes/)).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('Si MS-Mensajería falla, muestra el error', async () => {
    listarMisMensajes.mockRejectedValue({ response: { status: 500, data: {} } })
    renderizar()

    expect(await screen.findByText('No se pudieron cargar tus mensajes.')).toBeInTheDocument()
  })

  it('Un anfitrión que entra a la página ve el aviso de acceso restringido', () => {
    render(
      <MemoryRouter>
        <RutaProtegida usuario={ANFITRION} roles={['INQUILINO']}><Mensajes /></RutaProtegida>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Acceso restringido' })).toBeInTheDocument()
    expect(listarMisMensajes).not.toHaveBeenCalled()
  })
})