# commits.md — Convención de commits atómicos

Todo cambio en este repositorio debe registrarse mediante **commits atómicos** siguiendo el estándar **Conventional Commits**.

## Reglas principales

1. **Un cambio lógico por commit:** cada commit debe representar una única unidad de trabajo coherente (una funcionalidad, una corrección, un refactor o una actualización de documentación). No mezcles cambios no relacionados en un mismo commit.
2. **Estado siempre funcional:** el proyecto debe compilar (`npm run build`) después de cada commit sin dejar código roto ni dependencias sin resolver.
3. **Documentación y tests en el mismo commit:** si un cambio modifica funcionalidades, esquemas de `localStorage` o flujos principales, incluye la actualización de `README.md` y las pruebas correspondientes dentro del mismo commit.
4. **Sin atribución de IA:** nunca agregues `Co-Authored-By` ni referencias a herramientas de IA en los mensajes de commit.

## Formato (Conventional Commits)

```text
<tipo>(<alcance opcional>): <descripción breve en imperativo>
```

### Tipos permitidos

- `feat`: nueva funcionalidad para el usuario.
- `fix`: corrección de un bug.
- `refactor`: reestructuración de código sin cambiar comportamiento.
- `style`: ajustes visuales/CSS o formato sin cambio de lógica.
- `docs`: cambios en documentación (`README.md`, `AGENTS.md`, `commits.md`, etc.).
- `chore`: tareas de mantenimiento, configuración o dependencias.
- `test`: agregado o corrección de pruebas.
- `perf`: mejoras de rendimiento.

### Ejemplos

- `feat(timer): add rest countdown notification`
- `fix(storage): preserve legacy backup keys on import`
- `docs(agents): reference atomic commit rules in commits.md`
