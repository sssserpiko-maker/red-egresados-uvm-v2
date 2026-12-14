import { useEffect, useState } from 'react';

// Banner visible cuando el dispositivo pierde la conexión
export default function AvisoSinConexion() {
  const [enLinea, setEnLinea] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setEnLinea(true);
    const off = () => setEnLinea(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (enLinea) return null;
  return (
    <div className="aviso-offline" role="status">
      Sin conexión: ves la última información guardada. Las acciones se habilitan al reconectar.
    </div>
  );
}
