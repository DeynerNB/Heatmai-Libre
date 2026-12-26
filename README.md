# Heatmai libre

Página web para usar la máquina Heatmai por Bluetooth, sin compilación ni dependencias.

## Estructura
- `js/config.js`: UUID, zonas y tiempos
- `js/device/`: protocolo, Bluetooth y máquina
- `js/core/`: eventos y conteo de sesión
- `js/modes/`: modos de juego (uno por archivo)
- `js/ui/`: componentes de pantalla
- `css/`: estilos

## Uso
- Probar el protocolo: `npm test`
- Servidor local: `npm start` y abrir http://localhost:8000
- Publicar: GitHub Pages desde `main`, carpeta raíz. No abre con doble clic (los módulos necesitan un servidor).

## Pendiente (ver "Laboratorio de luces")
- Usar las luces dentro de los juegos
- No se conoce un comando para apagar la máquina
