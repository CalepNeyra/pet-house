# Portal veterinario de PetHouse

## Demostración local

La cuenta independiente usa `vet-demo@pethouse.example`. La contraseña de prueba que se usa en esta guía es `PetHouse-Vet-Local-2026!`. Estas credenciales pertenecen exclusivamente a bases de demostración. El comando conserva las contraseñas de las cuentas ya creadas.

Prepara la base local con las migraciones y, si deseas disponer de pacientes y citas para la demostración, carga primero los datos ficticios con `npm run seed` según el README. Luego, desde `api/` en PowerShell, ejecuta:

```powershell
$env:NODE_ENV = 'development'
$env:DEMO_VET_PASSWORD = 'PetHouse-Vet-Local-2026!'
npm run seed:vet-demo
```

Con el perfil local de Docker Compose, desde la raíz del proyecto:

```sh
docker compose --profile app exec -e DEMO_VET_PASSWORD=PetHouse-Vet-Local-2026! api npm run seed:vet-demo
```

Inicia sesión en `/ingresar`. La cuenta abre `/panel/veterinario`. Administración crea o activa las cuentas profesionales de uso normal. El registro público crea cuentas de cliente.

## Recorrido para la exposición

1. En **Inicio**, comprueba las citas del día, las atenciones pendientes, las atendidas y las próximas citas asignadas.
2. Abre **Consultas** y elige una cita pendiente cuya hora ya pasó. Guarda el diagnóstico, tratamiento e indicaciones. El registro queda en borrador y la cita pasa a atendida. Las notas internas se administran en su campo propio.
3. En la misma consulta, registra una vacuna y confirma **Publicar registro**. Desde la cuenta titular, abre **Historial clínico** y **Vacunas** para verificar que aparecen el registro y la dosis. Las notas internas son visibles para el veterinario asignado.
4. Retira la publicación para comprobar que el registro clínico y sus vacunas se ocultan en el portal cliente y siguen disponibles para el profesional asignado.
5. En **Pacientes**, abre la ficha de una mascota asignada. En **Mi perfil**, revisa el nombre, correo y especialidad de la cuenta administrada.

Express aplica autenticación, rol y alcance por profesional a cada consulta, publicación y vacuna. Next.js valida la sesión y el rol antes de servir el portal veterinario. La agenda utiliza la zona horaria de Lima.
