# Arquitectura de Pet House

```mermaid
flowchart LR
    C["Navegador · cliente, veterinario o administrador"]
    W["Next.js · Vercel · vistas y reescritura /api"]
    A["Express · Render · validación, roles y reglas de negocio"]
    P[("PostgreSQL · Render")]
    C -->|"HTTPS · sesión HttpOnly"| W
    W -->|"HTTPS · reescritura de /api"| A
    A -->|"Prisma y pg · red privada de Render"| P
```

`web/` y `api/` tienen sus propios manifiestos, lockfiles y comandos. El navegador pide `/api/*` a Next.js y su reescritura envía la solicitud a Express. El backend sigue siendo una aplicación independiente y puede diagnosticarse desde su endpoint propio `/health`. El navegador nunca recibe la URL de PostgreSQL ni el secreto JWT.

## Flujo de una reserva

1. El cliente inicia sesión. Express verifica el hash bcrypt y establece una cookie con el JWT firmado. Cada solicitud autenticada vuelve a consultar la cuenta y su estado.
2. Next.js muestra las mascotas propias, los servicios activos y los turnos futuros disponibles. Envía los identificadores elegidos a Express.
3. Una transacción serializable valida cliente, mascota, servicio y turno. PostgreSQL conserva un solo registro activo por turno mediante un índice único parcial.
4. Una cancelación actualiza el estado en la misma tabla. Si la cita estaba reservada, el turno vuelve a ofrecerse. Las cancelaciones del cliente requieren al menos dos horas.
5. A partir del inicio de la cita, el veterinario asignado puede guardar el historial. La primera escritura completa la cita en la misma transacción. Las vacunas pertenecen a ese historial.

## Controles y alcance

- La API verifica los roles y el alcance de cada recurso. La interfaz también carga el panel correspondiente.
- El cliente ve solo registros propios publicados. Las notas internas quedan restringidas al veterinario asignado. La administración supervisa citas y estadísticas.
- El backend acepta orígenes explícitos, valida entradas JSON con Zod y devuelve errores centralizados. Las cookies de producción son `Secure`, `HttpOnly`, `SameSite=Lax` y tienen una vida de ocho horas. El cierre limpia la cookie. Desactivar la cuenta invalida su acceso en la siguiente solicitud.
- Los turnos duran 30 minutos. Las horas se almacenan como instantes y se muestran en `America/Lima`. Las fechas clínicas se guardan como fechas de calendario.
- Los precios son referenciales en soles. El sistema no procesa pagos.
