# Pet House · Seguimiento del Laboratorio N.º 16

**Anterior 5 % · Actual 76 %**

`[███████████████░░░░░] 76 %`

El total suma los pesos de las filas en estado **Completado**. Los estados disponibles son Pendiente, En desarrollo, En pruebas, Completado y Bloqueado.

| Fase | Tarea verificable | Peso | Estado |
|---|---|---:|---|
| Análisis y planificación · 5 | Inspeccionar directorio y delimitar alcance | 2 | Completado |
| | Definir estructura, roles y reglas | 3 | Completado |
| Configuración y arquitectura inicial · 5 | Instalar, construir y ejecutar las dos aplicaciones | 3 | Completado |
| | Comprobar configuración de Compose, diagramar la arquitectura y verificar salud local | 2 | Completado |
| Base de datos y modelo relacional · 10 | Validar esquema, relaciones y restricciones | 4 | Completado |
| | Aplicar migración en una base de prueba vacía | 4 | Completado |
| | Ejecutar datos ficticios y comprobar las cuentas de muestra | 2 | Completado |
| Autenticación, seguridad y roles · 10 | Probar registro, sesión y bcrypt | 4 | Completado |
| | Probar autorización, validación, CORS y errores | 6 | Completado |
| Desarrollo de la API REST · 20 | Catálogo, usuarios, veterinarios y horarios | 6 | Completado |
| | Mascotas, citas y estadísticas | 8 | Completado |
| | Historial clínico y vacunación | 6 | Completado |
| Desarrollo del frontend · 20 | Comprobar rutas públicas y portadas de acceso e imagen por HTTP | 3 | Completado |
| | Recorrer catálogo y formularios de acceso en navegador | 3 | En pruebas |
| | Recorrer panel cliente y formularios de mascotas y citas en navegador | 5 | En pruebas |
| | Recorrer paneles veterinario y administrador en navegador | 6 | En pruebas |
| | Verificar responsive, accesibilidad visual y teclado en navegador | 3 | Bloqueado |
| Integración frontend-backend · 10 | Sesión y catálogo a través de Next.js | 4 | Completado |
| | Flujos de trabajo de los tres roles a través de Next.js por HTTP | 6 | Completado |
| Pruebas y corrección de errores · 10 | Validar compilación, TypeScript y dependencias | 3 | Completado |
| | Probar API, concurrencia y permisos | 4 | Completado |
| | Ejecutar flujo funcional de demostración por HTTP | 1 | Completado |
| | Completar demostración en navegador y revisión visual | 2 | Bloqueado |
| Despliegue en la nube · 5 | Verificar Express y PostgreSQL en Render | 3 | Bloqueado |
| | Verificar Next.js e integración en Vercel | 2 | Bloqueado |
| Documentación técnica y presentación · 5 | README, cambios, diagramas, API, pruebas y despliegue | 3 | Completado |
| | Guion reproducible para la exposición | 2 | Completado |
| **Total** | **Peso verificado 76** | **100** | |

## Intervención 1 · Alcance y planificación

- Anterior 0 %. Actual 5 %. `[█░░░░░░░░░░░░░░░░░░░] 5 %`.
- Tareas. Se inspeccionó el directorio vacío y se definieron los módulos, los roles y las etapas.
- Archivos. Manifiestos de las aplicaciones, exclusiones de Git y seguimiento inicial.
- Pruebas. Inspección del espacio de trabajo y verificación de las herramientas locales.
- Bloqueo. Docker Desktop estaba detenido. Se preparó una base aislada para las pruebas.
- Siguiente tarea. Implementar el modelo, la sesión y los flujos de los tres roles.

## Intervención 2 · Aplicaciones, pruebas y cambio de nombre

- Anterior 5 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se implementaron el catálogo y los tres paneles, la API de cada módulo, la migración, el seed y la documentación. Se adoptó el nombre Pet House indicado por el usuario y se repitieron las verificaciones sobre la versión renombrada.
- Archivos. Código y manifiestos en `api/` y `web/`, `compose.yaml`, `render.yaml`, `web/vercel.json`, workflow CI, ejemplos de entorno, `README.md`, `CHANGELOG.md` y `docs/`.
- Pruebas. Compilación de Next.js con TypeScript, migración y seed en una base PostgreSQL embebida recién creada, 4/4 pruebas de integración y demostración HTTP de los tres roles a través de Next.js. Se validó la configuración de Compose. La auditoría de dependencias de ejecución quedó en cero avisos tras fijar una versión corregida de la dependencia transitiva de Prisma.
- Bloqueos. El navegador de Codex no concedió acceso a la vista local. Docker Desktop y PostgreSQL nativo no se pudieron ejecutar en el entorno restringido. Falta el repositorio de destino y el acceso a Render y Vercel. GitHub Actions está configurado para PostgreSQL 17 y todavía no se ha ejecutado en un repositorio remoto.
- Siguiente tarea. Completar el recorrido visual en navegador y publicar desde el repositorio indicado para verificar los servicios en la nube.

## Intervención 3 · Preparación del repositorio público

- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se preparó el repositorio local y se revisaron los 61 archivos para la publicación solicitada, excluyendo configuraciones locales y credenciales.
- Archivos. Metadatos Git locales, este registro y el ZIP actualizado.
- Verificación. El Blueprint pasó la validación estructural con el esquema público oficial de Render. Esta comprobación no despliega recursos.
- Bloqueos. El navegador no concedió acceso a GitHub ni a Render. Las CLI de Render y Vercel carecen de sesión autenticada en este entorno.
- Siguiente tarea. Disponer del remoto público de GitHub y acceso autenticado a las plataformas, subir el código y verificar el despliegue.

## Intervención 4 · Publicación del código en GitHub

- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se publicó el código en la rama principal del [repositorio público](https://github.com/CalepNeyra/pet-house). El commit remoto se comparó con el local y se verificó la presencia de las configuraciones de Render y Vercel.
- Archivos. `PROGRESS.md`, `docs/despliegue.md` y `docs/pruebas.md` registran la publicación, los enlaces y el resultado de CI.
- Pruebas. La [ejecución de GitHub Actions](https://github.com/CalepNeyra/pet-house/actions/runs/47236636823) terminó correctamente con PostgreSQL 17 y la compilación de Next.js.
- Bloqueos. Render y Vercel carecen de sesión autenticada en este entorno. GitHub Actions verificó el código y los proveedores de alojamiento siguen pendientes de despliegue.
- Siguiente tarea. Conectar el repositorio al Blueprint de Render y al proyecto de Vercel; verificar las URLs, la base y los flujos de los tres roles.
