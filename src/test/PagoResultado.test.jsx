import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import PagoResultado from '../pages/PagoResultado'

// La página a la que vuelve el inquilino después del formulario de Webpay
function renderizar(url) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/pago/resultado" element={<PagoResultado />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Resultado del pago con Webpay', () => {
  it('Un pago aprobado avisa que la reserva quedó confirmada', () => {
    renderizar('/pago/resultado?estado=aprobado&reserva=5')

    expect(screen.getByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument()
    expect(screen.getByText(/Tu reserva N° 5 quedó confirmada/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Mis reservas' })).toHaveAttribute('href', '/reservas')
  })

  it('Un pago anulado avisa que la reserva sigue pendiente', () => {
    renderizar('/pago/resultado?estado=anulado&reserva=5')

    expect(screen.getByRole('heading', { name: 'Pago anulado' })).toBeInTheDocument()
    expect(screen.getByText(/reserva N° 5: sigue pendiente/)).toBeInTheDocument()
  })

  it('Un pago rechazado invita a intentarlo de nuevo', () => {
    renderizar('/pago/resultado?estado=rechazado&reserva=5')

    expect(screen.getByRole('heading', { name: 'Pago rechazado' })).toBeInTheDocument()
    expect(screen.getByText(/Puedes intentarlo de nuevo/)).toBeInTheDocument()
  })

  it('Sin un estado conocido muestra el mensaje de error', () => {
    renderizar('/pago/resultado')

    expect(screen.getByRole('heading', { name: 'No se pudo completar el pago' })).toBeInTheDocument()
  })
})