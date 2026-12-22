# CLAUDE.md — PHR-Front

Guía para quien trabaje en este repositorio, personas o agentes de IA. Leela antes de tocar código.

## Qué es este proyecto

Frontend web del **Sistema de Historia Clínica Personal (PHR)**: una aplicación de uso personal para guardar y consultar datos de salud, con un asistente basado en LLM (Gemini) en módulos futuros.

- Este repo es **solo la web de escritorio**. La API está en `Diegonr1791/PHR-Back`. La app mobile se hará aparte en React Native: **acá no se hace diseño responsive ni mobile**.
- Módulo actual del MVP: **Usuarios y Administración** (login, registro, cambio de contraseña, perfil, panel de administración).
- Roadmap por fases: 0 Cuentas, 1 Modelo y contrato, 2 Maquetado, 3 Repos, 4 CI, 5 Esqueleto en staging, 6 Backend auth, 7 Frontend usuario, 8 Admin, 9 Validación y cierre.
- El prototipo aprobado (Fase 2) es la referencia visual de cada pantalla y de sus estados de error y carga.

## Forma de trabajo

- **Se avanza paso a paso y con aprobación.** Antes de empezar un paso nuevo, proponelo y esperá el ok. No se despliega ni se cambia nada de staging sin aprobación explícita.
- Se trabaja sobre **`develop`**: las ramas `feat/*`, `fix/*`, etc. salen de `develop` y vuelven por **Pull Request a `develop`**. `develop` es lo que corre en staging/QA. `main` solo recibe PRs de release desde `develop`. Nunca se pushea directo a `develop` ni a `main`. Ver [CONTRIBUTING.md](CONTRIBUTING.md).
- El CI (`.github/workflows/ci.yml`) tiene que estar en verde para mergear.
- Antes de abrir un PR, corré los chequeos de la sección [Comandos](#comandos) y contá en la descripción cómo lo verificaste. Si cambia algo visible, adjuntá una captura.

## Idiomas

- **Código en inglés**: nombres de componentes, archivos, variables, funciones y tipos.
- **Comentarios en español**, como la documentación.
- **Interfaz en español de Argentina, con voseo**: "Ingresá", "Elegí una contraseña", "Tu cuenta". Mantené el tono del prototipo: claro, corto y sin tecnicismos.
- **Documentación, commits y PRs en español.**
- La API devuelve códigos de error en inglés (`invalid_credentials`, `email_taken`...). El frontend los traduce a mensajes en español en un único lugar. Nunca se muestra al usuario un código ni un mensaje técnico.

## Stack

TypeScript 6 estricto · React 19 · Vite 8 · Tailwind CSS 4 · componentes estilo shadcn/ui · React Router 8 · TanStack Query 5 · Axios · Vitest + Testing Library · ESLint + Prettier. Hosting en Cloudflare Workers: assets estáticos y un Worker que hace de proxy a la API.

## Comandos

```bash
npm ci                 # instalar dependencias
npm run dev            # servidor de desarrollo (puerto 5173, proxy /api -> localhost:8000)
npm run worker:dev     # build + emulador de Cloudflare con el Worker (puerto 8788)

npm run lint           # ESLint
npm run typecheck      # tipos
npm run format:check   # formato (npm run format para corregir)
npm test               # tests
npm run build          # build de producción
```

## Arquitectura

```
src/app/            -> providers y rutas
src/features/<x>/   -> todo lo de una funcionalidad: api.ts, hooks, pantallas, componentes y tests
src/components/ui/  -> componentes base genéricos (Button, Card, Input...), sin lógica de negocio
src/lib/            -> cliente HTTP, query client y utilidades
src/pages/          -> pantallas que no pertenecen a una feature (404)
src/styles/         -> tokens del diseño
worker/             -> Worker de Cloudflare (proxy de /api a Render). No es código del navegador
wrangler.jsonc      -> configuración del Worker y de los assets
public/_headers     -> headers de seguridad de la app (CSP y demás). Un servicio externo nuevo se agrega acá
```

- Las llamadas a la API viven en el `api.ts` de cada feature y siempre usan el cliente de `src/lib/api.ts`. Nunca se usa `fetch` ni se crea otra instancia de Axios.
- El estado del servidor se maneja **solo con TanStack Query**. No se copian respuestas de la API a `useState` ni a un store global.
- Imports con el alias `@/`. Nada de rutas relativas largas (`../../..`).

## Diseño: sistema "Editorial"

- Usá **solo los tokens** de `src/styles/globals.css` (`bg-background`, `bg-surface`, `text-muted-foreground`, `bg-primary`, `text-destructive`...). **Nada de colores hex sueltos ni de la paleta por defecto de Tailwind** (`blue-500`, `indigo-600`, etc.).
- Estética profesional y minimalista. **Evitá lo que hace parecer la web armada con IA**: gradientes, violetas e índigos, sombras grandes y difusas, glassmorphism, emojis en la interfaz, íconos decorativos de más y bordes muy redondeados.
- Títulos en serif (`font-serif`, Source Serif 4) y texto en sans (`font-sans`, Source Sans 3).
- Radio de 6 px en controles y 10 px en tarjetas. Botones e inputs de 44 px de alto. Texto base de 16 px.
- Navegación con **sidebar lateral desplegable** (248 px abierto, 72 px colapsado), con el ítem activo en `bg-primary-tint`.
- Solo escritorio: ancho mínimo de 1024 px. No agregues breakpoints para mobile.
- Cada pantalla tiene que contemplar sus estados: carga, vacío, error y "servidor despertando" (Render Free tarda hasta un minuto en arrancar).
- Para agregar un componente de shadcn/ui: `npx shadcn@latest add <componente>`, y después revisá que use solo los tokens.

## Accesibilidad

- Todo control interactivo se puede usar con teclado y tiene un foco visible.
- Los inputs tienen `<label>` asociado, y los errores se anuncian con `aria-describedby` o `role="alert"`.
- Los switches usan `role="switch"` con `aria-checked`.
- Contraste mínimo AA. El color nunca es la única señal de un estado: va acompañado de texto o ícono.
- Respetá `prefers-reduced-motion` en las animaciones.

## Seguridad y sesión

- La sesión es una **cookie httpOnly** que pone el backend. El frontend **nunca** guarda tokens ni datos sensibles en `localStorage`, `sessionStorage` ni en cookies propias.
- Las llamadas son same-origin (`/api`), con `withCredentials`. No se configura CORS ni se llama a la API por su URL de Render.
- Los métodos que modifican datos mandan el header `X-CSRF-Token` con el valor de la cookie `csrf_token`. Esto se centraliza en el cliente de `src/lib/api.ts`.
- La protección de rutas en el frontend es solo de experiencia de usuario. Quien decide los permisos es siempre el backend.
- No se loguean en la consola datos personales ni respuestas de la API.
- El Worker nunca expone `PROXY_SECRET` ni la URL del backend al navegador.

## Reglas de negocio visibles en la interfaz

- No existe "Eliminar": la acción es **Desactivar** (y Reactivar). En la tabla de administración, la columna Estado tiene un switch.
- El admin no puede desactivarse a sí mismo ni cambiar su propio rol: esos controles aparecen deshabilitados y con la explicación.
- La contraseña temporal que genera un admin se muestra **una sola vez**, con botón de copiar.
- El registro pide dos consentimientos obligatorios (términos, y tratamiento de datos de salud según la Ley 25.326 y su uso con Gemini).

## Tests

- Cada pantalla o componente con lógica lleva tests con Testing Library, buscando por rol y texto como lo haría un usuario. No se testean detalles de implementación.
- Se mockean las funciones de `api.ts` de la feature, no Axios.
- Nunca se saltea ni se desactiva un test para que el CI pase.

## Qué no hacer

- No agregar dependencias sin necesidad. Si hace falta una, se justifica en el PR.
- No usar `any`. Si un tipo es desconocido, se usa `unknown` y se valida.
- No meter lógica de negocio en `src/components/ui/`.
- No cambiar el contrato con la API sin coordinarlo con PHR-Back.
