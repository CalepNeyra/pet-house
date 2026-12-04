# Despliegue en la nube

## 1. Repositorio

Conecta la rama principal del [repositorio público de Pet House](https://github.com/CalepNeyra/pet-house) al proyecto de Vercel y al workspace de Render. La carpeta raíz y los lockfiles ya están publicados. Mantén los archivos de entorno locales fuera de Git.

## 2. Express y PostgreSQL en Render

Abre el [Blueprint de Pet House en Render](https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2FCalepNeyra%2Fpet-house) y selecciona la rama principal que contiene `render.yaml`. El blueprint provisiona un servicio Node y una base PostgreSQL 17 en la misma región. PostgreSQL usa la red interna de Render y la API recibe `DATABASE_URL` a través del blueprint. El servicio aplica las migraciones antes de escuchar. Usa el hostname de Vercel previsto para `FRONTEND_ORIGINS` y actualízalo si Vercel asigna otro. Escribe orígenes HTTPS completos, sin barra final.

Para cargar datos ficticios en un entorno de demostración, agrega `ENABLE_DEMO_SEED=1`, `DEMO_PASSWORD` y `DEMO_ADMIN_PASSWORD` en las variables privadas de Express. Usa contraseñas distintas y de al menos 16 caracteres. Tras el primer arranque correcto, retira estas tres variables y vuelve a desplegar. Los datos permanecen en PostgreSQL. Nunca agregues datos de pacientes reales a esta demostración.

Comprueba `https://<servicio>.onrender.com/health` y confirma HTTP 200 con `database: connected`.

## 3. Next.js en Vercel

Desde [Nuevo proyecto de Vercel](https://vercel.com/new), importa el repositorio existente y selecciona **Next.js** y fija **Root Directory** en `web`. Selecciona Node.js 22.x. Antes de construir, configura `API_ORIGIN` con la URL HTTPS de Express en Render, sin barra final. Actualiza `FRONTEND_ORIGINS` de Express con el dominio de producción exacto de Vercel y redepliega Express cuando corresponda. Un dominio de preview destinado a probar el acceso también debe estar en la lista explícita.

## 4. Validar el despliegue

1. Abre una ventana privada y verifica la portada y sus servicios.
2. Comprueba `https://<proyecto>.vercel.app/api/health`. Debe indicar que la base está conectada.
3. Inicia sesión a través de Vercel. Confirma que el navegador recibe la cookie segura de su propio dominio y que la sesión persiste al recargar.
4. Reserva y cancela una cita de demostración. Comprueba que cambia también en administración. Abre los paneles de los tres roles.
5. Registra las dos URLs, fecha, resultados y cualquier incidencia en `PROGRESS.md`.

Los planes gratuitos de Render pueden suspender el servicio por inactividad y la base gratuita tiene vencimiento. Abre el sistema con anticipación el día de la exposición. Consulta las condiciones vigentes en [Render Free](https://render.com/docs/free).

Fuentes oficiales del proceso de despliegue. [Render Blueprint](https://render.com/docs/blueprint-spec) · [Render PostgreSQL](https://render.com/docs/postgresql-creating-connecting) · [Vercel Monorepos](https://vercel.com/docs/monorepos)
