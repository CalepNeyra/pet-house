# Despliegue multiservicio en Vercel

## 1. Configuración del proyecto

Desde [Nuevo proyecto de Vercel](https://vercel.com/new), importa la rama principal del [repositorio de Pet House](https://github.com/CalepNeyra/pet-house). Selecciona **Services**, conserva el directorio raíz del repositorio y usa Node.js 22.x. La configuración está en el `vercel.json` raíz.

- `web` es el servicio Next.js y recibe todo el tráfico del dominio público. Sus rutas `/api/*` reenvían las solicitudes del navegador a Express conservando la sesión.
- `api` es un servicio Express interno. Su build ejecuta `npm run generate` y su punto de entrada exporta la aplicación. El enlace `PET_HOUSE_API_URL` está declarado en `web` y Vercel lo inyecta en sus funciones.
- Los encabezados y las cookies de sesión de Express fluyen por el mismo dominio público. La API verifica los permisos y la titularidad de cada recurso.

## 2. PostgreSQL y variables

Usa PostgreSQL administrado con conectividad segura desde Vercel. Una base con acceso exclusivamente privado dentro de Render requiere una opción de conectividad autorizada o un proveedor de PostgreSQL accesible desde Vercel. La configuración del repositorio no cambia reglas de red ni provisiona la base.

| Variable | Configuración |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL segura, preferentemente con pool cuando lo ofrezca el proveedor. |
| `JWT_SECRET` | Secreto aleatorio de al menos 32 caracteres para Express. |
| `FRONTEND_ORIGINS` | Origen HTTPS exacto del proyecto, sin ruta ni barra final. Incluye explícitamente los orígenes de preview donde se probará la sesión. |
| `PET_HOUSE_API_URL` | Vercel la configura a partir del enlace del servicio. |
| `API_ORIGIN` | URL de Express para ejecución local o para la opción de frontend y API por separado. |

Guarda las credenciales en las variables privadas del proyecto. La tarea de build genera el cliente de Prisma. Aplica la migración desde un entorno de administración autorizado con `npm run migrate` en `api/` antes de probar la aplicación. Si necesitas datos ficticios, carga el seed de forma deliberada según la guía de ejecución, con credenciales de demostración separadas de las reales.

## 3. Desarrollo local

Docker Compose y los comandos separados del [README](../README.md) siguen disponibles. Para reproducir el enrutamiento multiservicio, inicia una base local, genera el cliente de Prisma en `api/`, y ejecuta `vercel dev --local` desde la raíz. Usa el origen local correspondiente en `FRONTEND_ORIGINS`. Vercel Dev suministra el enlace a la API a Next.js.

## 4. Verificar después de desplegar

1. Abre la portada y confirma que carga su catálogo.
2. Comprueba que `/api/health` devuelve HTTP 200 y `database: connected`.
3. Inicia sesión y revisa que la cookie segura esté asociada al dominio público.
4. Comprueba los tres roles con cuentas de prueba y realiza una reserva y cancelación.
5. Registra la URL y el resultado en [PROGRESS.md](../PROGRESS.md).

El [Blueprint de Render](https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2FCalepNeyra%2Fpet-house) se conserva para la opción de alojar Express y PostgreSQL en Render. Para esa opción, importa únicamente `web/` en Vercel y configura `API_ORIGIN` con el origen de la API de Render.

[Servicios de Vercel](https://vercel.com/docs/services) · [Enlaces entre servicios](https://vercel.com/docs/services/bindings)
