// Pruebas de los módulos de src/api que hablan con cada microservicio: revisan que se llame
// a la ruta correcta y que los datos se traduzcan bien entre el backend y las páginas.
// En vez de la red se usa un "Gateway simulado" que responde lo que se le indica.
import { AxiosError } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import cliente from '../api/cliente'
import { cambiarVerificacionAnfitrion } from '../api/anfitriones'
import { cambiarBloqueoInquilino } from '../api/inquilinos'
import { listarMisMensajes } from '../api/mensajes'
import { calcularPrecio } from '../api/precios'
import { crearPropiedad, desdeBackend, listarPropiedades, obtenerPropiedad } from '../api/propiedades'
import { cambiarEstadoLimpieza, listarLimpiezas } from '../api/limpiezas'
import { iniciarPagoWebpay, irAWebpay, obtenerPagoDeReserva } from '../api/pagos'
import { crearReserva, listarReservas } from '../api/reservas'
import { contratarSeguro, obtenerSeguroDeReserva } from '../api/seguros'
import { crearUsuario } from '../api/usuarios'

const adaptadorOriginal = cliente.defaults.adapter
let peticiones = [] // lo que la página le envió al Gateway

// responder(config) devuelve { status, data } según el método y la ruta pedidos
function simularGateway(responder) {
  peticiones = []
  cliente.defaults.adapter = async (config) => {
    const datos = config.data ? JSON.parse(config.data) : undefined
    peticiones.push({ metodo: config.method.toUpperCase(), url: config.url, datos })
    const { status = 200, data } = responder(config, datos)
    const respuesta = { status, data, statusText: '', headers: {}, config }
    if (status >= 400) throw new AxiosError(`Error ${status}`, 'ERR_BAD_REQUEST', config, null, respuesta)
    return respuesta
  }
}

afterEach(() => {
  cliente.defaults.adapter = adaptadorOriginal
})

const CABANA_BACKEND = {
  id: 3, titulo: 'Cabaña de montaña con tinaja', descripcion: 'Cabaña de madera.', ubicacion: 'Pucón, La Araucanía',
  precio: 75000.0, idAnfitrion: 1, tipo: 'cabana', disponible: true, imagen: '/img/img-tarjeta-3.avif',
  capacidad: 4, habitaciones: 2, banos: 1, superficie: 55, servicios: ['Tinaja'], destacada: true,
}

describe('MS-Propiedades', () => {
  it('Traduce los nombres del backend a los de las páginas (titulo → nombre, cabana → Cabaña)', () => {
    expect(desdeBackend(CABANA_BACKEND)).toMatchObject({
      id: 3, nombre: 'Cabaña de montaña con tinaja', tipo: 'Cabaña', precio: 75000, alt: 'Cabaña de montaña con tinaja',
    })
  })

  it('Lista el catálogo y devuelve null si una propiedad no existe', async () => {
    simularGateway((config) =>
      config.url === '/api/v1/propiedades' ? { data: [CABANA_BACKEND] } : { status: 404, data: {} },
    )
    expect(await listarPropiedades()).toHaveLength(1)
    expect(await obtenerPropiedad(999)).toBeNull()
  })

  it('Al crear una propiedad también crea sus 3 reglas de precio y la deja disponible', async () => {
    simularGateway((config, datos) => {
      if (config.url === '/api/v1/propiedades') return { status: 201, data: { ...CABANA_BACKEND, ...datos, id: 21, disponible: false } }
      if (config.url === '/api/v1/precios') return { status: 201, data: datos }
      return { data: { ...CABANA_BACKEND, id: 21, disponible: true } } // PUT /21/estado
    })

    const creada = await crearPropiedad({ nombre: 'Casa nueva', tipo: 'Casa', idAnfitrion: 2, precio: 50000 })

    expect(peticiones[0]).toMatchObject({ metodo: 'POST', datos: { titulo: 'Casa nueva', tipo: 'casa', idAnfitrion: 2 } })
    const reglas = peticiones.filter((peticion) => peticion.url === '/api/v1/precios')
    expect(reglas.map((regla) => regla.datos.temporada)).toEqual(['Alta', 'Media', 'Baja'])
    expect(reglas.every((regla) => regla.datos.idPropiedad === 21)).toBe(true)
    expect(peticiones.at(-1)).toMatchObject({ metodo: 'PUT', url: '/api/v1/propiedades/21/estado' })
    expect(creada.disponible).toBe(true)
  })
})

describe('MS-Precios y MS-Reservas', () => {
  it('Calcula el precio de una estadía con /calcular', async () => {
    simularGateway(() => ({
      data: { temporada: 'Alta', multiplicador: 1.5, cantidadNoches: 3, subtotalBase: 225000.0, totalFinal: 337500.0 },
    }))

    const precio = await calcularPrecio(3, '2026-12-20', '2026-12-23')

    expect(peticiones[0]).toMatchObject({
      metodo: 'POST', url: '/api/v1/precios/calcular',
      datos: { idPropiedad: 3, fechaEntrada: '2026-12-20', fechaSalida: '2026-12-23' },
    })
    expect(precio).toEqual({ temporada: 'Alta', multiplicador: 1.5, noches: 3, subtotal: 225000, total: 337500 })
  })

  it('Crea una reserva sin enviar el idInquilino (lo pone MS-Reservas según la sesión)', async () => {
    simularGateway(() => ({
      status: 201,
      data: { idReserva: 4, idPropiedad: 3, idInquilino: 1, estado: 'PENDIENTE', fechaInicio: '2026-12-20T00:00:00',
        fechaFin: '2026-12-23T00:00:00', montoTotal: 337500.0 },
    }))

    const reserva = await crearReserva({ propiedadId: 3, llegada: '2026-12-20', salida: '2026-12-23' })

    expect(peticiones[0].datos).toEqual({ idPropiedad: 3, fechaInicio: '2026-12-20', fechaFin: '2026-12-23' })
    expect(reserva).toMatchObject({ id: 4, estado: 'PENDIENTE', llegada: '2026-12-20', salida: '2026-12-23', montoTotal: 337500 })
  })

  it('Lista las reservas de la más nueva a la más antigua', async () => {
    simularGateway(() => ({
      data: [
        { idReserva: 1, estadoReserva: 'PENDIENTE', fechaInicio: '2027-07-01T00:00:00', fechaFin: '2027-07-03T00:00:00' },
        { idReserva: 2, estadoReserva: 'CONFIRMADA', fechaInicio: '2026-12-21T00:00:00', fechaFin: '2026-12-24T00:00:00' },
      ],
    }))
    expect((await listarReservas()).map((reserva) => reserva.id)).toEqual([2, 1])
  })
})

describe('MS-Limpieza', () => {
  it('Lista las limpiezas ordenadas por fecha y traduce sus campos', async () => {
    simularGateway(() => ({
      data: [
        { idLimpieza: 2, idReserva: 2, idPropiedad: 2, fechaProgramada: '2027-01-31T11:00:00', fechaRealizada: null, estadoLimpieza: 'PENDIENTE' },
        { idLimpieza: 1, idReserva: 1, idPropiedad: 1, fechaProgramada: '2027-01-20T11:00:00', fechaRealizada: null, estadoLimpieza: 'PENDIENTE' },
      ],
    }))

    const limpiezas = await listarLimpiezas()

    expect(limpiezas.map((limpieza) => limpieza.id)).toEqual([1, 2])
    expect(limpiezas[0]).toEqual({
      id: 1, idReserva: 1, idPropiedad: 1, fechaProgramada: '2027-01-20', fechaRealizada: '', estado: 'PENDIENTE', observaciones: '',
    })
  })

  it('Cambia el estado enviando el nuevo estado como parámetro', async () => {
    let parametros
    simularGateway((config) => {
      parametros = config.params
      return { data: { idLimpieza: 1, idReserva: 1, idPropiedad: 1, fechaProgramada: '2027-01-20T11:00:00', estadoLimpieza: 'EN_PROCESO' } }
    })

    const limpieza = await cambiarEstadoLimpieza(1, 'EN_PROCESO')

    expect(peticiones[0]).toMatchObject({ metodo: 'PUT', url: '/api/v1/limpiezas/1/estado' })
    expect(parametros).toEqual({ nuevoEstado: 'EN_PROCESO' })
    expect(limpieza.estado).toBe('EN_PROCESO')
  })
})

describe('MS-Seguros', () => {
  it('Contrata un seguro enviando solo el plan y la reserva (el precio lo calcula el backend)', async () => {
    simularGateway(() => ({
      status: 201,
      data: { idSeguro: 7, tipo: 'premium', cobertura: 1500000.0, noches: 5, precio: 35000.0, idReserva: 1 },
    }))

    const seguro = await contratarSeguro({ idReserva: 1, tipo: 'premium' })

    expect(peticiones[0]).toMatchObject({ metodo: 'POST', url: '/api/v1/seguros', datos: { idReserva: 1, tipo: 'premium' } })
    expect(seguro).toEqual({ id: 7, idReserva: 1, tipo: 'premium', nombre: 'Premium', cobertura: 1500000, noches: 5, precio: 35000 })
  })

  it('Devuelve null si la reserva no tiene seguro', async () => {
    simularGateway(() => ({ data: [] }))
    expect(await obtenerSeguroDeReserva(3)).toBeNull()
    expect(peticiones[0].url).toBe('/api/v1/seguros/reserva/3')
  })
})

describe('MS-Pagos', () => {
  it('Inicia el pago enviando solo la reserva (el monto lo fija MS-Pagos)', async () => {
    simularGateway(() => ({ data: { url: 'https://webpay/init', token: 'token-123' } }))

    const transaccion = await iniciarPagoWebpay(1)

    expect(peticiones[0]).toEqual({ metodo: 'POST', url: '/api/v1/pagos/webpay', datos: { idReserva: 1 } })
    expect(transaccion).toEqual({ url: 'https://webpay/init', token: 'token-123' })
  })

  it('Va a Webpay enviando token_ws por POST, como pide Transbank', () => {
    const enviar = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {})

    irAWebpay({ url: 'https://webpay/init', token: 'token-123' })

    const formulario = enviar.mock.contexts[0]
    expect(formulario.method).toBe('post')
    expect(formulario.action).toBe('https://webpay/init')
    expect(formulario.elements.token_ws.value).toBe('token-123')
    enviar.mockRestore()
    formulario.remove()
  })

  it('Traduce el pago de una reserva y devuelve null si no tiene', async () => {
    simularGateway((config) => ({
      data: config.url.endsWith('/2')
        ? [{ idPago: 4, idReserva: 2, estadoPago: 'PAGADO', montoTotal: 435000.0, montoSeguro: 21000.0, montoPagado: 435000.0,
          montoReembolso: 0, fechaPago: '2026-12-22T17:12:00', codigoAutorizacion: '1213', ultimosDigitosTarjeta: '6623' }]
        : [],
    }))

    expect(await obtenerPagoDeReserva(2)).toMatchObject({
      id: 4, estado: 'PAGADO', montoTotal: 435000, montoSeguro: 21000, montoPagado: 435000, fechaPago: '2026-12-22', ultimosDigitos: '6623',
    })
    expect(await obtenerPagoDeReserva(3)).toBeNull()
    expect(peticiones.map((peticion) => peticion.url)).toEqual(['/api/v1/pagos/reserva/2', '/api/v1/pagos/reserva/3'])
  })
})

describe('MS-Usuarios', () => {
  it('Envía el tipo elegido como rol del backend', async () => {
    simularGateway((config, datos) => ({ status: 201, data: { ...datos, idUsuario: 9 } }))

    const creado = await crearUsuario({ run: '21456789K', nombre: 'Ana', apellidos: 'Soto', correo: 'ana@gmail.com',
      clave: 'clave1', tipo: 'Anfitrión' })

    expect(peticiones[0].datos).toMatchObject({ rol: 'ANFITRION', clave: 'clave1', direccion: null })
    expect(creado).toMatchObject({ id: 9, rol: 'ANFITRION', tipo: 'Anfitrión' })
  })
})

describe('MS-Mensajería, MS-Inquilinos y MS-Anfitriones', () => {
  it('Pide los avisos del inquilino de la sesión y deja solo el día de cada uno', async () => {
    simularGateway(() => ({
      data: [{ idMensaje: 5, contenido: 'Tu reserva N° 6 está confirmada', idEmisor: 6, idReceptor: 1, fecha: '2026-12-22T20:35:29.17' }],
    }))

    const avisos = await listarMisMensajes()

    expect(peticiones[0]).toMatchObject({ metodo: 'GET', url: '/api/v1/mensajes/mis-mensajes' })
    expect(avisos).toEqual([{ id: 5, fecha: '2026-12-22', contenido: 'Tu reserva N° 6 está confirmada' }])
  })

  it('Bloquea a un inquilino y verifica a un anfitrión con PUT, y traduce la respuesta', async () => {
    simularGateway((config) => ({
      data: config.url.includes('/inquilinos/')
        ? { idInquilino: 2, nombre: 'Pedro Gonzalez', email: 'inquilino@duoc.cl', historialReservas: [], bloqueado: true }
        : { idAnfitrion: 3, nombre: 'Rosa Díaz', email: 'rosa@email.com', telefono: '+56911112222', verificado: true },
    }))

    expect(await cambiarBloqueoInquilino(2)).toEqual({ id: 2, nombre: 'Pedro Gonzalez', correo: 'inquilino@duoc.cl', bloqueado: true })
    expect(await cambiarVerificacionAnfitrion(3)).toEqual({ id: 3, nombre: 'Rosa Díaz', correo: 'rosa@email.com', verificado: true })
    expect(peticiones.map(({ metodo, url }) => `${metodo} ${url}`)).toEqual([
      'PUT /api/v1/inquilinos/2/bloquear',
      'PUT /api/v1/anfitriones/3/verificar',
    ])
  })
})