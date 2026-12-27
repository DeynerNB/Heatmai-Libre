// Avisos y preguntas con el estilo de la app, en lugar de alert y confirm
import { $ } from './dom.js';

let pending = null; // resolve del aviso abierto

// Cierra el aviso abierto; false si no había ninguno
export function closeDialog(value = null) {
  if (!pending) return false;
  const resolve = pending;
  pending = null;
  $('modal').hidden = true;
  resolve(value);
  return true;
}

export function openDialog({ content, actions }) {
  closeDialog();
  $('modal-body').replaceChildren(...content);
  $('modal-actions').replaceChildren(...actions.map(({ label, value, primary }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (primary) button.className = 'primary';
    button.onclick = () => closeDialog(value);
    return button;
  }));
  $('modal').hidden = false;
  return new Promise(resolve => { pending = resolve; });
}

export function text(tag, value, className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = className;
  return element;
}

export const notify = message =>
  openDialog({ content: [text('p', message)], actions: [{ label: 'Entendido', primary: true }] });

export const ask = async (message, yes) => (await openDialog({
  content: [text('p', message)],
  actions: [{ label: 'Cancelar', value: false }, { label: yes, value: true, primary: true }],
})) === true;
