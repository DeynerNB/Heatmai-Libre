// Material Design Icons (Google)
import favorite from '@material-design-icons/svg/filled/favorite.svg';
import favoriteBorder from '@material-design-icons/svg/outlined/favorite_border.svg';
import home from '@material-design-icons/svg/outlined/home.svg';
import arrowDown from '@material-design-icons/svg/outlined/keyboard_arrow_down.svg';
import arrowLeft from '@material-design-icons/svg/outlined/keyboard_arrow_left.svg';
import arrowRight from '@material-design-icons/svg/outlined/keyboard_arrow_right.svg';
import pause from '@material-design-icons/svg/outlined/pause.svg';
import playArrow from '@material-design-icons/svg/outlined/play_arrow.svg';
import search from '@material-design-icons/svg/outlined/search.svg';
import settings from '@material-design-icons/svg/outlined/settings.svg';
import stop from '@material-design-icons/svg/outlined/stop.svg';
import bolt from '@material-design-icons/svg/filled/bolt.svg';
import stopFilled from '@material-design-icons/svg/filled/stop.svg';
import shuffle from '@material-design-icons/svg/outlined/shuffle.svg';
import skipNext from '@material-design-icons/svg/outlined/skip_next.svg';
import skipPrevious from '@material-design-icons/svg/outlined/skip_previous.svg';

const ICONS = {
  stop_filled: stopFilled,
  bolt,
  shuffle, skip_next: skipNext, skip_previous: skipPrevious,
  favorite, favorite_border: favoriteBorder, home, pause, search, settings, stop, play_arrow: playArrow,
  keyboard_arrow_down: arrowDown, keyboard_arrow_left: arrowLeft, keyboard_arrow_right: arrowRight,
};

export function setIcon(element, name) {
  element.innerHTML = ICONS[name];
}

// Rellena los data-icon y pone la flecha de cada fila de ajustes
export function applyIcons() {
  document.querySelectorAll('[data-icon]').forEach(e => setIcon(e, e.dataset.icon));
  document.querySelectorAll('details').forEach(details => {
    const arrow = document.createElement('span');
    const update = () => setIcon(arrow, details.open ? 'keyboard_arrow_down' : 'keyboard_arrow_right');
    update();
    details.addEventListener('toggle', update);
    details.querySelector('summary').prepend(arrow);
  });
}
