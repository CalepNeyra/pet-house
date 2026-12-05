# Pet House

Sistema integral de gestión veterinaria para el Laboratorio N.º 16 de TECSUP. La exposición está prevista para el 5 de diciembre de 2026.

Pet House permite que los clientes gestionen mascotas y reservas, que los veterinarios registren atenciones y vacunas, y que la administración gestione el catálogo, las cuentas y los horarios.

## Aplicaciones

| Carpeta | Tecnología | Dirección local |
|---|---|---|
| `web/` | Next.js, TypeScript, Tailwind CSS | http://localhost:3000 |
| `api/` | Node.js, Express, Prisma, JWT, bcrypt | http://127.0.0.1:4000 |
| `api/prisma/` | Esquema, migración y datos ficticios de PostgreSQL | 127.0.0.1:5432 en Compose |

Cada aplicación se instala y ejecuta desde su propia carpeta. Se requiere Node.js 22.18 o posterior de la rama 22, npm y Docker Compose o una instancia PostgreSQL.

## Ejecutar en local

### Opción A · Todo en Docker Compose

Copia .env.example a .env en la raíz y completa JWT_SECRET y DEMO_PASSWORD con valores locales. Usa un secreto JWT aleatorio de al menos 32 caracteres.

```powershell
docker compose --profile app up --build -d --wait
docker compose --profile app exec api npm run seed
```

### Opción B · Aplicaciones en Node y base en Docker

Desde la raíz, iniciar PostgreSQL y preparar los dos archivos de entorno:

```powershell
docker compose up -d --wait
Copy-Item api/.env.example api/.env
Copy-Item web/.env.example web/.env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

En `api/.env`, asigna el valor generado a `JWT_SECRET` y elige `DEMO_PASSWORD` para las cuentas ficticias. Si usas otro PostgreSQL, cambia `DATABASE_URL`. Los archivos de entorno locales se excluyen de Git.

En la primera terminal:

```powershell
cd api
npm ci
npm run generate
npm run migrate
npm run seed
npm run dev
```

En una segunda terminal desde la raíz:

```powershell
cd web
npm ci
npm run dev
```

Abre [Pet House local](http://localhost:3000). El endpoint [de salud de la API](http://127.0.0.1:4000/health) debe responder con `status: ok` y `database: connected`.

## Cuentas de demostración

| Correo | Acceso |
|---|---|
| `cliente@pethouse.example` | Camila, titular de Luna |
| `vet@pethouse.example` | Ana, veterinaria asignada a Luna |
| `admin@pethouse.example` | Lucía, administración |
| `otro@pethouse.example` | Titular de Nube para verificar aislamiento |
| `vet2@pethouse.example` | Segundo veterinario para verificar permisos |

Se usa el valor local de `DEMO_PASSWORD`, salvo para administración si se configuró `DEMO_ADMIN_PASSWORD`. Volver a ejecutar el seed mantiene las contraseñas existentes. Los turnos son relativos al día de ejecución. La cuenta de cliente puede registrarse también desde la interfaz.

## Documentación

- [Seguimiento del proyecto](PROGRESS.md)
- [Historial de cambios](CHANGELOG.md)
- [Diagrama y flujo de arquitectura](docs/arquitectura.md)
- [Diagrama entidad-relación](docs/base-de-datos.md)
- [Contrato de la API](docs/api.md)
- [Pruebas y guion de exposición](docs/pruebas.md)
- [Configuración de Vercel y Render](docs/despliegue.md)
- [Configuración de Google, Microsoft y Facebook](docs/autenticacion-externa.md)
- [Portal veterinario y cuenta de demostración](docs/portal-veterinario.md)
- [Portal administrativo y cuenta de demostración](docs/portal-administrativo.md)
- [Fotos privadas de perfiles y mascotas](docs/fotos-privadas.md)
