// Foto de perfil o iniciales si no hay foto
export default function Avatar({ nombre = '', apellidos = '', url, tamano = 44 }) {
  const iniciales = `${nombre[0] || ''}${apellidos[0] || ''}`.toUpperCase();
  const estilo = { width: tamano, height: tamano, fontSize: tamano * 0.4 };
  return url ? (
    <img className="avatar" src={url} alt={`${nombre} ${apellidos}`} style={estilo} />
  ) : (
    <span className="avatar avatar-iniciales" style={estilo} aria-hidden="true">
      {iniciales}
    </span>
  );
}
