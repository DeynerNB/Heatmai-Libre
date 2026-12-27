// Línea de tiempo: seis líneas (una por zona) que se deslizan bajo el cursor
const PX = 80; // píxeles por segundo
const x = ms => ms / 1000 * PX;

export function createTimeline({ scroller, track, onAdd, onSelect, onMove, onScrub }) {
  let notes = [];
  let selected = null;
  let expected = 0; // posición puesta por código, para no confundirla con el dedo
  let length = 0;
  let held = false; // el dedo está sobre la línea
  let scrubbed = -Infinity;

  const half = () => scroller.clientWidth / 2;
  const laneHeight = () => track.clientHeight / 6;
  const timeAt = clientX => Math.max(0, Math.round((clientX - track.getBoundingClientRect().left - half()) / PX * 1000));
  const zoneAt = clientY => Math.min(6, Math.max(1,
    Math.floor((clientY - track.getBoundingClientRect().top) / laneHeight()) + 1));

  function place(element, note) {
    element.style.left = `${half() + x(note.t)}px`;
    element.style.top = `${(note.zone - .5) / 6 * 100}%`;
  }

  function noteButton(note) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'note';
    button.classList.toggle('selected', note === selected);
    button.setAttribute('aria-label', `Zona ${note.zone}, ${(note.t / 1000).toFixed(2)} segundos`);
    place(button, note);

    let drag = null;
    button.onpointerdown = event => {
      button.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, t: note.t, moved: null };
    };
    button.onpointermove = event => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6 && Math.abs(event.clientY - drag.y) < 6) return;
      drag.moved = { t: Math.max(0, Math.round(drag.t + dx / PX * 1000)), zone: zoneAt(event.clientY) };
      place(button, drag.moved);
    };
    button.onpointerup = () => {
      const moved = drag?.moved;
      drag = null;
      if (moved) onMove(note, moved);
      else onSelect(note);
    };
    button.onpointercancel = () => { drag = null; place(button, note); };
    button.onclick = event => event.stopPropagation();
    return button;
  }

  function render(nextNotes, nextSelected) {
    notes = nextNotes;
    selected = nextSelected;
    const end = Math.max(length, ...notes.map(n => n.t + 3000), 0);
    track.style.width = `${x(end) + 2 * half()}px`;
    track.replaceChildren(...notes.map(noteButton));
  }

  scroller.ontouchstart = () => { held = true; };
  scroller.ontouchend = scroller.ontouchcancel = () => { held = false; };
  track.onclick = event => onAdd({ t: timeAt(event.clientX), zone: zoneAt(event.clientY) });
  scroller.onscroll = () => {
    if (Math.abs(scroller.scrollLeft - expected) < 2) return;
    expected = scroller.scrollLeft;
    scrubbed = performance.now();
    onScrub(scroller.scrollLeft / PX);
  };

  return {
    render,
    setLength(ms) {
      if (ms === length) return;
      length = ms;
      render(notes, selected);
    },
    // Momento que está bajo el cursor, en segundos
    time: () => scroller.scrollLeft / PX,
    // El video no mueve la línea mientras el usuario la está moviendo
    busy: () => held || performance.now() - scrubbed < 800,
    moveTo(seconds) {
      scroller.scrollLeft = seconds * PX;
      expected = scroller.scrollLeft;
    },
  };
}
