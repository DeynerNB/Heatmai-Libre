// Cola de reproducción: recorre las canciones en orden o al azar
export function createQueue(ids, { random = Math.random } = {}) {
  const original = [...ids];
  let order = [...original];
  let index = 0;
  let shuffled = false;

  function move(step) {
    if (!order[index + step]) return null;
    index += step;
    return order[index];
  }

  return {
    current: () => order[index],
    position: () => index + 1,
    size: order.length,
    hasNext: () => index < order.length - 1,
    hasPrevious: () => index > 0,
    next: () => move(1),
    previous: () => move(-1),
    shuffled: () => shuffled,
    // Al mezclar, la canción actual queda primera y después van todas las demás
    toggleShuffle() {
      const current = order[index];
      shuffled = !shuffled;
      if (!shuffled) {
        order = [...original];
        index = order.indexOf(current);
        return;
      }
      const rest = original.filter(id => id !== current);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      order = [current, ...rest];
      index = 0;
    },
  };
}
