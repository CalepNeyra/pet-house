# Portal administrativo de PetHouse

La ruta es `/panel/administracion`. Ingresa mediante `/ingresar` con una cuenta administradora. Next.js valida la sesión antes de servir el portal. Express verifica el rol en todos los endpoints bajo `/admin`. Los diagnósticos, tratamientos, vacunas y notas internas siguen bajo el control del veterinario asignado.

## Demostración local

La cuenta es `admin-demo@pethouse.example`. La contraseña inicial de esta guía es `PetHouse-Admin-Local-2026!` y se usa exclusivamente en bases de prueba. En una base ya sembrada, el comando conserva la contraseña de la cuenta existente.

Con la API configurada y PostgreSQL local, desde `api/` en PowerShell:

```powershell
$env:NODE_ENV = 'development'
$env:DEMO_ADMIN_PASSWORD = 'PetHouse-Admin-Local-2026!'
npm run generate
npm run migrate
npm run seed:admin-demo
```

Puedes cargar pacientes y citas ficticias mediante el seed de desarrollo descrito en el README. En Docker local equivale a ejecutar `docker compose --profile app exec -e NODE_ENV=development -e DEMO_ADMIN_PASSWORD=PetHouse-Admin-Local-2026! api npm run seed:admin-demo`.

## Operación

- La vista de Inicio cuenta todas las citas con turno hoy, incluidos sus distintos estados. Los clientes y mascotas registrados incluyen cuentas inactivas y fichas archivadas. Los reportes agrupan por fecha del turno y estado actual en America/Lima.
- Gestión de citas permite filtrar y cancelar reservas, o reasignarlas directamente a un turno futuro. La lista de candidatos respeta la duración original, el profesional, la disponibilidad y los conflictos de la mascota. El cliente y el profesional asignado ven el cambio en sus portales.
- Los servicios inactivos se ocultan del catálogo y dejan de admitir nuevas reservas. Las reservas nuevas guardan el importe y la duración vigentes; las anteriores conservan sus 30 minutos y pueden carecer de un precio histórico. Las tarifas vigentes siguen expresadas en soles.
- Horarios publica jornadas por profesional, fechas y días de la semana, con descansos y bloqueos. La disponibilidad se materializa en intervalos reales de 30 minutos. Las citas pueden durar de 15 a 180 minutos, en múltiplos de 15, y necesitan todos los intervalos que ocupan. Una jornada puede abarcar hasta 31 días y aplicarse de nuevo para extenderla. Los bloqueos se pueden levantar por turno.
- Configuración guarda la ficha institucional interna. Los datos de contacto requieren confirmación y la publicación en el sitio público permanece separada.
- Las cuentas profesionales se crean desde Veterinarios. Los clientes pueden utilizar el registro público. Las cuentas se desactivan y las fichas clínicas se conservan. Mi perfil permite actualizar el nombre propio y cambiar la contraseña con verificación de la actual.

## Verificación local

Desde `api/`, ejecuta `npm test` con una base de pruebas migrada. Desde `web/`, ejecuta `npm run build`. Usa cuentas distintas para verificar los accesos de administración, veterinaria y cliente. Prueba publicar una jornada, reservar con el cliente y reasignar al segundo profesional desde Administración.
