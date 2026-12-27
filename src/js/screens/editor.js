// Editor: ajusta los beats de un mapa viendo y oyendo el video
import { createVideoClock, isEdited, loadMap, saveChart } from '../core/beat-map.js';
import { assignZones, conflict } from '../core/chart.js';
import { describeSong, getSong } from '../core/library.js';
import { ask } from '../ui/dialog.js';
import { $ } from '../ui/dom.js';
import { setIcon } from '../ui/icons.js';
import { createPlayer } from '../ui/player.js';
import { createTimeline } from '../ui/timeline.js';

const STEP = 50; // ms por toque al ajustar
const format = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function createEditor({ log }) {
  const clock = createVideoClock();
  const player = createPlayer({ element: $('editor-player'), onState, onInfo, log });
  const timeline = createTimeline({
    scroller: $('timeline'), track: $('track'), onAdd, onSelect, onMove, onScrub,
  });

  let videoId = null;
  let notes = [];
  let selected = null;
  let dirty = false;
  let playing = false;
  let seen = 0; // última posición del video en pausa
  let frame = null;
  let seeker = null;

  function render(message = '') {
    timeline.render(notes, selected);
    $('editor-message').textContent = message || (dirty ? 'Cambios sin guardar' : '');
    $('note-delete').disabled = $('note-earlier').disabled = $('note-later').disabled = !selected;
    $('map-save').disabled = !dirty;
    setIcon($('editor-play'), playing ? 'pause' : 'play_arrow');
    $('editor-play').setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
  }

  // Aplica un cambio solo si el beat cabe donde queda
  function put(note, position) {
    const problem = conflict(notes, { ...position }, note);
    if (problem) return render(problem);
    Object.assign(note, position);
    notes.sort((a, b) => a.t - b.t);
    selected = note;
    dirty = true;
    render();
  }

  function onAdd(position) {
    const problem = conflict(notes, position);
    if (problem) return render(problem);
    notes.push(position);
    notes.sort((a, b) => a.t - b.t);
    selected = position;
    dirty = true;
    render();
  }

  function onSelect(note) {
    selected = note;
    render();
  }

  function onMove(note, position) {
    put(note, position);
  }

  // El dedo movió la línea de tiempo: el video va al mismo momento
  function onScrub(seconds) {
    if (playing) player.pause();
    clearTimeout(seeker);
    seeker = setTimeout(() => player.seek(seconds), 120);
  }

  // El video también dice cómo se llama
  function onInfo(id, title) {
    if (!title) return;
    describeSong(id, title);
    if (id === videoId) $('editor-title').textContent = title;
  }

  function onState(state) {
    playing = state === 'playing';
    if (!playing) seen = player.time();
    render();
  }

  function follow() {
    const seconds = player.position();
    clock.update(performance.now(), seconds);
    if (timeline.busy()) {
      // manda el dedo
    } else if (seconds !== null) {
      const offset = clock.offset();
      timeline.moveTo(offset === null ? seconds : (performance.now() - offset) / 1000);
    } else if (Math.abs(player.time() - seen) > .2) {
      // Se movió con la barra del propio video
      seen = player.time();
      timeline.moveTo(seen);
    }
    if (player.duration()) timeline.setLength(player.duration() * 1000);
    $('editor-time').textContent = format(timeline.time());
    frame = requestAnimationFrame(follow);
  }

  $('editor-play').onclick = () => (playing ? player.pause() : player.playFrom(timeline.time()));
  $('note-delete').onclick = () => {
    notes = notes.filter(n => n !== selected);
    selected = null;
    dirty = true;
    render();
  };
  $('note-earlier').onclick = () => put(selected, { t: Math.max(0, selected.t - STEP), zone: selected.zone });
  $('note-later').onclick = () => put(selected, { t: selected.t + STEP, zone: selected.zone });
  $('map-save').onclick = () => {
    if (!saveChart(videoId, notes)) return render('No se pudo guardar: falta espacio');
    dirty = false;
    render('Guardado');
  };

  return {
    open(id) {
      const map = loadMap(id);
      if (!map) return;
      videoId = id;
      notes = isEdited(map) ? map.notes : assignZones(map);
      selected = null;
      dirty = false;
      playing = false;
      seen = 0;
      $('editor-title').textContent = getSong(id).title || 'Canción';
      timeline.setLength(0);
      render();
      timeline.moveTo(0);
      player.load(id);
      cancelAnimationFrame(frame);
      follow();
    },
    // false si el usuario decide no perder sus cambios
    canLeave: () => !dirty || ask('¿Salir sin guardar los cambios?', 'Salir'),
    leave() {
      dirty = false;
      cancelAnimationFrame(frame);
      clearTimeout(seeker);
      player.pause();
    },
  };
}
