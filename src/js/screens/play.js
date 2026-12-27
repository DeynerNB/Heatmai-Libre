// Pantalla del player: el video y el juego van sincronizados
import { deleteMap, isEdited, loadMap } from '../core/beat-map.js';
import { loadTravelTimes } from '../core/calibration.js';
import { describeSong, getSong, isFavorite, openSong, toggleFavorite } from '../core/library.js';
import { createScore, getRecord } from '../core/score.js';
import { getSetting, setSetting } from '../core/settings.js';
import { keepAwake } from '../core/wake-lock.js';
import { LEVELS } from '../modes/levels.js';
import { createMusicMode } from '../modes/music.js';
import { createSong } from '../modes/song.js';
import { thumbnail } from '../ui/cards.js';
import { $ } from '../ui/dom.js';
import { setIcon } from '../ui/icons.js';
import { createPlayer } from '../ui/player.js';

export function createPlayScreen({ machine, source, send, log, isConnected }) {
  let videoId = null;
  let game = 'idle'; // 'idle' | 'starting' | 'running'
  let videoState = 'paused';
  let score = null;
  let attempt = 0; // para descartar un arranque que se canceló

  const offset = () => Number($('offset').value);
  const travel = () => loadTravelTimes()[LEVELS[$('level').value].duration];

  const player = createPlayer({ element: $('player'), onState, onInfo, log });
  const song = createSong({ player, liveTempo: source?.tempo });
  const music = createMusicMode({
    light: (zone, duration) => send(machine.lightZone(zone, duration)),
    tempo: song.tempo,
    onTargets: () => {},
    onResult({ result }) {
      score.add(result);
      render();
    },
  });

  const away = () => $('screen-player').hidden;
  // Hay algo que continuar: una partida (aunque esté en pausa) o el video sonando
  const active = () => game !== 'idle' || videoState === 'playing';

  function renderMini() {
    const show = away() && active();
    $('now-playing').hidden = !show;
    document.body.classList.toggle('has-mini', show);
    if (show) $('now-playing-image').src = thumbnail(videoId);
  }

  function render() {
    renderMini();
    $('song-title').textContent = (videoId && getSong(videoId).title) || 'Canción';
    setIcon($('favorite'), videoId && isFavorite(videoId) ? 'favorite' : 'favorite_border');
    $('score').textContent = score?.best ?? 0;
    $('record').textContent = videoId ? getRecord(videoId) : 0;
    const playing = game !== 'idle' && videoState !== 'paused';
    setIcon($('play'), playing ? 'stop' : 'play_arrow');
    $('play').setAttribute('aria-label', playing ? 'Detener' : 'Jugar');
    $('play').disabled = game === 'starting';
    $('level').disabled = game !== 'idle';
    const saved = videoId && loadMap(videoId);
    $('map-status').textContent = !saved ? 'Sin mapa: juega la canción completa'
      : isEdited(saved) ? 'Mapa editado' : 'Mapa guardado';
    $('map-delete').hidden = !saved;
  }

  async function start() {
    if (game !== 'idle' || !videoId || !player.id()) return;
    if (!source) return alert('El juego solo funciona en la app Android');
    if (!isConnected()) return alert('Conecta la máquina desde Inicio');
    const mine = ++attempt;
    game = 'starting';
    $('notice').textContent = '';
    player.pause();
    render();
    // Con mapa no hace falta escuchar el audio
    const ready = song.hasMap() || await source.start();
    if (ready && mine === attempt) await send(machine.startLightMode());
    if (mine !== attempt) return;
    if (!ready) {
      game = 'idle';
      return render();
    }
    game = 'running';
    videoState = 'playing';
    score = createScore(videoId);
    song.start(); // el video empieza desde el principio
    const level = LEVELS[$('level').value];
    music.start({ level, travelMs: travel(), lead: travel() + offset(), chart: song.chart() });
    keepAwake(true);
    render();
  }

  function finish() {
    if (game === 'idle') return;
    const running = game === 'running';
    game = 'idle';
    attempt++;
    music.stop();
    const newMap = running && song.stop();
    player.pause();
    keepAwake(false);
    if (running) {
      send(machine.stop());
      $('notice').textContent = [score.newRecord && '¡Nuevo récord!', newMap && 'Mapa de la canción guardado']
        .filter(Boolean).join(' · ');
    }
    render();
  }

  // Lo que pasa en el video (también con sus propios controles)
  function onState(state) {
    if (game === 'starting') return;
    if (state === 'ended') return finish();
    videoState = state;
    if (state === 'playing' && game === 'idle' && !$('screen-player').hidden && isConnected() && source) start();
    render();
  }

  function onInfo(id, title) {
    if (title) describeSong(id, title);
    render();
  }

  $('play').onclick = () => {
    if (game === 'idle') return start();
    if (videoState === 'paused') return player.resume();
    finish();
  };
  $('favorite').onclick = () => {
    if (!videoId) return;
    toggleFavorite(videoId);
    render();
  };
  $('map-delete').onclick = () => { finish(); deleteMap(videoId); render(); };
  $('level').value = getSetting('level', 'easy');
  $('offset').value = getSetting('offset', 0);
  $('offset-value').textContent = offset();
  $('offset').oninput = () => {
    $('offset-value').textContent = offset();
    setSetting('offset', offset());
    music.setLead(travel() + offset());
  };

  return {
    open({ id, title }) {
      // Volver a la canción en curso no la reinicia
      if (id === videoId && active()) return render();
      finish();
      videoId = id;
      score = null;
      videoState = 'paused';
      $('notice').textContent = '';
      openSong(id, title);
      render();
      player.load(id);
    },
    // Al salir de la pantalla la canción y la partida siguen
    refresh: render,
    finish,
    // Para cuando otra pantalla necesita el audio o la máquina
    stop() {
      finish();
      player.pause();
    },
    beat: now => song.beat(now),
    report: report => music.report(report),
  };
}
