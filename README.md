# IPTV GRO

Aplicación web React + TypeScript + Vite para reproducir listas IPTV (M3U / M3U8 desde URL o archivo local) y servidores Xtream Codes en navegador y TV.

## Características

- **TV en Vivo, Películas (VOD) y Series**: Exploración por secciones, filtrado instantáneo por título o categoría y listado de episodios por temporada para cuentas Xtream Codes.
- **Gestión de Cuentas**: Soporte para enlaces M3U/M3U8, archivos locales `.m3u/.m3u8/.txt` y servidores Xtream Codes, con persistencia en `localStorage` y puente de compatibilidad CORS opcional.
- **Reproductor Integrado**: Reproducción en pantalla completa mediante `hls.js` para flujos HLS (`.m3u8`) y vídeo HTML5 nativo para MP4/MKV.

## Desarrollo

```bash
npm install
npm run dev
```
