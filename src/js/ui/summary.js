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
