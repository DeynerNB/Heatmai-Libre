// Indicador de Inicio: muestra el estado y conecta o desconecta
import { $ } from '../ui/dom.js';

export function createConnection({ machine, log, onLost }) {
  let connected = false;

  function set(on, status, action = on ? 'Desconectar' : 'Conectar') {
    connected = on;
    $('status').textContent = status;
    $('connection-action').textContent = action;
    $('connection').classList.toggle('on', on);
    $('connection').disabled = action === '';
    document.querySelectorAll('[data-needs-device]').forEach(b => { b.disabled = !on; });
  }

  machine.on('reconnecting', attempt => { onLost(); set(false, `Reconectando (${attempt}/3)…`, ''); });
  machine.on('reconnected', () => set(true, 'Conectado'));
  machine.on('disconnect', () => { onLost(); set(false, 'Desconectado'); });

  $('connection').onclick = async () => {
    if (connected) {
      onLost();
      return machine.disconnect();
    }
    set(false, 'Conectando…', '');
    try {
      await machine.connect();
      set(true, 'Conectado');
    } catch (error) {
      set(false, 'No se pudo conectar');
      log(error.message);
    }
  };

  return { isConnected: () => connected };
}
