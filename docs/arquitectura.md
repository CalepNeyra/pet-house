# Arquitectura de Pet House

```mermaid
flowchart LR
    C["Navegador · cliente, veterinario o administrador"]
    W["Vercel · web · Next.js y rutas /api/*"]
    A["Vercel · api · Express interno"]
    P[("PostgreSQL administrado")]
    C -->|"HTTPS · sesión HttpOnly"| W
    W -->|"PET_HOUSE_API_URL · enlace interno"| A
    A -->|"Prisma y pg · DATABASE_URL"| P
```

`web/` y `api/` se construyen por separado dentro del mismo proyecto de Vercel. El navegador pide `/api/*` a Next.js, que llama a Express con la URL inyectada en tiempo de ejecución. Express sigue verificando la sesión y los permisos. Las credenciales de PostgreSQL y el JWT permanecen en el servidor. La alternativa con Express en Render y el desarrollo local usan `API_ORIGIN`.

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
- La agenda se administra en intervalos de 30 minutos. Cada servicio tiene una duración configurable de 15 a 180 minutos y la reserva exige disponibilidad continua para toda la atención. Las horas se almacenan como instantes y se muestran en `America/Lima`. Las fechas clínicas se guardan como fechas de calendario.
- Los precios son referenciales en soles. El sistema no procesa pagos.
