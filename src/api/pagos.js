// Pagos: MS-Pagos a través del Gateway.
// El inquilino paga una reserva pendiente con Webpay Plus (ambiente de prueba de Transbank);
// la lista de pagos y el pago de una reserva los ve solo el administrador.
import cliente from './cliente'

// Texto y color (variante de Bootstrap) de cada estado
export const ESTADOS_PAGO = {
  PENDIENTE: { texto: 'Pendiente', color: 'warning' },
  PAGADO: { texto: 'Pagado', color: 'success' },
  RECHAZADO: { texto: 'Rechazado', color: 'danger' },
  CANCELADO: { texto: 'Cancelado', color: 'secondary' },
  VENCIDO: { texto: 'Vencido', color: 'secondary' },
}

// "2026-12-22T17:12:00" → "2026-12-22"
function soloFecha(fechaHora) {
  return fechaHora ? fechaHora.slice(0, 10) : ''
}

function desdeBackend(dto) {
  return {
    id: dto.idPago,
    idReserva: dto.idReserva,
    idPropiedad: dto.idPropiedad,
    idInquilino: dto.idInquilino,
    estado: dto.estadoPago,
    montoTotal: Math.round(Number(dto.montoTotal) || 0), // estadía más seguro
    montoSeguro: Math.round(Number(dto.montoSeguro) || 0),
    montoPagado: Math.round(Number(dto.montoPagado) || 0),
    montoReembolso: Math.round(Number(dto.montoReembolso) || 0),
    fechaPago: soloFecha(dto.fechaPago),
    codigoAutorizacion: dto.codigoAutorizacion || '',
    ultimosDigitos: dto.ultimosDigitosTarjeta || '',
  }
}

// GET /api/v1/pagos → del más nuevo al más antiguo
export async function listarPagos() {
  const respuesta = await cliente.get('/api/v1/pagos')
  return respuesta.data.map(desdeBackend).sort((a, b) => b.id - a.id)
}

// GET /api/v1/pagos/reserva/{id} → el pago de la reserva, o null si no tiene
export async function obtenerPagoDeReserva(idReserva) {
  const respuesta = await cliente.get(`/api/v1/pagos/reserva/${idReserva}`)
  return respuesta.data.length > 0 ? desdeBackend(respuesta.data[0]) : null
}

// POST /api/v1/pagos/webpay → { url, token } del formulario de Webpay.
// Solo se envía la reserva: el monto lo fija MS-Pagos.
export async function iniciarPagoWebpay(idReserva) {
  const respuesta = await cliente.post('/api/v1/pagos/webpay', { idReserva })
  return respuesta.data
}

// Lleva el navegador al formulario de Webpay: Transbank pide recibir token_ws por POST
export function irAWebpay({ url, token }) {
  const formulario = document.createElement('form')
  formulario.method = 'POST'
  formulario.action = url
  const campo = document.createElement('input')
  campo.type = 'hidden'
  campo.name = 'token_ws'
  campo.value = token
  formulario.appendChild(campo)
  document.body.appendChild(formulario)
  formulario.submit()
}