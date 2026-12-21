# Cómo contribuir

## Ramas

`main` siempre tiene código funcionando y es lo que se despliega. No se pushea directo a `main`: todo entra por Pull Request.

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
docs: explica cómo probar la Pages Function
test(profile): cubre el cambio de contraseña
```

Tipos: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `perf`, `style`. Si el cambio rompe compatibilidad, se agrega `!` después del tipo (`feat!: ...`) y se explica en el cuerpo.

## Pull Requests

1. Creá la rama desde `main` actualizado.
2. Hacé commits chicos y con sentido.
3. Antes de abrir el PR, corré:
   ```bash
   npm run lint && npm run typecheck && npm run format:check && npm test && npm run build
   ```
4. Abrí el PR completando la plantilla: qué cambia, cómo se verificó y qué queda afuera. Si cambia algo visible, agregá una captura.
5. Se mergea cuando el CI está en verde y el PR está aprobado.
6. Después de mergear, borrá la rama.
