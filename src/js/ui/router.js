// Cambia de pantalla y recuerda de dónde se vino, para el botón atrás
const screen = name => document.getElementById(`screen-${name}`);

export function createRouter({ onEnter }) {
  let current = 'home';
  const history = [];

  function show(name, { remember = true } = {}) {
    if (name === current) return;
    if (remember) history.push(current);
    screen(current).hidden = true;
    screen(name).hidden = false;
    current = name;
    mark();
    window.scrollTo(0, 0);
    onEnter(name);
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
      const previous = history.pop();
      if (!previous) return false;
      show(previous, { remember: false });
      return true;
    },
  };
}
