# PHR-Front

Frontend web del **Sistema de Historia Clínica Personal (PHR)**. Este repositorio tiene solo la web; la API vive en [PHR-Back](https://github.com/Diegonr1791/PHR-Back).

La web está pensada **solo para escritorio** (ancho mínimo 1024 px). La app mobile se hace aparte, más adelante, en React Native.

> Rama de trabajo: `develop`. Ver [CONTRIBUTING.md](CONTRIBUTING.md).
>
> Estado: Fase 8 en curso. Ya están el ingreso con email y con Google, el registro, el consentimiento, el cambio de contraseña (obligatorio y desde el perfil), la edición del perfil, la protección de rutas y el layout con sidebar. El panel de administración (listado y detalle de usuarios) ya está. La pantalla "Estado del sistema" quedó en `/estado`.

---

## Índice

1. [Stack](#stack)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Cómo habla con la API](#cómo-habla-con-la-api)
4. [Requisitos](#requisitos)
5. [Levantar el proyecto en local](#levantar-el-proyecto-en-local)
6. [Probar el Worker en local](#probar-el-worker-en-local)
7. [Variables de entorno](#variables-de-entorno)
8. [Scripts disponibles](#scripts-disponibles)
9. [Sistema de diseño](#sistema-de-diseño)
10. [Ambientes y despliegue](#ambientes-y-despliegue)
11. [Problemas comunes](#problemas-comunes)
12. [Cómo contribuir](#cómo-contribuir)

---

## Stack

| Pieza                          | Herramienta                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| Lenguaje                       | TypeScript 6                                                                         |
| UI                             | React 19                                                                             |
| Build y servidor de desarrollo | Vite 8                                                                               |
| Estilos                        | Tailwind CSS 4 + componentes estilo shadcn/ui                                        |
| Ruteo                          | React Router 8                                                                       |
| Datos del servidor             | TanStack Query 5 + Axios                                                             |
| Íconos                         | lucide-react                                                                         |
| Tipografías                    | Source Serif 4 (títulos) y Source Sans 3 (texto), servidas localmente con Fontsource |
| Tests                          | Vitest + Testing Library + jsdom                                                     |
| Lint y formato                 | ESLint + Prettier                                                                    |
| Hosting                        | Cloudflare Workers (assets estáticos + proxy a la API)                               |

## Estructura del proyecto

```
phr-front/
├── worker/
│   └── index.ts             # Worker de Cloudflare: proxy same-origin de /api/* a Render
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx             # Punto de entrada: fuentes, estilos y montaje de React
│   ├── app/
│   │   ├── layout/          # Layout con sesión: sidebar desplegable y aviso legal
│   │   ├── providers.tsx    # Providers globales (TanStack Query)
│   │   └── router.tsx       # Definición de rutas y guards
│   ├── components/          # Estados de pantalla (carga, servidor despertando, error)
│   │   └── ui/              # Componentes base (Button, Card...) estilo shadcn/ui
│   ├── features/            # Una carpeta por funcionalidad: api, hooks, pantallas y tests
│   │   ├── auth/            # Sesión, logout y protección de rutas
│   │   ├── health/          # Estado del sistema (/estado)
│   │   ├── medication/      # Medicación por visita médica
│   │   ├── studies/         # Estudios médicos: subida de archivos y avance de la lectura
│   │   └── ...
│   ├── lib/
│   │   ├── api.ts           # Cliente Axios (baseURL /api, withCredentials y CSRF)
│   │   ├── api-error.ts     # Códigos de error de la API -> mensajes en español
│   │   ├── query-client.ts  # Configuración de TanStack Query
│   │   └── utils.ts         # cn() para combinar clases de Tailwind
│   ├── pages/               # Pantallas que no pertenecen a una feature (404)
│   ├── styles/globals.css   # Tokens del diseño Editorial y tema oscuro
│   └── test/setup.ts        # Configuración común de los tests
├── components.json          # Configuración del CLI de shadcn/ui
├── vite.config.ts           # Vite, proxy de /api y Vitest
├── eslint.config.js
└── tsconfig*.json           # TypeScript: app, archivos de Node y Functions por separado
```

## Cómo habla con la API

El navegador **siempre** llama a la API en el mismo dominio de la web, bajo `/api`. Así la cookie de sesión (httpOnly) es de primera parte y no hace falta CORS.

| Ambiente              | Quién atiende `/api/*`              | A dónde lo manda                                          |
| --------------------- | ----------------------------------- | --------------------------------------------------------- |
| Local (`npm run dev`) | El proxy de Vite (`vite.config.ts`) | `http://localhost:8000/*`                                 |
| Staging               | El Worker `worker/index.ts`         | `BACKEND_URL/*` en Render, con el header `X-Proxy-Secret` |

En los dos casos se quita el prefijo `/api`: `/api/health` llega al backend como `/health`.

## Requisitos

| Herramienta                    | Versión                                   | Para qué                                               |
| ------------------------------ | ----------------------------------------- | ------------------------------------------------------ |
| [Git](https://git-scm.com/)    | cualquiera reciente                       | Clonar el repo                                         |
| [Node.js](https://nodejs.org/) | 22.12 o superior (hay un `.nvmrc` con 22) | Correr Vite, los tests y Wrangler. Trae `npm` incluido |
| PHR-Back levantado             | ver su README                             | Que la pantalla tenga una API a la cual consultar      |

Si usás [nvm](https://github.com/nvm-sh/nvm), podés instalar y activar la versión correcta con:

```bash
nvm install
nvm use
```

`nvm install` lee `.nvmrc` e instala Node 22 si no lo tenés; `nvm use` lo activa en la terminal actual.

Comprobá las versiones:

```bash
node --version
npm --version
```

`node` tiene que mostrar `v22.12.0` o mayor.

## Levantar el proyecto en local

**1. Levantar el backend**

Seguí la sección "Levantar el proyecto en local" del README de [PHR-Back](https://github.com/Diegonr1791/PHR-Back#levantar-el-proyecto-en-local). Al terminar, `http://localhost:8000/health` tiene que responder `{"status":"ok"}`.

El frontend funciona sin el backend, pero la pantalla va a mostrar "Sin respuesta".

**2. Clonar el repositorio y entrar a la carpeta**

```bash
git clone https://github.com/Diegonr1791/PHR-Front.git
cd PHR-Front
git switch develop
```

Descarga el código en una carpeta `PHR-Front`, te posiciona dentro y cambia a `develop`, la rama de trabajo.

**3. Instalar las dependencias**

```bash
npm ci
```

Instala exactamente las versiones de `package-lock.json` en `node_modules/`. Se usa `npm ci` (y no `npm install`) para no modificar el lock por accidente. Volvé a correrlo cada vez que cambie `package-lock.json`.

**4. (Opcional) Variables de entorno**

```bash
cp .env.example .env.local
```

Solo hace falta si tu backend no está en `http://localhost:8000`. En ese caso editá `VITE_API_PROXY_TARGET` en `.env.local`. Ese archivo no se sube al repo.

**5. Levantar el servidor de desarrollo**

```bash
npm run dev
```

Arranca Vite en <http://localhost:5173>. Cada cambio que guardes se ve al instante en el navegador, sin recargar (hot reload). Las llamadas a `/api` se reenvían al backend.

**6. Probar que funciona**

Abrí <http://localhost:5173/estado>. Tenés que ver la pantalla "Estado del sistema" con:

- **API: En línea**, si el backend responde.
- **Base de datos: Conectada**, si además el backend llega a Postgres.

Desde la terminal también podés probar el proxy:

```bash
curl http://localhost:5173/api/health
```

Si responde `{"status":"ok"}`, el proxy de Vite llega al backend.

**7. Apagar**

`Ctrl + C` en la terminal donde corre `npm run dev`.

### Resumen rápido (ya configurado)

```bash
# Con el backend ya levantado
npm run dev
```

## Probar el Worker en local

Esto no hace falta para el desarrollo diario. Sirve para probar el proxy que se usa en staging antes de desplegar.

**1. Crear el archivo de variables del Worker**

```bash
cp .dev.vars.example .dev.vars
```

`.dev.vars` es el equivalente a `.env` para Wrangler. Define `BACKEND_URL` (a dónde reenviar, pisa el valor de `wrangler.jsonc`) y `PROXY_SECRET`. No se sube al repo.

**2. Compilar y servir como lo hace Cloudflare**

```bash
npm run worker:dev
```

Hace `npm run build` (genera `dist/`) y después `wrangler dev`, que emula Cloudflare en <http://localhost:8788> con la configuración de `wrangler.jsonc`: sirve los archivos de `dist/` y ejecuta `worker/index.ts` para `/api/*`.

**3. Probar**

```bash
curl http://localhost:8788/api/health
```

Si responde `{"status":"ok"}`, el Worker reenvió la petición al backend.

## Variables de entorno

**Frontend (Vite).** Van en `.env.local`. Ninguna es obligatoria.

| Variable                | Valor por defecto       | Descripción                                              |
| ----------------------- | ----------------------- | -------------------------------------------------------- |
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | A dónde reenvía Vite las llamadas a `/api` en desarrollo |

**Worker.** `BACKEND_URL` está en `wrangler.jsonc` (no es secreto). `PROXY_SECRET` se carga en el panel de Cloudflare como **Secret** (Settings → Variables and Secrets). En local, las dos van en `.dev.vars`.

| Variable       | Obligatoria | Descripción                                                                                                                                    |
| -------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `BACKEND_URL`  | Sí          | URL base de la API. En staging: `https://phr-back-staging.onrender.com`                                                                        |
| `PROXY_SECRET` | Sí          | Secreto que se envía en `X-Proxy-Secret`. Debe ser igual al `PROXY_SECRET` del backend. En staging se carga como Secret en el panel del Worker |

## Scripts disponibles

| Comando                | Qué hace                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo con hot reload en el puerto 5173               |
| `npm run build`        | Chequea tipos (`tsc -b`) y genera la versión de producción en `dist/` |
| `npm run preview`      | Sirve `dist/` para revisar el build. No incluye el proxy de `/api`    |
| `npm run worker:dev`   | Build + emulador de Cloudflare con el Worker, en el puerto 8788       |
| `npm run typecheck`    | Solo chequeo de tipos, sin generar archivos                           |
| `npm run lint`         | ESLint sobre todo el proyecto                                         |
| `npm run format`       | Reescribe los archivos con el formato de Prettier                     |
| `npm run format:check` | Verifica el formato sin modificar nada (lo usa el CI)                 |
| `npm test`             | Corre todos los tests una vez                                         |
| `npm run test:watch`   | Corre los tests y los repite al guardar cambios                       |

Antes de cada push conviene correr lo mismo que corre el CI en GitHub Actions (`.github/workflows/ci.yml`) en cada PR a `develop` o `main`:

```bash
npm run lint && npm run typecheck && npm run format:check && npm test && npm run build
```

## Sistema de diseño

Se usa el sistema **Editorial** aprobado en el prototipo (Fase 2). Los tokens están en `src/styles/globals.css` y Tailwind los expone como clases (`bg-primary`, `text-muted-foreground`, `bg-surface`, etc.).

| Token              | Claro     | Oscuro    | Uso                               |
| ------------------ | --------- | --------- | --------------------------------- |
| `background`       | `#FBFBF9` | `#151614` | Fondo general                     |
| `surface`          | `#F1F1ED` | `#1E201D` | Paneles y fondos secundarios      |
| `border`           | `#D6D6CF` | `#363A34` | Bordes y divisores                |
| `foreground`       | `#1E1E1B` | `#ECECE6` | Texto principal                   |
| `muted-foreground` | `#55554F` | `#A9AAA1` | Texto secundario                  |
| `primary`          | `#2E6B4F` | `#7FBF9F` | Acciones principales y estados OK |
| `primary-tint`     | `#E3ECE7` | `#243029` | Ítem activo del sidebar, avatares |
| `warning`          | `#8A5300` | `#D9A35A` | Advertencias                      |
| `destructive`      | `#A8321F` | `#E07A66` | Errores y acciones de desactivar  |

- Títulos con `font-serif` (Source Serif 4) y texto con `font-sans` (Source Sans 3).
- Radio de 6 px en controles y 10 px en tarjetas. Botones e inputs de 44 px de alto.
- El modo oscuro se activa agregando la clase `dark` al `<html>`.

Para sumar componentes de shadcn/ui:

```bash
npx shadcn@latest add input
```

El CLI lee `components.json` y crea el componente en `src/components/ui/`, ya usando los tokens del proyecto.

## Ambientes y despliegue

| Ambiente | Web                                                     | API                         |
| -------- | ------------------------------------------------------- | --------------------------- |
| Local    | `npm run dev` (puerto 5173)                             | PHR-Back en el puerto 8000  |
| Staging  | Cloudflare Workers (`phr-staging.<cuenta>.workers.dev`) | Render, a través del Worker |

Cloudflare Workers Builds está conectado a este repo: en cada push a `develop` ejecuta `npm run build` y `npx wrangler deploy`, que publica `dist/` y el Worker según `wrangler.jsonc`. El `name` de `wrangler.jsonc` tiene que coincidir con el del Worker en el panel.

## Problemas comunes

**La pantalla muestra "API: Sin respuesta".** El backend no está levantado o no está en el puerto 8000. Probá `curl http://localhost:8000/health`. Si tu backend corre en otro puerto, configurá `VITE_API_PROXY_TARGET` en `.env.local` y reiniciá `npm run dev`.

**"API: En línea" pero "Base de datos: No disponible".** El backend responde pero no llega a Postgres. En PHR-Back corré `docker compose up -d db`.

**`Port 5173 is in use`.** Ya hay otro Vite corriendo. Cortalo, o Vite va a ofrecer otro puerto automáticamente.

**Errores raros después de cambiar de rama.** Puede que cambiaron las dependencias. Corré `npm ci` de nuevo.

**`npm run worker:dev` (o staging) responde `proxy_not_configured`.** Falta `PROXY_SECRET`: en local, en `.dev.vars`; en staging, como Secret en el panel del Worker. Ver [Probar el Worker en local](#probar-el-worker-en-local).

**El botón de Google no aparece o da error de origen.** En Google Cloud Console, en el cliente OAuth, el origen desde el que abrís la web tiene que estar en "Orígenes autorizados de JavaScript" (`http://localhost:5173` en local y la URL de staging). Sin `GOOGLE_CLIENT_ID` en el backend, la web oculta la opción de Google.

**Hice merge a `develop` y staging no se actualizó.** Revisá que el repo esté habilitado en GitHub → Settings → Applications → Cloudflare Workers and Pages. Cloudflare no procesa los push que se hicieron mientras no tenía acceso: se actualiza con el siguiente.

## Cómo contribuir

- [CONTRIBUTING.md](CONTRIBUTING.md): nombres de ramas, formato de commits y cómo abrir un Pull Request.
- [CLAUDE.md](CLAUDE.md): contexto del proyecto, arquitectura, reglas de diseño, de seguridad y de negocio. Es la guía que siguen los agentes de IA, y también sirve como referencia rápida para cualquiera que se sume.
