# Pruebas y exposición

## Cómo repetir las pruebas

1. Inicia PostgreSQL y configura `DATABASE_URL` en la API. Usa una base de desarrollo o pruebas.
2. En `api/`, ejecuta `npm ci`, `npm run generate`, `npm run migrate` y `npm test`. El test crea fixtures con identificadores aislados y los retira al finalizar.
3. En `web/`, ejecuta `npm ci` y `npm run build`. La compilación incluye TypeScript.
4. Ejecuta ambas aplicaciones y verifica en el navegador las operaciones del guion. El CI incluye la prueba de integración contra un servicio PostgreSQL 17.

| Verificación automática | Cobertura |
|---|---|
| Sesión y seguridad | Cookie, CORS, credenciales, registro limitado a cliente y permisos |
| Administración | Cuentas, especialidad, catálogo público, alta y cierre de turnos |
| Reservas | Propiedad, solicitudes simultáneas, restricción SQL, cancelación y reapertura |
| Clínica | Autoría, publicación, aislamiento entre titulares y veterinarios, vacunas y notas privadas |

## Guion para la exposición

1. **Portada y catálogo.** Abre la web, muestra servicios vigentes e inicia sesión como Camila.
2. **Cliente.** Abre **Mascotas**, registra una mascota de muestra y entra a **Citas**. Reserva y cancela un turno a más de dos horas. En **Historial y vacunas**, muestra la atención publicada de Luna.
3. **Veterinaria.** Inicia sesión como Ana, abre **Pacientes** y luego **Citas**. Para Luna, selecciona la cita con motivo *Evaluación de rutina para la demostración*. Registra diagnóstico y tratamiento ficticios, publica el registro y añade una vacuna ficticia.
4. **Visibilidad.** Regresa como Camila, encuentra esa atención y su vacuna en el historial. Las notas internas quedan reservadas. Verifica que Diego en su propia cuenta solo vea a Nube.
5. **Administración.** Muestra estadísticas, usuarios, servicios y horarios. Abre un turno con un veterinario y confirma que aparece en la reserva del cliente.
6. **Arquitectura y datos.** Presenta los dos diagramas. Explica cómo Express valida la identidad y cómo PostgreSQL impide que dos solicitudes ocupen el mismo turno.
7. **Despliegue.** Si los servicios están publicados, muestra la URL de Vercel y la verificación `/api/health`. Registra el resultado junto con el flujo de cada rol.

## Resultados del 3 de diciembre de 2026

La compilación de Next.js y TypeScript pasó. La migración y el seed se ejecutaron sobre una base nueva de PGlite, el motor PostgreSQL embebido. Las cuatro pruebas de la API pasaron, incluida la restricción SQL de citas duplicadas. La verificación HTTP contra Next.js cubrió catálogo, imagen, sesión de los tres roles, reserva, cancelación, publicación clínica, vacuna, privacidad de notas y salida. Docker Compose validó la configuración. El runtime de Docker y la interacción visual quedaron pendientes en este entorno.

### GitHub Actions

La [ejecución CI del commit inicial](https://github.com/CalepNeyra/pet-house/actions/runs/47236636823) terminó correctamente el 3 de diciembre de 2026, hora de Lima. El workflow aplicó la migración y cargó datos ficticios en un servicio de PostgreSQL 17 antes de ejecutar las pruebas de Express. También compiló Next.js con la comprobación de TypeScript.
