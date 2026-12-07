# Arquitectura del sistema de mantenciones

Bowling Services · Capstone 2026 · Revisión estática del commit `a389d17`, 1 de diciembre de 2026.

![Diagrama de arquitectura del sistema de mantenciones](diagrama-arquitectura.png)

[Abrir la fuente editable en diagrams.net](diagrama-arquitectura.drawio).

El diagrama muestra quién usa cada aplicación, qué información intercambian con Supabase y dónde se guardan los registros. Usa la paleta de Bowling Services y distingue el backend con un acento verde. Los logotipos de las tecnologías están incrustados en el archivo editable. [Devicon](https://github.com/devicons/devicon) · [Simple Icons](https://simpleicons.org/).

## Arquitectura general

El monorepo contiene dos clientes TypeScript y un backend compartido. La aplicación móvil está orientada al trabajo del técnico en terreno y el panel web a la administración. Ambos usan `supabase-js` para acceder a Auth, a la Data API de Postgres, a Storage y a Edge Functions. Las operaciones sobre datos se reparten entre consultas directas, funciones SQL invocadas por RPC y políticas de acceso por fila (RLS). Las Edge Functions concentran los flujos de identidad que requieren acceso privilegiado.

| Componente | Arquitectura y responsabilidades | Evidencia del repositorio |
| --- | --- | --- |
| **Móvil** | Expo, React Native, Expo Router y NativeWind. Las pantallas usan providers de sesión, red y local activo. Los servicios encapsulan lectura de catálogos, escaneo QR, pautas, registro de mantenciones, historial y evidencias. AsyncStorage conserva datos de trabajo, borradores con tiempo acumulado y una cola de envíos por técnico. | [Rutas](../../apps/mobile/src/app), [providers](../../apps/mobile/src/providers), [servicios](../../apps/mobile/src/services) |
| **Web** | SPA en Vue 3 y Vite con Vue Router, Pinia y PrimeVue. El router valida la sesión y el perfil administrador. Las vistas cubren monitor, locales, máquinas, pautas, técnicos, historial e informes. La generación de etiquetas QR y archivos PDF/XLSX ocurre en el navegador sobre los datos que obtiene el panel. | [Router](../../apps/web/src/router/index.ts), [vistas](../../apps/web/src/views), [servicios](../../apps/web/src/services), [utilidades de exportación](../../apps/web/src/utils/exportar-historial.ts) y [QR](../../apps/web/src/utils/maquina-qr.ts) |
| **Supabase** | Auth administra credenciales y sesiones vinculadas al perfil `usuario`. PostgreSQL conserva datos del negocio, estados y referencias a archivos. Las migraciones revisadas incluyen versionado de pautas, ciclo de catálogos, indicadores, exportación y permisos. Storage conserva archivos, y las Edge Functions en Deno implementan ingreso por RUN, recuperación y alta de técnicos. | [Edge Functions](../../apps/supabase/functions), [migraciones](../../apps/supabase/migrations), [configuración local](../../apps/supabase/config.toml) |

## Flujos principales

1. **Ingreso y recuperación.** Los dos clientes envían el RUN a `login-run`. La función consulta el perfil activo, resuelve el correo asociado y autentica con Supabase Auth. El cliente instala los tokens devueltos. `recover-password` aplica límites de intentos y solicita a Auth el envío del correo de recuperación. El alta administrativa usa `crear-tecnico`, que verifica al actor y crea la cuenta de Auth y su perfil. [Ingreso](../../apps/supabase/functions/login-run/index.ts) · [Recuperación](../../apps/supabase/functions/recover-password/index.ts) · [Alta de técnicos](../../apps/supabase/functions/crear-tecnico/index.ts)
2. **Trabajo en terreno.** El técnico selecciona un local y puede identificar la máquina por QR. La app consulta la pauta activa de la categoría y conserva datos para trabajar sin conexión tras preparar el caché. En la PWA, el service worker guarda recursos de la aplicación y permite usar el lector QR con WASM local. El borrador se guarda en AsyncStorage y se recupera al retomar el trabajo. [Máquinas y caché](../../apps/mobile/src/services/machines.ts) · [Lector QR web](../../apps/mobile/src/services/web-qr-scanner.web.ts) · [Service worker](../../apps/mobile/scripts/generate-service-worker.cjs)
3. **Cola, sincronización y evidencias.** La app persiste la mantención finalizada en una cola local. Al enviar, reutiliza el identificador de la mantención, escribe cabecera y respuestas, sube las fotos cuando corresponde y llama a `submit_maintenance`. El pendiente se retira después de completar el envío. Hay reintentos con conexión y la aplicación activa. Las fotos van a Storage, sus referencias a la tabla `evidencia` y la visualización remota usa URLs firmadas. [Envío de mantención](../../apps/mobile/src/services/checklists.ts#L253) · [Reintentos](../../apps/mobile/src/components/maintenance/pending-maintenance-sync.tsx) · [Evidencias móvil](../../apps/mobile/src/services/evidences.ts) · [Evidencias web](../../apps/web/src/services/mantencion.service.ts#L200)
4. **Seguimiento administrativo.** El panel consulta catálogos e historial mediante la Data API. Usa RPC para operaciones como indicadores, gestión de versiones de pautas y exportación del historial. El técnico y el administrador trabajan sobre el mismo modelo de mantenciones y máquinas, con consultas adaptadas a cada interfaz. [Monitor](../../apps/web/src/services/monitor.service.ts) · [Pautas](../../apps/web/src/services/pauta.service.ts) · [Exportación](../../apps/web/src/services/exportacion.service.ts) · [Historial móvil](../../apps/mobile/src/services/maintenance-history.ts)

## Configuración de despliegue

- **Android.** EAS configura un APK de distribución interna para `preview` y un App Bundle para `production`. [Configuración EAS](../../apps/mobile/eas.json)
- **PWA técnica.** El repositorio define exportación web de Expo, generación de service worker y configuración para Vercel. Las reglas del proyecto identifican la PWA como canal para iOS. [Build web](../../apps/mobile/package.json) · [Vercel](../../apps/mobile/vercel.json) · [Canales móviles](../../apps/AGENTS.md)
- **Panel web.** Vite genera el build de la SPA y Vue Router utiliza el historial del navegador. El proveedor del panel queda por confirmar. [Build](../../apps/web/package.json) · [Router](../../apps/web/src/router/index.ts)

## Hallazgos y validación pendiente

| Hallazgo | Implicación |
| --- | --- |
| **El contrato del backend está documentado parcialmente por las migraciones.** El historial SQL modifica tablas ya existentes y la definición de `submit_maintenance` no aparece entre los archivos versionados. | La capacidad de reconstruir una instancia desde cero y el contrato de cierre de mantención quedan por verificar. [Migraciones](../../apps/supabase/migrations) · [Llamada de cierre](../../apps/mobile/src/services/checklists.ts#L315) |
| **El cierre cruza varias operaciones remotas.** El cliente escribe cabecera, respuestas, fotos y referencias antes de invocar la RPC final. | La cola conserva registros pendientes de reintento. La consistencia de un reenvío tras una interrupción en cada etapa requiere una prueba de integración. [Servicio de envío](../../apps/mobile/src/services/checklists.ts#L253) · [Carga de fotos](../../apps/mobile/src/services/evidences.ts#L75) |
| **La lectura de evidencias tiene un alcance amplio en el SQL revisado.** La política `SELECT` de Storage comprueba el bucket y el perfil operativo. Su predicado no vincula la lectura con el técnico propietario ni con el local. | Conviene contrastar el alcance efectivo de lectura con la regla de negocio para técnicos y administradores. [Políticas de evidencias](../../apps/supabase/migrations/20261130235500_evidencias_mantencion_storage.sql#L18) |

La revisión se basa en el código y la configuración versionados. Quedan por confirmar el estado de los despliegues, las políticas efectivas de la instancia y un recorrido completo de sincronización en Android y Safari.
