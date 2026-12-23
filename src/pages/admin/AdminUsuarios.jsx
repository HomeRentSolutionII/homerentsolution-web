import { useEffect, useState } from 'react'
import { Alert, Badge, Button, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { cambiarVerificacionAnfitrion, listarAnfitriones } from '../../api/anfitriones'
import { mensajeDeError } from '../../api/cliente'
import { cambiarBloqueoInquilino, listarInquilinos } from '../../api/inquilinos'
import { eliminarUsuario, listarUsuarios } from '../../api/usuarios'
import ConfirmarEliminacion from '../../components/ConfirmarEliminacion'
import EstadoCarga from '../../components/EstadoCarga'

// Listado de usuarios de MS-Usuarios. Recibe por props al administrador con sesión activa,
// porque no puede eliminar su propia cuenta.
// La columna Estado cruza cada cuenta con su perfil por el correo: un inquilino de MS-Inquilinos
// se puede bloquear (no podrá reservar) y un anfitrión de MS-Anfitriones se puede verificar
// (solo los verificados pueden tener propiedades).
function AdminUsuarios({ usuarioActual }) {
  const [usuarios, setUsuarios] = useState([])
  const [inquilinos, setInquilinos] = useState([])
  const [anfitriones, setAnfitriones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [porEliminar, setPorEliminar] = useState(null)
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' })

  useEffect(() => {
    // Si MS-Inquilinos o MS-Anfitriones no responden, la tabla se muestra igual, sin esos botones
    Promise.all([listarUsuarios(), listarInquilinos().catch(() => []), listarAnfitriones().catch(() => [])])
      .then(([listaUsuarios, listaInquilinos, listaAnfitriones]) => {
        setUsuarios(listaUsuarios)
        setInquilinos(listaInquilinos)
        setAnfitriones(listaAnfitriones)
      })
      .catch((errorCarga) => setError(mensajeDeError(errorCarga)))
      .finally(() => setCargando(false))
  }, [])

  // Perfil de MS-Inquilinos o MS-Anfitriones de una cuenta, según su rol (o undefined si no tiene)
  function perfilDe(usuario) {
    const lista = usuario.rol === 'INQUILINO' ? inquilinos : usuario.rol === 'ANFITRION' ? anfitriones : []
    return lista.find((perfil) => perfil.correo?.toLowerCase() === usuario.correo?.toLowerCase())
  }

  async function cambiarBloqueo(usuario, inquilino) {
    try {
      const actualizado = await cambiarBloqueoInquilino(inquilino.id)
      setInquilinos(inquilinos.map((otro) => (otro.id === actualizado.id ? actualizado : otro)))
      setMensaje({
        tipo: 'success',
        texto: actualizado.bloqueado
          ? `Se bloqueó a ${usuario.nombre}: no podrá hacer reservas nuevas.`
          : `Se desbloqueó a ${usuario.nombre}.`,
      })
    } catch (errorCambio) {
      setMensaje({ tipo: 'danger', texto: mensajeDeError(errorCambio, 'No se pudo cambiar el bloqueo.') })
    }
  }

  async function cambiarVerificacion(usuario, anfitrion) {
    try {
      const actualizado = await cambiarVerificacionAnfitrion(anfitrion.id)
      setAnfitriones(anfitriones.map((otro) => (otro.id === actualizado.id ? actualizado : otro)))
      setMensaje({
        tipo: 'success',
        texto: actualizado.verificado
          ? `Se verificó a ${usuario.nombre}: ya puede tener propiedades.`
          : `Se quitó la verificación a ${usuario.nombre}.`,
      })
    } catch (errorCambio) {
      setMensaje({ tipo: 'danger', texto: mensajeDeError(errorCambio, 'No se pudo cambiar la verificación.') })
    }
  }

  async function confirmarEliminacion() {
    const usuario = porEliminar
    setPorEliminar(null)
    try {
      await eliminarUsuario(usuario.id)
      setUsuarios(usuarios.filter((otro) => otro.id !== usuario.id))
      setMensaje({ tipo: 'success', texto: `Se eliminó a ${usuario.nombre}.` })
    } catch (errorEliminar) {
      setMensaje({ tipo: 'danger', texto: mensajeDeError(errorEliminar, 'No se pudo eliminar el usuario.') })
    }
  }

  // Estado de la cuenta y el botón que lo cambia
  function celdaEstado(usuario) {
    const perfil = perfilDe(usuario)
    if (!perfil) return <span className="text-muted">—</span>

    if (usuario.rol === 'INQUILINO') {
      return (
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Badge bg={perfil.bloqueado ? 'danger' : 'success'}>{perfil.bloqueado ? 'Bloqueado' : 'Activo'}</Badge>
          <Button variant="outline-secondary" size="sm" onClick={() => cambiarBloqueo(usuario, perfil)}
            aria-label={`${perfil.bloqueado ? 'Desbloquear' : 'Bloquear'} ${usuario.nombre}`}>
            {perfil.bloqueado ? 'Desbloquear' : 'Bloquear'}
          </Button>
        </div>
      )
    }

    return (
      <div className="d-flex flex-wrap align-items-center gap-2">
        <Badge bg={perfil.verificado ? 'success' : 'warning'} text={perfil.verificado ? undefined : 'dark'}>
          {perfil.verificado ? 'Verificado' : 'Sin verificar'}
        </Badge>
        <Button variant="outline-secondary" size="sm" onClick={() => cambiarVerificacion(usuario, perfil)}
          aria-label={`${perfil.verificado ? 'Quitar verificación a' : 'Verificar a'} ${usuario.nombre}`}>
          {perfil.verificado ? 'Quitar verificación' : 'Verificar'}
        </Button>
      </div>
    )
  }

  return (
    <section>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="titulo">Usuarios</h1>
          <p className="text-muted mb-0">{usuarios.length} usuarios registrados.</p>
        </div>
        <Button as={Link} to="/admin/usuarios/nuevo" variant="primary">Nuevo usuario</Button>
      </div>

      {mensaje.texto && <Alert variant={mensaje.tipo}>{mensaje.texto}</Alert>}

      <EstadoCarga cargando={cargando} error={error}>
        <Table responsive hover className="align-middle">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>RUN</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th className="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((usuario) => (
              <tr key={usuario.id}>
                <td><strong>{usuario.nombre} {usuario.apellidos}</strong></td>
                <td>{usuario.correo}</td>
                <td>{usuario.run}</td>
                <td><Badge bg="secondary">{usuario.tipo}</Badge></td>
                <td>{celdaEstado(usuario)}</td>
                <td className="text-center text-nowrap">
                  <Button
                    as={Link}
                    to={`/admin/usuarios/${usuario.id}/editar`}
                    variant="outline-dark"
                    size="sm"
                    className="me-1"
                    aria-label={`Editar ${usuario.nombre}`}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    aria-label={`Eliminar ${usuario.nombre}`}
                    disabled={usuario.id === usuarioActual?.id}
                    onClick={() => setPorEliminar(usuario)}
                  >
                    Eliminar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </EstadoCarga>

      <ConfirmarEliminacion
        nombre={porEliminar?.nombre}
        onConfirmar={confirmarEliminacion}
        onCancelar={() => setPorEliminar(null)}
      />
    </section>
  )
}

export default AdminUsuarios