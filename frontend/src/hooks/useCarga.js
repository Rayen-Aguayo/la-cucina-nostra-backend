import { useCallback, useEffect, useState } from 'react';
import { mensajeDeError } from '../services/api.js';

/* Carga datos asíncronos (GET al backend) y expone { datos, cargando, error, recargar }.
   `cargar` debe ser una función estable (las de /services lo son). */
export default function useCarga(cargar, inicial = []) {
  const [datos, setDatos] = useState(inicial);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    try {
      setError('');
      setDatos(await cargar());
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudieron cargar los datos.'));
    } finally {
      setCargando(false);
    }
  }, [cargar]);

  useEffect(() => { recargar(); }, [recargar]);

  return { datos, cargando, error, recargar };
}
