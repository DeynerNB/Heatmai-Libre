// Cambia de pantalla y recuerda de dónde se vino, para el botón atrás
const screen = name => document.getElementById(`screen-${name}`);

export function createRouter({ canLeave, onLeave, onEnter }) {
  let current = 'home';
  const history = [];

  const DURATION = { duration: 250, easing: 'ease-out' };
  let finishSlide = () => {}; // termina el deslizamiento que esté en curso

  // La pantalla anterior sale mientras entra la nueva: desde la derecha, o desde
  // la izquierda al volver. Se anima `left`: con transform, los botones fijos saltarían
  function slide(leaving, rect, entering, fromLeft) {
    const width = document.documentElement.clientWidth;
    // Ya está oculta para la lógica; la clase la deja a la vista hasta que sale
    leaving.classList.add('leaving');
    Object.assign(leaving.style, { top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px` });
    const out = leaving.animate(
      [{ left: `${rect.left}px` }, { left: `${rect.left + (fromLeft ? width : -width)}px` }],
      { ...DURATION, fill: 'forwards' });
    entering.animate([{ left: fromLeft ? '-100%' : '100%' }, { left: '0' }], DURATION);
    finishSlide = () => {
      finishSlide = () => {};
      out.cancel();
      leaving.classList.remove('leaving');
      leaving.removeAttribute('style');
    };
    const done = finishSlide;
    out.onfinish = () => { if (finishSlide === done) done(); };
  }

  async function show(name, { remember = true } = {}) {
    if (name === current) return true;
    if (!await canLeave(current)) return false;
    if (name === current) return true;
    onLeave(current);
    if (remember) history.push(current);
    finishSlide();
    const leaving = screen(current);
    const rect = leaving.getBoundingClientRect(); // donde se ve ahora, con su scroll
    // En la barra de abajo manda el orden de los botones
    const tabs = ['home', 'search', 'settings'];
    const [from, to] = [tabs.indexOf(current), tabs.indexOf(name)];
    leaving.hidden = true;
    screen(name).hidden = false;
    current = name;
    mark();
    window.scrollTo(0, 0);
    slide(leaving, rect, screen(name), from >= 0 && to >= 0 ? to < from : !remember);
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
