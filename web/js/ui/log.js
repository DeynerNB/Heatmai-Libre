export function createLog(element, copyButton) {
  copyButton.onclick = () => navigator.clipboard.writeText(element.textContent);
  return function log(text) {
    element.textContent += `${new Date().toLocaleTimeString()} ${text}\n`;
    element.scrollTop = element.scrollHeight;
  };
}
