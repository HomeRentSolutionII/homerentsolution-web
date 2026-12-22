import { Badge } from 'react-bootstrap'
import { ESTADOS_RESERVA } from '../api/reservas'

// Estado con su color. Por defecto el de una reserva (Pendiente, Confirmada...);
// con la prop "estados" sirve para otros, como los de una limpieza.
function EtiquetaEstado({ estado, estados = ESTADOS_RESERVA }) {
  const datos = estados[estado] || { texto: estado, color: 'secondary' }
  return (
    <Badge bg={datos.color} text={datos.color === 'warning' ? 'dark' : undefined}>
      {datos.texto}
    </Badge>
  )
}

export default EtiquetaEstado