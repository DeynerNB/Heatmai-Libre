# Heatmai libre

App para usar la máquina Heatmai por Bluetooth (web y Android con Capacitor).

## Estructura
- `src/`: página (HTML, CSS y JS en módulos)
- `android/`: proyecto Android y plugin de captura de audio
- `tests/`: pruebas del protocolo y los juegos

## Compilar
GitHub Actions genera el APK en cada push: pestaña **Actions**, artefacto `heatmai-libre-apk`.

En local se necesita Node 24: `npm ci`, `npm test`, `npm start` (versión web).
