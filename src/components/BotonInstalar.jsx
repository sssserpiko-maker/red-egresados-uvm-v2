import { useEffect, useState } from 'react';

// Muestra "Instalar app" cuando el navegador permite instalar la PWA
export default function BotonInstalar() {
  const [evento, setEvento] = useState(null);

  useEffect(() => {
    const guardar = (e) => {
      e.preventDefault();
      setEvento(e);
    };
    window.addEventListener('beforeinstallprompt', guardar);
    window.addEventListener('appinstalled', () => setEvento(null));
    return () => window.removeEventListener('beforeinstallprompt', guardar);
  }, []);

  if (!evento) return null;

  const instalar = async () => {
    evento.prompt();
    await evento.userChoice;
    setEvento(null);
  };

  return (
    <button className="btn btn-secundario btn-chico" onClick={instalar}>
      Instalar app
    </button>
  );
}
