// Pitidos para avisar cambios de fase. Se crea con el primer toque del usuario.
let context;

export function beep(times = 1, frequency = 880) {
  context ??= new (window.AudioContext || window.webkitAudioContext)();
  context.resume();
  for (let i = 0; i < times; i++) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(context.destination);
    oscillator.start(context.currentTime + i * 0.25);
    oscillator.stop(context.currentTime + i * 0.25 + 0.15);
  }
}
