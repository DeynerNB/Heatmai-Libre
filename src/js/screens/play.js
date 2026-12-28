// Pantalla del player: el video y el juego van sincronizados
import { deleteMap, isEdited, loadMap } from '../core/beat-map.js';
import { loadTravelTimes } from '../core/calibration.js';
import { describeSong, getSong, isFavorite, openSong, toggleFavorite } from '../core/library.js';
import { createQueue } from '../core/queue.js';
import { createScore, getRecord } from '../core/score.js';
import { getSetting, setSetting } from '../core/settings.js';
import { keepAwake } from '../core/wake-lock.js';
import { LEVELS } from '../modes/levels.js';
import { createMusicMode } from '../modes/music.js';
import { createSong } from '../modes/song.js';
import { thumbnail } from '../ui/cards.js';
import { notify } from '../ui/dialog.js';
import { $ } from '../ui/dom.js';
import { hitFeedback } from '../ui/feedback.js';
import { setIcon } from '../ui/icons.js';
import { createPlayer } from '../ui/player.js';
import { showSummary } from '../ui/summary.js';

export function createPlayScreen({ machine, source, send, log, isConnected, onRepeat, countdown, onGameStart }) {
  let videoId = null;
  let game = 'idle'; // 'idle' | 'starting' | 'running'
  let videoState = 'paused';
  let score = null;
  let attempt = 0; // para descartar un arranque que se canceló
  let queue = null; // solo en el modo Favoritos
  let turn = 0; // para descartar un cambio de canción que ya quedó atrás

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
      hitFeedback(result);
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
    $('queue').hidden = !queue;
    if (queue) {
      $('queue-previous').disabled = !queue.hasPrevious() || game === 'starting';
      $('queue-next').disabled = !queue.hasNext() || game === 'starting';
      $('queue-shuffle').setAttribute('aria-pressed', queue.shuffled());
      $('queue-position').textContent = `${queue.position()} de ${queue.size}`;
    }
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
    if (!source) return notify('El juego solo funciona en la app Android');
    if (!isConnected()) return notify('Conecta la máquina desde Inicio');
    onGameStart();
    const mine = ++attempt;
    game = 'starting';
    $('notice').textContent = '';
    player.pause();
    render();
    // Con mapa no hace falta escuchar el audio
    const ready = song.hasMap() || await source.start();
    if (mine !== attempt) return;
    if (ready) {
      const counted = await countdown.run();
      if (mine !== attempt) return;
      if (!counted) return finish(); // se canceló tocando la pantalla
      await send(machine.startLightMode());
      if (mine !== attempt) return;
    } else {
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

  // summary: solo cuando la partida la termina la canción o el jugador
  function finish({ summary = false } = {}) {
    if (game === 'idle') return;
    const running = game === 'running';
    game = 'idle';
    attempt++;
    videoState = 'paused';
    countdown.cancel();
    music.stop();
    const newMap = running && song.stop();
    player.pause();
    keepAwake(false);
    if (running) {
      send(machine.stop());
    }
    render();
    if (running && summary) offerRepeat(newMap);
  }

  async function offerRepeat(newMap) {
    const played = videoId;
    const title = getSong(played).title || 'Canción';
    if (await showSummary({ title, score, newMap }) !== 'repeat' || played !== videoId) return;
    await onRepeat();
    start();
  }

  function select(id, title) {
    videoId = id;
    score = null;
    videoState = 'paused';
    $('notice').textContent = '';
    openSong(id, title);
    render();
    return player.load(id);
  }

  // Cambia a otra canción de la cola y la pone a sonar (y a jugar, si se puede)
  async function playQueued(id) {
    finish();
    const mine = ++turn;
    await select(id);
    if (mine !== turn) return;
    if (source && isConnected()) return start();
    player.resume();
  }

  // Lo que pasa en el video (también con sus propios controles)
  function onState(state) {
    if (game === 'starting') return;
    if (state === 'ended') {
      if (!queue?.hasNext()) return finish({ summary: true });
      // Entre canciones de la cola no se muestra resumen, para no cortar el juego
      return playQueued(queue.next());
    }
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
    finish({ summary: true });
  };
  $('favorite').onclick = () => {
    if (!videoId) return;
    toggleFavorite(videoId);
    render();
  };
  $('map-delete').onclick = () => { finish(); deleteMap(videoId); render(); };
  $('queue-next').onclick = () => { const id = queue?.next(); if (id) playQueued(id); };
  $('queue-previous').onclick = () => { const id = queue?.previous(); if (id) playQueued(id); };
  $('queue-shuffle').onclick = () => { queue?.toggleShuffle(); render(); };
  $('level').value = getSetting('level', 'easy');
  $('offset').value = getSetting('offset', 0);
  $('offset-value').textContent = offset();
  $('offset').oninput = () => {
    $('offset-value').textContent = offset();
    setSetting('offset', offset());
    music.setLead(travel() + offset());
  };

  return {
    // Modo Favoritos: reproduce las canciones una tras otra
    playQueue(ids) {
      queue = createQueue(ids);
      return playQueued(queue.current());
    },
    open({ id, title }) {
      // Elegir una canción aparte sale de la cola
      queue = null;
      turn++;
      // Volver a la canción en curso no la reinicia
      if (id === videoId && active()) return render();
      finish();
      select(id, title);
    },
    // Al salir de la pantalla la canción y la partida siguen
    refresh: render,
    finish,
    // Para la sesión: qué se está jugando, y pausar o continuar
    activity: () => ({
      active: game === 'running' && videoState === 'playing',
      mode: queue ? 'Favoritos' : 'Canción',
      song: videoId,
    }),
    pause: () => player.pause(),
    resume: () => (game === 'running' ? player.resume() : start()),
    // Para cuando otra pantalla necesita el audio o la máquina
    stop() {
      finish();
      player.pause();
    },
    beat: now => song.beat(now),
    report: report => music.report(report),
  };
}
