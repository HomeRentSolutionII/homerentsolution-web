import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { iniciarPagoWebpay, irAWebpay } from '../api/pagos'
import { listarPropiedades } from '../api/propiedades'
import { crearReserva, listarReservas } from '../api/reservas'
import { contratarSeguro, listarMisSeguros, listarPlanesSeguro } from '../api/seguros'
import Reservas from '../pages/Reservas'
import { INQUILINO, PROPIEDADES, RESERVAS } from './datosPrueba'

// MS-Reservas y MS-Propiedades simulados
vi.mock('../api/reservas', async (importOriginal) => ({
  ...(await importOriginal()), // se mantiene ESTADOS_RESERVA
  crearReserva: vi.fn(),
  listarReservas: vi.fn(),
}))
vi.mock('../api/propiedades')

// MS-Seguros simulado: la reserva 2 ya tiene un seguro Premium y la 1 no tiene
vi.mock('../api/seguros', async (importOriginal) => ({
  ...(await importOriginal()), // se mantiene NOMBRES_PLAN
  listarMisSeguros: vi.fn(),
  listarPlanesSeguro: vi.fn(),
  contratarSeguro: vi.fn(),
}))
// MS-Pagos simulado: en vez de ir a Webpay, se revisa con qué datos se iría
vi.mock('../api/pagos', async (importOriginal) => ({
  ...(await importOriginal()), // se mantiene ESTADOS_PAGO
  iniciarPagoWebpay: vi.fn(),
  irAWebpay: vi.fn(),
}))

const PLANES = [
  { tipo: 'basico', nombre: 'Básico', cobertura: 500000, precioNoche: 3000 },
  { tipo: 'premium', nombre: 'Premium', cobertura: 1500000, precioNoche: 7000 },
]
const SEGURO_RESERVA_2 = { id: 5, idReserva: 2, tipo: 'premium', nombre: 'Premium', cobertura: 1500000, noches: 3, precio: 21000 }

// Estadías del carrito, con el precio que calculó MS-Precios
const carrito = [
  { id: 1, propiedadId: 4, nombre: 'Loft céntrico', ubicacion: 'Providencia, Santiago', imagen: '', precio: 54000,
    llegada: '2026-12-02', salida: '2026-12-04', noches: 2, subtotal: 108000, temporada: 'Alta', total: 162000 },
  { id: 2, propiedadId: 6, nombre: 'Cabaña frente al lago', ubicacion: 'Puerto Varas, Los Lagos', imagen: '',
    precio: 79000, llegada: '2027-07-10', salida: '2027-07-13', noches: 3, subtotal: 237000, temporada: 'Baja',
    total: 189600 },
]

function renderizar(props) {
  render(
    <MemoryRouter>
      <Reservas reservas={[]} usuario={null} onQuitar={vi.fn()} onConfirmar={vi.fn()} {...props} />
    </MemoryRouter>,
  )
}

describe('Página Mis reservas', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listarReservas.mockResolvedValue(RESERVAS)
    listarPropiedades.mockResolvedValue(PROPIEDADES)
    crearReserva.mockResolvedValue({ id: 10, estado: 'PENDIENTE' })
    listarMisSeguros.mockResolvedValue([SEGURO_RESERVA_2])
    listarPlanesSeguro.mockResolvedValue(PLANES)
  })

  it('Sin estadías muestra un aviso en lugar de la tabla', () => {
    renderizar()
    expect(screen.getByText('No tienes estadías por confirmar.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('Lista las estadías y suma el subtotal y el total con la temporada', () => {
    renderizar({ reservas: carrito })

    expect(screen.getAllByRole('row')).toHaveLength(3) // encabezado + 2 estadías
    expect(screen.getByText('Subtotal (2 propiedades)')).toBeInTheDocument()
    expect(screen.getByText('$345.000')).toBeInTheDocument() // 108.000 + 237.000
    expect(screen.getByText('+$6.600')).toBeInTheDocument() // alta sube, baja descuenta
    expect(screen.getByText('$351.600')).toBeInTheDocument() // 162.000 + 189.600
  })

  it('Al pulsar Quitar llama a onQuitar con el id de esa estadía', async () => {
    const usuario = userEvent.setup()
    const onQuitar = vi.fn()
    renderizar({ reservas: carrito, onQuitar })

    await usuario.click(screen.getByRole('button', { name: 'Quitar Cabaña frente al lago' }))

    expect(onQuitar).toHaveBeenCalledWith(2)
  })

  it('Sin sesión, el botón Confirmar lleva a iniciar sesión y no se ven reservas del backend', () => {
    renderizar({ reservas: carrito })

    expect(screen.getByText('Necesitas iniciar sesión para confirmar.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar reserva' })).toHaveAttribute('href', '/login')
    expect(listarReservas).not.toHaveBeenCalled()
  })

  it('El inquilino ve sus reservas realizadas, con el nombre de la propiedad, el estado y el total con su seguro', async () => {
    renderizar({ usuario: INQUILINO })

    const historial = await screen.findByText('Casa familiar en barrio residencial')
    const fila = historial.closest('tr')
    expect(within(fila).getByText('Confirmada')).toBeInTheDocument()
    expect(within(fila).getByText('$435.000')).toBeInTheDocument() // $414.000 de estadía + $21.000 de seguro
    expect(within(fila).getByText('incluye seguro $21.000')).toBeInTheDocument()
    // El seguro va a la izquierda del pago
    const encabezados = screen.getAllByRole('columnheader').map((celda) => celda.textContent)
    expect(encabezados.indexOf('Seguro')).toBe(encabezados.indexOf('Pago') - 1)
  })

  it('Una reserva pendiente se puede pagar por su total y una confirmada aparece pagada', async () => {
    renderizar({ usuario: INQUILINO })

    const confirmada = (await screen.findByText('Casa familiar en barrio residencial')).closest('tr')
    expect(within(confirmada).getByText('Pagada')).toBeInTheDocument()
    expect(within(confirmada).queryByRole('button', { name: /^Pagar/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pagar $108.800 por la reserva N° 1' })).toHaveTextContent('Pagar $108.800')
  })

  it('Pagar pide la transacción a MS-Pagos y lleva el navegador a Webpay', async () => {
    const usuario = userEvent.setup()
    const transaccion = { url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction', token: 'token-123' }
    iniciarPagoWebpay.mockResolvedValue(transaccion)
    renderizar({ usuario: INQUILINO })

    await usuario.click(await screen.findByRole('button', { name: 'Pagar $108.800 por la reserva N° 1' }))

    expect(iniciarPagoWebpay).toHaveBeenCalledWith(1) // solo la reserva: el monto lo fija MS-Pagos
    expect(irAWebpay).toHaveBeenCalledWith(transaccion)
    expect(screen.getByRole('button', { name: 'Pagar $108.800 por la reserva N° 1' })).toHaveTextContent('Abriendo Webpay…')
  })

  it('Si MS-Pagos no puede iniciar el pago, muestra el motivo y permite reintentar', async () => {
    const usuario = userEvent.setup()
    iniciarPagoWebpay.mockRejectedValue({ response: { data: { mensaje: 'La reserva venció su plazo de pago' } } })
    renderizar({ usuario: INQUILINO })

    await usuario.click(await screen.findByRole('button', { name: 'Pagar $108.800 por la reserva N° 1' }))

    expect(await screen.findByText('La reserva venció su plazo de pago')).toBeInTheDocument()
    expect(irAWebpay).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Pagar $108.800 por la reserva N° 1' })).toBeEnabled()
  })

  it('Muestra el seguro contratado y ofrece agregar uno a las reservas que no tienen', async () => {
    renderizar({ usuario: INQUILINO })

    const conSeguro = (await screen.findByText('Casa familiar en barrio residencial')).closest('tr')
    expect(within(conSeguro).getByText('Premium')).toBeInTheDocument()
    expect(within(conSeguro).getByText('Cubre hasta $1.500.000')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar seguro a la reserva N° 1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar seguro a la reserva N° 2' })).not.toBeInTheDocument()
  })

  it('Contratar un seguro muestra el total por noches, lo envía a MS-Seguros y lo deja en la reserva', async () => {
    const usuario = userEvent.setup()
    contratarSeguro.mockResolvedValue({ id: 6, idReserva: 1, tipo: 'basico', nombre: 'Básico', cobertura: 500000, noches: 2, precio: 6000 })
    renderizar({ usuario: INQUILINO })

    await usuario.click(await screen.findByRole('button', { name: 'Agregar seguro a la reserva N° 1' }))
    const dialogo = screen.getByRole('dialog')
    expect(within(dialogo).getByRole('button', { name: 'Contratar seguro' })).toBeDisabled()

    await usuario.click(within(dialogo).getByLabelText(/^Básico/))
    expect(within(dialogo).getByText('Total del seguro: $6.000')).toBeInTheDocument() // 2 noches × $3.000
    await usuario.click(within(dialogo).getByRole('button', { name: 'Contratar seguro' }))

    expect(contratarSeguro).toHaveBeenCalledWith({ idReserva: 1, tipo: 'basico' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Básico')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar seguro a la reserva N° 1' })).not.toBeInTheDocument()
    // El seguro se suma al total y al botón Pagar: $108.800 + $6.000
    expect(screen.getByRole('button', { name: 'Pagar $114.800 por la reserva N° 1' })).toBeInTheDocument()
    expect(screen.getByText('incluye seguro $6.000')).toBeInTheDocument()
  })

  it('Una reserva ya pagada no ofrece agregar seguro', async () => {
    listarMisSeguros.mockResolvedValue([])
    renderizar({ usuario: INQUILINO })

    const confirmada = (await screen.findByText('Casa familiar en barrio residencial')).closest('tr')
    expect(within(confirmada).queryByRole('button', { name: /^Agregar seguro/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar seguro a la reserva N° 1' })).toBeInTheDocument()
  })

  it('Si MS-Seguros rechaza la contratación, muestra el motivo en el diálogo', async () => {
    const usuario = userEvent.setup()
    contratarSeguro.mockRejectedValue({ response: { data: { mensaje: 'Esta reserva ya tiene un seguro' } } })
    renderizar({ usuario: INQUILINO })

    await usuario.click(await screen.findByRole('button', { name: 'Agregar seguro a la reserva N° 1' }))
    const dialogo = screen.getByRole('dialog')
    await usuario.click(within(dialogo).getByLabelText(/^Premium/))
    await usuario.click(within(dialogo).getByRole('button', { name: 'Contratar seguro' }))

    expect(await within(dialogo).findByText('Esta reserva ya tiene un seguro')).toBeInTheDocument()
  })

  it('Al confirmar crea una reserva por estadía en MS-Reservas y avisa a App cuáles salieron', async () => {
    const usuario = userEvent.setup()
    const onConfirmar = vi.fn()
    renderizar({ reservas: carrito, usuario: INQUILINO, onConfirmar })

    await usuario.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText(/Registramos tus 2 reservas/)).toBeInTheDocument()
    expect(crearReserva).toHaveBeenCalledTimes(2)
    expect(crearReserva).toHaveBeenCalledWith(expect.objectContaining({ propiedadId: 4, llegada: '2026-12-02' }))
    expect(onConfirmar).toHaveBeenCalledWith([1, 2])
  })

  it('Si una estadía falla, se informa y solo salen del carrito las que se crearon', async () => {
    crearReserva
      .mockResolvedValueOnce({ id: 10 })
      .mockRejectedValueOnce({ response: { status: 409, data: { mensaje: 'La propiedad ya no está disponible.' } } })
    const usuario = userEvent.setup()
    const onConfirmar = vi.fn()
    renderizar({ reservas: carrito, usuario: INQUILINO, onConfirmar })

    await usuario.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText('Cabaña frente al lago: La propiedad ya no está disponible.')).toBeInTheDocument()
    expect(onConfirmar).toHaveBeenCalledWith([1])
  })
})