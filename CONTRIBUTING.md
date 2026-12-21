# Cómo contribuir

## Ramas

| Rama      | Qué tiene                                                   | Dónde corre               |
| --------- | ----------------------------------------------------------- | ------------------------- |
| `develop` | Rama de trabajo. Todo lo nuevo se integra acá               | Local y staging/QA        |
| `main`    | Versión estable. Solo recibe PRs de release desde `develop` | Producción (más adelante) |

Ninguna de las dos recibe pushes directos: todo entra por Pull Request y con el CI en verde.

```
feat/login-endpoint ──PR──▶ develop ──PR de release──▶ main
fix/email-case      ──PR──▶ develop
```

Las ramas de trabajo salen de `develop` y vuelven a `develop`:

| Prefijo     | Para qué                                  | Ejemplo                      |
| ----------- | ----------------------------------------- | ---------------------------- |
| `feat/`     | Funcionalidad nueva                       | `feat/login-page`            |
| `fix/`      | Corrección de un error                    | `fix/sidebar-focus`          |
| `chore/`    | Configuración, dependencias, tooling      | `chore/update-vite`          |
| `docs/`     | Solo documentación                        | `docs/readme-pages-function` |
| `refactor/` | Cambio interno sin cambiar comportamiento | `refactor/api-client`        |
| `test/`     | Solo tests                                | `test/admin-table`           |

Nombres de rama en inglés, en minúsculas y con guiones.

## Commits

Se usa [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), con el tipo en inglés y la descripción en español:

```
<tipo>(<alcance opcional>): <descripción en imperativo>
```

```
feat(auth): agrega la pantalla de login
fix(admin): corrige el foco del switch de estado
chore: actualiza dependencias
docs: explica cómo probar el Worker en local
test(profile): cubre el cambio de contraseña
```

Tipos: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `perf`, `style`. Si el cambio rompe compatibilidad, se agrega `!` después del tipo (`feat!: ...`) y se explica en el cuerpo.

## Pull Requests

1. Creá la rama desde `develop` actualizado:
   ```bash
   git switch develop
   git pull
   git switch -c feat/mi-cambio
   ```
2. Hacé commits chicos y con sentido.
3. Antes de abrir el PR, corré:
   ```bash
   npm run lint && npm run typecheck && npm run format:check && npm test && npm run build
   ```
4. Abrí el PR **contra `develop`** completando la plantilla: qué cambia, cómo se verificó y qué queda afuera. Si cambia algo visible, agregá una captura.
5. Se mergea cuando el CI está en verde.
6. Después de mergear, borrá la rama.

## Release a `main`

Cuando `develop` está probado en staging y se quiere pasar a producción, se abre un PR de `develop` a `main` titulado `release: <descripción>`. Se mergea con **merge commit** (no squash) para que `main` y `develop` compartan historia.

## CI

GitHub Actions (`.github/workflows/ci.yml`) corre en cada PR a `develop` o `main`, y en cada push a `develop`:

- **Lint, tipos y formato**: ESLint, `tsc -b` y Prettier.
- **Tests**: Vitest.
- **Build**: `npm run build`, el mismo que ejecuta Cloudflare Pages.

Si el CI falla, el PR no se mergea: se corrige en la misma rama y se vuelve a pushear. Para reproducirlo en local:

```bash
npm run lint && npm run typecheck && npm run format:check && npm test && npm run build
```
