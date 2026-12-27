// Cambia de pantalla y recuerda de dónde se vino, para el botón atrás
const screen = name => document.getElementById(`screen-${name}`);

export function createRouter({ canLeave, onLeave, onEnter }) {
  let current = 'home';
  const history = [];

  // La pantalla nueva entra desde la derecha; al volver, desde la izquierda.
  // Se anima `left`: con transform, los botones fijos de la pantalla saltarían
  function slide(element, fromLeft) {
    element.animate([{ left: fromLeft ? '-100%' : '100%' }, { left: '0' }], { duration: 250, easing: 'ease-out' });
  }

  async function show(name, { remember = true } = {}) {
    if (name === current) return true;
    if (!await canLeave(current)) return false;
    if (name === current) return true;
    onLeave(current);
    if (remember) history.push(current);
    screen(current).hidden = true;
    screen(name).hidden = false;
    // En la barra de abajo manda el orden de los botones
    const tabs = ['home', 'search', 'settings'];
    const [from, to] = [tabs.indexOf(current), tabs.indexOf(name)];
    slide(screen(name), from >= 0 && to >= 0 ? to < from : !remember);
    current = name;
    mark();
    window.scrollTo(0, 0);
    onEnter(name);
    return true;
  }

  // Marca en la barra la pantalla en la que se está
  function mark() {
    document.querySelectorAll('[data-screen]').forEach(button => {
      button.toggleAttribute('aria-current', button.dataset.screen === current);
    });
  }
  mark();

  document.querySelectorAll('[data-screen]').forEach(button => {
    button.onclick = () => show(button.dataset.screen);
  });

  return {
    show,
    // false si ya no hay a dónde volver
    back() {
      const previous = history.at(-1);
      if (!previous) return false;
      show(previous, { remember: false }).then(left => left && history.pop());
      return true;
    },
  };
}
