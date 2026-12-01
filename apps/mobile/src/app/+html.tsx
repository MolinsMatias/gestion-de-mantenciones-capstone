import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import React from 'react';

/**
 * Root HTML layout for web output.
 * Configura la versión web como una PWA móvil instalable (standalone),
 * y permite que el contenido cubra el viewport y sus áreas seguras.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <title>Bowling Services</title>
        <meta
          name="description"
          content="Gestión técnica de mantenciones de maquinaria para Bowling Services"
        />
        {/* El fondo cubre las áreas seguras; el contenido gestiona sus propios insets. Bloquea el zoom y superpone el teclado virtual sobre el visualViewport sin redimensionar el layout en móviles/PWA. */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-visual"
        />

        {/* Enlace al Web App Manifest para instalación PWA */}
        <link rel="manifest" href="/manifest.json" />

        {/* Metadatos PWA para Android / Chrome */}
        <meta name="color-scheme" content="dark" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#07172C" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#07172C" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#07172C" />

        {/* Metadatos PWA para iOS Safari (Añadir a pantalla de inicio) */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Bowling Services" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon-precomposed" href="/apple-touch-icon-precomposed.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <meta name="format-detection" content="telephone=no" />

        <ScrollViewStyleReset />

        {/* Estilos web para altura completa y comportamiento nativo móvil */}
        <style dangerouslySetInnerHTML={{ __html: responsivePWAStyles }} />
      </head>
      <body>
        <div
          id="ios-status-bar-fill"
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 'env(safe-area-inset-top, 0px)',
            backgroundColor: '#07172C',
            zIndex: 99999,
            pointerEvents: 'none',
          }}
        />
        {children}
      </body>
    </html>
  );
}

const responsivePWAStyles = `
:root {
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
}

/* Usa la fuente del sistema sin descargar ni depender de fuentes personalizadas. */
html, body, #root, [dir="auto"], input, textarea, button, select {
  font-family: -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
}

/* Desactivar resaltado táctil y eliminar el retraso de 300ms en dispositivos táctiles */
* {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

/* El documento usa color-scheme oscuro y position: fixed; inset: 0 (sobrescribiendo
   ScrollViewStyleReset) para que en iOS PWA standalone con status-bar-style="default"
   la barra de estado permanezca oscura con texto blanco y el viewport llegue al borde inferior. */
html, body {
  position: fixed;
  inset: 0;
  width: 100%;
  height: auto !important;
  margin: 0;
  padding: 0;
  color-scheme: dark;
  background-color: #07172C !important;
  overflow: hidden;
  overscroll-behavior: none;
}

#root {
  /* Sigue el viewport disponible; el scroll y los insets viven dentro de Expo. */
  position: fixed;
  top: var(--keyboard-viewport-top, 0px);
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: auto !important;
  min-height: 0;
  display: flex;
  flex-direction: column;
  flex: 1;
  color-scheme: light;
  background-color: #f8fafc;
  overflow: hidden;
}

/* Evitar selección accidental de textos como en app nativa */
body {
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

input, textarea, [contenteditable="true"] {
  user-select: text !important;
  -webkit-user-select: text !important;
  -webkit-touch-callout: default !important;
  touch-action: auto;
}

/* Prevenir el auto-zoom de iOS Safari / WebKit al hacer foco en inputs (sucede cuando font-size < 16px) */
input,
textarea,
select {
  font-size: 16px !important;
}

/* En web/PWA, los TextInput de React Native renderizan como <input> o <textarea>.
   El feedback visual de foco se gestiona en los contenedores de componentes,
   por lo que eliminamos el contorno/halo nativo del navegador de forma global. */
input:focus,
textarea:focus,
select:focus {
  outline: none;
}
`;
