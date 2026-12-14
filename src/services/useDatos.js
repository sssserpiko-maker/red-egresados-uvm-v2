import { useCallback, useEffect, useState } from 'react';
import { mensajeError } from './errores.js';

// Ejecuta una función async que carga datos y expone { datos, error, cargando, recargar, setDatos }.
// "deps" indica cuándo volver a cargar (como en useEffect).
export function useDatos(cargar, deps = []) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setDatos(await cargar());
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, deps);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, error, cargando, recargar, setDatos };
}
