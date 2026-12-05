# API REST

Express expone las rutas desde su raíz. En el frontend se accede a las mismas rutas bajo `/api`. Las escrituras con datos reciben JSON. Las rutas protegidas leen la cookie de sesión del navegador.

| Método y ruta | Acceso | Resultado |
|---|---|---|
| GET /health | Público | Estado del backend y conectividad de la base |
| GET /services | Público | Servicios activos |
| POST /auth/register | Público | Crea cliente y sesión |
| POST /auth/login | Público | Abre sesión |
| POST /auth/logout | Público | Borra la cookie |
| GET /auth/me | Sesión | Cuenta autenticada |
| GET /dashboard | Sesión | Totales limitados según rol |
| GET /pets | Cliente y veterinario | Mascotas propias o de citas asignadas |
| POST /pets | Cliente | Registra mascota |
| PUT /pets/:id | Cliente propietario | Edita mascota activa |
| DELETE /pets/:id | Cliente propietario | Archiva mascota |
| GET /slots | Cliente | Turnos disponibles |
| GET /appointments | Sesión | Citas propias, asignadas o todas según rol |
| POST /appointments | Cliente | Reserva una cita |
| POST /appointments/:id/cancel | Cliente propietario o administrador | Cambia la cita a cancelada |
| GET /history | Cliente y veterinario | Registros propios publicados o consultas asignadas |
| PUT /appointments/:id/record | Veterinario asignado | Guarda historial y marca la atención |
| POST /appointments/:id/vaccinations | Veterinario asignado | Añade vacuna a un historial existente |
| GET, POST /admin/users | Administrador | Consulta y crea usuarios y veterinarios |
| PUT /admin/users/:id | Administrador | Edita nombre, correo, estado y especialidad |
| GET, POST /admin/services | Administrador | Consulta y crea servicios |
| PUT /admin/services/:id | Administrador | Edita o desactiva un servicio |
| GET, POST /admin/slots | Administrador | Consulta o abre turnos |
| PUT /admin/slots/:id | Administrador | Cierra o reabre un turno |
| POST /admin/schedule/batch | Administrador | Publica jornadas o aplica bloqueos por profesional, fechas, días y horas |
| GET /admin/overview | Administrador | Indicadores, actividad diaria y próximas atenciones |
| GET /admin/appointments | Administrador | Lista paginada con filtros de fecha, estado, servicio y profesional |
| GET /admin/appointments/:id/availability | Administrador | Candidatos para reasignar una cita según fecha, duración y profesional |
| PUT /admin/appointments/:id/assignment | Administrador | Reasigna o reprograma una reserva mediante el identificador del turno |
| GET /admin/pets | Administrador | Busca mascotas y titulares sin información clínica |
| GET /admin/reports | Administrador | Estadísticas por periodo, fecha programada, estado y servicio |
| GET, PUT /admin/settings | Administrador | Consulta y actualiza la ficha institucional interna |
| GET, PUT /admin/profile | Administrador | Consulta y actualiza el perfil de la cuenta actual |
| PUT /admin/profile/password | Administrador | Cambia la contraseña propia verificando la actual |

## Campos de escritura

| Recurso | Campos |
|---|---|
| Registro | `name`, `email`, `password` |
| Sesión | `email`, `password` |
| Alta administrativa | campos de registro, `role` (ADMIN, VET o CLIENT), `specialty` para VET |
| Edición de usuario | `name`, `active`, `specialty` para VET |
| Mascota | `name`, `species` (DOG, CAT u OTHER), `breed` opcional, `birthDate` opcional |
| Servicio | `name`, `description`, `priceCents`, `active` |
| Turno | `vetId`, `startsAt` ISO 8601 con zona; para editar, `active` |
| Reserva | `petId`, `serviceId`, `slotId`, `reason` |
| Historial | `diagnosis`, `treatment`, `notes` opcional, `published` |
| Vacuna | `name`, `batch`, `appliedOn`, `nextDueOn` opcional |

Las fechas sin hora usan `AAAA-MM-DD`. Las creaciones devuelven 201, las consultas y actualizaciones 200 y los cierres sin contenido 204. Los errores devuelven `{ "error": "mensaje" }` y pueden incluir `details` de validación. Los códigos relevantes son 400 (validación), 401 (sin sesión), 403 (acceso prohibido), 404 (recurso ausente o fuera del alcance), 409 (conflicto de datos o regla), 429 (límite de intentos) y 503 (base no disponible en el chequeo de salud).
