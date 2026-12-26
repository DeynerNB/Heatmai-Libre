export function showSummary(element, { title, rows }) {
  element.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = title;
  element.append(heading);
  for (const [label, value] of rows) {
    const line = document.createElement('p');
    line.textContent = `${label}: ${value}`;
    element.append(line);
  }
  element.hidden = false;
}

export const formatTime = ms => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
