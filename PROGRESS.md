# Pet House · Seguimiento del Laboratorio N.º 16

**Anterior 76 % · Actual 76 %**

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

## Intervención 5 · Configuración multiservicio pendiente de confirmación

- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se preparó un proyecto de Vercel con Next.js público y Express interno, enlazado mediante `PET_HOUSE_API_URL`. Se conserva el contrato público `/api/*` con un manejador Next.js en tiempo de ejecución.
- Archivos. `vercel.json`, `web/app/api/[...path]/route.ts`, configuración y entorno de Next.js, exportación de Express, exclusión del cliente Prisma generado y guías de arquitectura y despliegue.
- Verificación. El archivo coincide con el esquema publicado de Vercel. Compilaron Next.js y TypeScript, pasaron las cuatro pruebas de Express y el flujo HTTP de los tres roles funcionó con la URL del enlace suministrada a Next.js en la prueba local. También se verificó el reenvío de la sesión y el límite del cuerpo.
- Bloqueos. `vercel dev --local` detectó ambos servicios y terminó con un error de permisos de Windows al limpiar su caché. Quedan pendientes una prueba del enlace inyectado por Vercel, la confirmación de la arquitectura y la conexión de PostgreSQL de destino.
- Siguiente tarea. Confirmar los nombres, las rutas públicas, el enlace y PostgreSQL antes de publicar o desplegar la configuración.

## Intervención 6 · Logo en la vista local

- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se integró el logo de Pet House en el encabezado, el pie y los paneles mediante el componente compartido de marca.
- Archivos. `web/public/logo-pet-house.png`, `web/components/brand.tsx` y `web/app/globals.css`.
- Verificación. Next.js compiló con TypeScript. La portada, la pantalla de acceso y el panel de cliente sirvieron el logo. La vista local se reinició con los datos de demostración que tenía antes del cambio.

## Intervención 7 · Diseño de la portada y acciones

- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`.
- Tareas. Se distinguieron los botones principales y secundarios, se etiquetó la reserva en cada tarjeta y se ordenaron la portada, los servicios y los pasos para el cliente.
- Archivos. `web/app/globals.css`, `web/app/page.tsx`, `web/components/brand.tsx` y `web/components/catalog.tsx`.
- Verificación. Next.js compiló con TypeScript. El texto de las tres variantes de botón tiene contraste mínimo de 5.42:1 sobre su fondo normal. La vista local se reinició y conservó los datos de demostración.
- Bloqueo. Una configuración de permisos de Codex impidió inspeccionar visualmente la página en el navegador.

## Intervención 8 · Publicación del logo

- Se publicó el commit [6bc17fb](https://github.com/CalepNeyra/pet-house/commit/6bc17fb9a465657f5166d8fd4907d3feee0937c1) en `main` con la imagen, el componente de marca y sus estilos. Se verificó que el PNG remoto coincide con el archivo local.

## Intervención 9 · Rediseño comercial de la portada

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`. Los pesos generales siguen asociados a etapas verificadas.
- Tareas. Se rediseñaron el encabezado con menú para pantallas pequeñas, el hero, el catálogo con fotos, la sección «Sobre PetHouse», la secuencia de tres pasos, la llamada a reservar y el pie con enlaces. El catálogo y los enlaces de servicios del pie comparten una única lectura de la API. Los precios y servicios siguen viniendo del backend y la vista conserva la duración de 30 minutos de los turnos actuales.
- Archivos. `web/app/page.tsx`, `web/app/globals.css`, `web/app/home.css`, `web/components/brand.tsx`, `web/components/catalog.tsx`, `web/components/mobile-navigation.tsx`, `web/components/public-footer.tsx`, `web/lib/site-links.ts`, las tres fotos en `web/public/servicios/` y `web/public/sobre-pethouse.webp`.
- Pruebas. `npm run build` completó Next.js y TypeScript. Pasaron las 4 pruebas de integración de la API sobre una base aislada. La vista local conservó sus datos de demostración. Por HTTP se verificaron la portada, el logo, los enlaces al portal, los tres pasos, el catálogo obtenido de la API y las cinco imágenes.
- Adaptación. Se verificaron las reglas CSS y el ancho calculado del contenedor en 375 px (343 px), 768 px (704 px), 1024 px (939 px) y 1440 px (1200 px). El menú es desplegable en los dos primeros tamaños y completo en los dos últimos. El catálogo pasa de una a tres columnas y las imágenes usan contenedores con proporciones definidas.
- Pendientes. Completar la inspección visual y por teclado en esos cuatro tamaños cuando se habilite el permiso del navegador. Siguen pendientes la revisión de los paneles en navegador y la verificación del despliegue en la nube.

## Intervención 10 · Navegación pública y animaciones

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`. El rediseño técnico está verificado y los pesos de revisión visual y despliegue siguen pendientes.
- Tareas. Se añadió un encabezado sticky con indicador de sección activa, enlaces de navegación, menú de cuenta y botón de reserva. El menú compacto conserva el botón para pantallas pequeñas. La sección Contacto lleva al portal para reservar o consultar las citas. Se implementaron animaciones breves para el hero, las secciones, los enlaces, los botones, las tarjetas y los menús, respetando la preferencia de movimiento reducido.
- Archivos. `web/app/globals.css`, `web/app/home.css`, `web/app/page.tsx`, `web/components/brand.tsx`, `web/components/catalog.tsx`, `web/components/public-navigation.tsx`, `web/components/home-motion.tsx` y `web/lib/site-links.ts`. La navegación pública reemplaza el componente anterior del menú móvil.
- Pruebas. Next.js y TypeScript compilaron. Pasaron las cuatro pruebas de integración de la API. Se comprobaron 11 destinos y anclas del HTML público por HTTP, la sección activa por posición de desplazamiento y los breakpoints en 375, 768, 1024 y 1440 px. La vista local se actualizó con sus datos de demostración.
- Pendientes. Recorrer visualmente la animación, la navegación por teclado y el desbordamiento real en esos tamaños cuando el navegador permita la inspección. Continúan pendientes las verificaciones de los paneles en navegador y el despliegue en la nube.


## Intervención 11 · Sitio público multipágina

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`. El rediseño amplía la cobertura de las rutas públicas ya verificadas por HTTP. Los pesos de revisión en navegador y despliegue siguen pendientes.
- Navegación. Inicio (`/`), Nosotros (`/nosotros`), Servicios (`/servicios`) y Contacto (`/contacto`) usan un layout común con logo, encabezado sticky, indicador de ruta activa, menú responsive, accesos a Mi cuenta y Reservar cita, y pie con enlaces públicos. «Cómo funciona» está en Inicio.
- Páginas. Inicio incluye fotografía, beneficios, servicios destacados y reserva. Nosotros reúne misión, visión, valores y filosofía de atención. Servicios consulta el catálogo completo y muestra estados de carga, error con reintento y vacío. Los precios vienen de la API. La duración indica el turno vigente de 30 minutos, dado que la API no devuelve una duración específica por servicio.
- Contacto. El formulario valida nombre, correo, asunto y mensaje. Permite preparar y copiar el borrador. El envío requiere un destinatario y un canal verificables. El sitio ofrece el portal existente para gestionar visitas.
- Archivos. La página `web/app/page.tsx` pasó a `web/app/(public)/page.tsx`; sus estilos pasaron de `web/app/home.css` a `web/app/(public)/public.css`. Se incorporaron `web/app/(public)/layout.tsx` y las páginas en `nosotros/`, `servicios/` y `contacto/` dentro del grupo. Se actualizaron `web/app/globals.css`, `web/components/catalog.tsx`, `web/components/public-navigation.tsx` y `web/lib/site-links.ts`. Se añadió `web/components/public-motion.tsx` en lugar de `home-motion.tsx`, junto con `web/components/public-sections.tsx`, `web/components/contact-form.tsx` y `web/lib/contact-draft.ts`. Este registro recoge la validación.
- Compilación y pruebas. La compilación de producción de Next.js generó las cuatro páginas y pasó la verificación de tipos. Pasaron 4/4 pruebas de integración de Express. La vista de producción local se reinició con sus datos de demostración. Las cuatro páginas públicas, acceso, registro y panel de cliente devolvieron HTTP 200. Se verificaron el logo, los enlaces de navegación, el indicador de ruta activa, el acceso a `/api/services` con los tres precios de la base de demostración y la validación del borrador.
- Responsive y movimiento. Se comprobaron reglas CSS a 375, 768, 1024 y 1440 px. El encabezado usa menú compacto a 375, 768 y 1024 px y navegación completa a 1440 px. El catálogo usa una columna a 375 px y tres a partir del siguiente tamaño comprobado. Las reglas de movimiento reducido desactivan las apariciones y transiciones.
- Bloqueos y pendientes. El permiso del navegador impide confirmar la apariencia, el desbordamiento real, el comportamiento de las animaciones y la interacción con teclado y campos una vez cargada la página. Completar ese recorrido y el de los paneles, incorporar envío de consultas si existe un canal real y verificar el despliegue y los flujos de prueba en Render y Vercel.


## Intervención 12 · Diseño de acceso y registro

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. `[███████████████░░░░░] 76 %`. El rediseño está compilado y comprobado por HTTP. La revisión de los formularios en navegador y los hitos de despliegue siguen pendientes en la matriz.
- Cambios. Se creó un layout exclusivo para `/ingresar` y `/registro`, con fotografía veterinaria reutilizada, panel verde esmeralda, logo original y regreso a Inicio. Los formularios comparten campos con iconos, control de visibilidad de contraseña, mensajes por campo, errores de la API e indicador de carga. Registro conserva nombre, correo y contraseña. Se conservaron la API de autenticación, la sesión y la redirección por rol.
- Archivos. `web/app/(auth)/layout.tsx`, `web/app/(auth)/auth.css`, `web/app/(auth)/ingresar/page.tsx`, `web/app/(auth)/registro/page.tsx`, `web/components/auth-form.tsx`, `web/app/globals.css` y este registro. Las páginas se trasladaron al grupo de rutas de autenticación conservando sus URL.
- Compilación y pruebas. Pasó `npm run build`, incluida la comprobación de TypeScript. Pasaron 4/4 pruebas de integración de la API, incluida la de registro, credenciales, sesión, cookie y privilegios. En la vista local se verificaron por HTTP las dos rutas, sus enlaces, el CSS, la foto y el acceso a Inicio y al panel de cliente. La ruta de sesión rechazó una consulta sin autenticar. Se conservaron los datos de demostración.
- Responsive y movimiento. Se comprobaron las reglas CSS a 375, 768, 1024 y 1440 px. A 375 px se prioriza el formulario en una columna. A 768 y 1024 px se aplican dos columnas asimétricas, con proporciones más equilibradas a 1440 px. El control de visibilidad tiene 44 px y el botón principal 52 px de alto. El movimiento decorativo se desactiva con `prefers-reduced-motion`.
- Bloqueos y pendientes. El permiso del navegador sigue impidiendo comprobar el aspecto, el desbordamiento real, el foco por teclado, el estado de carga y la interacción con la contraseña y los formularios. Quedan pendientes ese recorrido, la revisión de los paneles y el despliegue en la nube.


## Intervención 13 · Modal y continuidad de la reserva pública

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. El flujo de reserva pública amplía las rutas e integración verificadas. La revisión en navegador y el despliegue siguen pendientes en la matriz.
- Cambios. El navbar, Inicio, Contacto, las llamadas a la acción y las tarjetas de servicio comparten el botón de reserva. El visitante puede abrir el registro o el acceso desde un modal. El cliente con sesión va a Citas. Los demás roles reciben un aviso y acceso a su propio panel. El modal usa un diálogo nativo con foco inicial en el título, cierre explícito, Escape y clic exterior, y una animación de 220 ms condicionada a la preferencia de movimiento.
- Continuidad. El identificador del servicio viaja en la URL de la intención de reserva y se conserva al alternar acceso y registro. Al entrar como cliente se abre Citas y se preselecciona el servicio si sigue disponible. Se ofrecen los servicios disponibles cuando la selección original ya no existe. La API de citas mantiene sus permisos.
- Archivos. `web/components/booking-auth-modal.tsx`, `web/lib/booking-intent.ts`, `web/lib/site-links.ts`, `web/components/public-navigation.tsx`, `web/components/public-sections.tsx`, `web/components/catalog.tsx`, `web/components/auth-form.tsx`, `web/components/panel.tsx`, `web/components/client-sections.tsx`, las páginas de acceso, registro y panel, el layout, portada, Contacto y CSS del grupo público, `api/test/integration.test.js` y este registro.
- Pruebas. Pasó la compilación de producción de Next.js con TypeScript. Pasaron 4/4 pruebas de integración de la API, incluidas las nuevas comprobaciones HTTP 401 sin sesión y 403 para administrador y veterinario al crear citas. Se verificaron los disparadores públicos por HTTP, la conservación del servicio en los enlaces de autenticación, las rutas por rol y el renderizado de la preselección del formulario. Se reinició la vista local con los datos de demostración.
- Pendientes. Verificar en el navegador el clic de apertura, el teclado, el cierre exterior, la animación, el foco y el recorrido completo tras autenticar. El permiso del navegador sigue bloqueando esas comprobaciones. Continúan pendientes la revisión visual de los paneles y la validación del despliegue.


## Intervención 14 · Autenticación externa

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. Los proveedores están implementados y verificados con respuestas controladas. Falta validar el consentimiento y el retorno con aplicaciones y cuentas reales antes de cerrar ese hito.
- Funcionalidades. Google y Microsoft usan OpenID Connect con código de autorización, state, PKCE S256, nonce y validación del token. Microsoft usa cuentas personales. Facebook usa OAuth y valida el token de la app y la identidad mediante Graph API. Las pantallas de registro y acceso ofrecen únicamente los proveedores configurados, con Google primero, y conservan el formulario tradicional. Apple se evaluó como opcional.
- Identidad y reserva. PostgreSQL guarda las identidades separadas por proveedor e identificador. Cada intento se vincula al navegador, caduca y se consume una sola vez. Las cuentas externas se crean como clientes con contraseña nula. El correo existente bloquea un alta duplicada y no vincula identidades. La sesión JWT local conserva el destino de reserva y el servicio seleccionado.
- Archivos. Esquema y migración de Prisma, `api/src/oauth-providers.js`, `api/src/oauth-routes.js`, `api/src/auth-routes.js`, `api/src/security.js`, `api/.env.example`, `api/test/oauth.test.js`, proxy de Next.js, páginas de acceso y registro, estilos de autenticación, `web/components/oauth-options.tsx`, `web/components/auth-form.tsx`, logotipos en `web/public/auth/`, README, guía de autenticación y este registro.
- Pruebas. Se generó Prisma, se aplicaron las dos migraciones en una base PostgreSQL aislada y pasó la compilación de producción. Pasaron 7/7 pruebas de integración. Se comprobaron PKCE, nonce, audiencia, emisor, replay, cancelación, cuentas de cliente sin contraseña, colisión con personal, tokens de Facebook para otra app, destino de la reserva y sesión JWT. Se probó que el proxy solo permite redirecciones OAuth esperadas y conserva cookies. La vista local sirve el acceso tradicional y oculta los proveedores sin configurar.
- Configuración externa pendiente. Crear las aplicaciones de Google, Microsoft y Meta, registrar los callbacks exactos y cargar los secretos en Express según `docs/autenticacion-externa.md`. Completar consentimiento, publicación o revisión de proveedor cuando corresponda. Las credenciales reales y la validación de extremo a extremo siguen pendientes en local y producción.


## Intervención 15 · Portal privado del cliente

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. El alcance funcional del portal aumentó y se verificó mediante HTTP y pruebas de integración. El peso del recorrido visual e interactivo sigue pendiente en la matriz.
- Navegación y resumen. Nuevo layout privado bajo `/panel/cliente`, con logo, encabezado, navegación adaptable y menú de usuario. Inicio, Mascotas, Citas, Historial, Vacunas y Perfil tienen URL propias. El resumen usa mascotas activas, citas próximas y dosis pendientes derivadas de registros. Las citas canceladas se consultan en Citas.
- Mascotas y citas. Tarjetas con iconos por especie, ficha individual, alta y edición en páginas independientes, menú contextual y confirmaciones de archivo y cancelación. Las citas pasadas con estado reservado se muestran como pendientes de cierre y conservan su estado original. El archivo se bloquea si la mascota tiene reservas próximas y conserva su historial publicado. La cancelación mantiene el mínimo de dos horas.
- Reserva. Flujo de mascota, servicio, fecha y turno, y revisión con precio del catálogo, duración del turno, veterinario y motivo. Se preserva la selección al entrar desde la web y al añadir una mascota durante el proceso. Express comprueba disponibilidad y titularidad al confirmar y la interfaz recarga turnos cuando detecta conflictos.
- Salud y perfil. Historial y vacunas en vistas de lectura con filtro por mascota y datos publicados. Las fechas y estados de vacunación provienen de los registros. Perfil permite actualizar el nombre y cambiar la contraseña local con verificación de la actual. El correo se muestra en lectura y las cuentas externas se gestionan desde su proveedor. El portal no ofrece configuración adicional ni carga de fotos. Se usaron iconos predeterminados.
- Archivos. `web/app/panel/cliente/`, `web/components/client-portal/`, `web/lib/client-portal.ts`, `web/app/panel/[role]/page.tsx`, `web/components/panel.tsx`, `web/components/client-sections.tsx`, `api/src/auth-routes.js`, `api/src/care-routes.js`, `api/src/validation.js`, `api/test/integration.test.js`, `api/test/oauth.test.js` y este registro. Se retiró el formulario permanente del portal anterior y los paneles de personal conservaron sus rutas y presentación.
- Pruebas. Pasó la compilación de producción y TypeScript. Pasaron 9/9 pruebas de integración, con comprobaciones de propiedad de mascotas, publicación clínica, archivo, concurrencia de reservas, cancelación, contraseña y alcance de roles. Por HTTP se verificaron diez rutas de cliente, el retorno de reserva, las rutas de personal y los endpoints del portal usando una cuenta temporal. También se comprobaron la clasificación de citas, las fechas de Lima, los estados de vacunas y las reglas CSS de adaptación y movimiento reducido.
- Bloqueos y pendientes. El permiso del navegador sigue impidiendo verificar el recorrido hidratado, el foco, las confirmaciones, la reserva de principio a fin por interfaz y los desbordamientos reales. Continúan pendientes el despliegue y la validación de proveedores externos con credenciales reales. La carga de fotografías es opcional y depende de almacenamiento autorizado.


## Intervención 16 · Formulario y ficha de mascotas

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. Los campos, la migración y los controles están implementados y verificables. Los hitos de revisión en navegador y despliegue conservan su estado.
- Cambios. Alta y edición comparten secciones de identidad, edad y características, y observaciones del propietario. Se añadieron tarjetas de especie, búsqueda y entrada manual de raza con opciones Mestizo y Desconocida, selector de calendario con mes y año, edad aproximada, validación en cada campo, cancelación y confirmación. Los datos opcionales se guardan y aparecen en la ficha.
- Datos y seguridad. La migración añade especies Conejo, Ave y Roedor y campos opcionales de descripción de Otra especie, sexo, edad aproximada, peso, esterilización y observaciones. Conserva los registros anteriores. Next.js y Express validan datos y fechas. Express mantiene el alcance por propietario y separa las observaciones de los registros clínicos del veterinario.
- Consistencia. El calendario se reutiliza en la reserva con las fechas disponibles, y el selector se reutiliza en los filtros de historial y vacunas. Se incorporaron estilos de foco y selección, reglas responsive y movimiento reducido.
- Archivos. `api/prisma/schema.prisma`, `api/prisma/migrations/20261204010000_pet_profile/`, `api/src/validation.js`, `api/src/care-routes.js`, `api/test/integration.test.js`, `web/lib/api.ts`, `web/lib/pet-profile.ts`, `web/components/client-portal/{pet-form,fields,pets,booking,care}.tsx`, layout, rutas y `fields.css` del portal del cliente, y este registro.
- Pruebas. Pasaron la generación de Prisma, la compilación de producción y 10/10 pruebas de integración. Se comprobó la migración sobre una base con registros previos, la persistencia de datos nuevos, la propiedad, el rechazo de datos clínicos en el formulario, la validación del borrador y el renderizado de alta y edición. Se revisaron las reglas CSS responsive y de movimiento reducido. La vista local sirvió las rutas y los estilos actualizados por HTTP, y una cuenta temporal verificó el alta y la edición vía Next.js.
- Pendientes. Completar en navegador la revisión visual y la interacción por teclado, puntero y pantalla táctil. Las fotos de mascotas quedan como mejora opcional cuando exista almacenamiento seguro. Sigue pendiente la validación del despliegue.


## Intervención 17 · Refinamiento de Nosotros

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. El refinamiento está compilado y verificado por HTTP. Los hitos de navegador y despliegue conservan su estado.
- Cambios. Se incorporó «Conoce PetHouse», un encabezado institucional más breve y un enlace a la filosofía de atención. Misión y visión usan iconos y tonos verdes diferenciados. La filosofía combina la foto con atención cercana, prevención y seguimiento. Los valores tienen iconos y una composición aparte.
- Equipo y reserva. El retrato grupal conserva el pie que lo identifica como imagen ilustrativa generada con IA y cuenta con un título y una presentación. No hay perfiles públicos verificados del personal en el proyecto para esta página. El banner incorpora una fotografía existente y reutiliza el disparador del modal y su continuidad de autenticación.
- Archivos. `web/app/(public)/nosotros/page.tsx`, `web/app/(public)/nosotros/about.css`, `web/app/(public)/public.css`, `web/components/public-sections.tsx` y este registro. El alcance se limitó al sitio público.
- Pruebas. Pasó la compilación de producción de Next.js con TypeScript. En la vista local se verificaron por HTTP Nosotros, el destino del ancla, el navbar, el footer, el disparador del modal, el banner original de Inicio y las cuatro fotografías servidas por el optimizador de imágenes. Se comprobaron las reglas CSS a 375, 768, 1024 y 1440 px, el espacio reservado para el encabezado fijo y la preferencia de movimiento reducido.
- Pendientes. La comprobación visual, el desplazamiento real a las anclas y el comportamiento del modal en navegador siguen pendientes por el permiso de acceso. La presentación individual requiere perfiles y autorización. El despliegue sigue pendiente.


## Intervención 18 · Servicios, Contacto y dashboard del cliente

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. El alcance funcional está verificado por HTTP e integración. Los hitos de revisión visual y publicación siguen pendientes en la matriz.

### Servicios

- Se refinó la portada y el catálogo con fotografías existentes, tarjetas alineadas, precio y duración, enlace de detalle y botón de reserva. Express expone la duración del turno vigente en el catálogo y el detalle, y solo publica servicios activos. Se reutilizaron la autenticación, la selección del servicio y la validación del turno en Express.
- Se añadieron los tres pasos, las preguntas frecuentes con controles de acordeón y el banner de reserva. La propuesta de seis servicios adicionales quedó en `docs/propuesta-catalogo.md`. Su alta depende de confirmar cobertura, personal, agenda y precios.
- Archivos. `api/src/app.js`, `web/lib/api.ts`, `web/components/catalog.tsx`, `web/components/public-sections.tsx`, `web/components/service-faq.tsx` y `web/app/(public)/servicios/`.

### Contacto y Consultas recibidas

- El formulario envía los datos a Express y guarda la consulta y el consentimiento en PostgreSQL. Se validan los campos, se limita el volumen por IP y se deduplican reintentos. El cliente recibe confirmación de recepción. Se conservaron las fotos, los accesos a reservas y servicios y el aviso de emergencias.
- Administración cuenta con bandeja, búsqueda, filtros, paginación, detalle, fecha y actualización de estado. Los endpoints requieren sesión y rol administrador. La recepción en el panel es el canal implementado.
- Archivos. `api/prisma/schema.prisma`, `api/prisma/migrations/20261204020000_contact_inquiries/`, `api/src/{app,admin-routes,contact-routes}.js`, `api/test/integration.test.js`, `web/app/(public)/contacto/page.tsx`, `web/app/(public)/public.css`, `web/components/{contact-form,admin-contacts,panel}.tsx` y `web/lib/contact.ts`. Se retiró `web/lib/contact-draft.ts`.

### Dashboard del cliente

- Se compactó la bienvenida y se refinaron las tarjetas enlazadas a sus módulos. La próxima atención muestra mascota, servicio, fecha, hora de Lima, veterinario y estado. Los perfiles de mascotas usan iconos por especie en ausencia de fotos registradas.
- El contador muestra dosis vencidas o para hoy. Los recordatorios usan fechas registradas para mascotas activas y muestran también las de los próximos 30 días. Se revisó el desplegable del perfil con cierre por Escape, selección y clic exterior. Se conservaron el layout, los estados de carga y error, y el aislamiento del cliente.
- Archivos. `web/components/client-portal/{care,shell,ui,pets,pet-form}.tsx`, `web/lib/client-portal.ts` y `web/app/panel/cliente/portal.css`.

### Validación y pendientes

- Pasaron la generación de Prisma, las cuatro migraciones en la base aislada, la compilación de producción con TypeScript y 11/11 pruebas de integración. Se comprobaron permisos, mascota propia, reservas duplicadas, duración y detalle de servicios activos, deduplicación de consultas concurrentes y respuestas HTTP 429.
- En la vista local se verificó un envío real a PostgreSQL, la lectura y el cambio de estado mediante la API administrativa, y el retorno a la reserva con servicio elegido. Se verificaron el renderizado del dashboard con datos de prueba controlados, el cálculo de recordatorios, la estructura de controles accesibles y las reglas CSS responsive.
- La implementación de diseño del dashboard queda cerrada. Sigue pendiente la verificación visual e interactiva en navegador por el permiso de acceso, incluida la presentación de la bandeja, el acordeón, el foco y la navegación móvil. Continúan pendientes la aprobación de nuevos servicios, el despliegue y la validación de proveedores externos con credenciales reales.


## Intervención 19 · Refinamiento definitivo del asistente de reserva

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. La implementación del asistente queda cerrada en la vista local. La matriz mantiene pendientes la revisión en navegador y el despliegue.
- Flujo. Se mantuvieron los cuatro pasos y sus rutas. El progreso usa círculos conectados, marca los pasos completados y permite regresar conservando las selecciones y el motivo. Las tarjetas muestran nombre, especie y raza de la mascota, o nombre, descripción, precio y duración del servicio. El portal usa iconos por especie para las mascotas, dado que las fichas aún carecen de fotos registradas.
- Horarios. El calendario compartido admite presentación en línea para la reserva, con fechas disponibles, sin turno y seleccionadas. Los turnos se leen de Express, se agrupan en mañana y tarde en America/Lima y permiten filtrar por los profesionales con disponibilidad. Se preservan los estados de carga, error, ausencia de turnos y reintento.
- Revisión y confirmación. El resumen destaca el precio vigente, separa los datos de la cita y muestra el motivo y la política de cancelación. Express compara el precio revisado con el vigente antes de crear la cita y mantiene las verificaciones de titularidad, servicio y profesional activos y conflictos de turno. El éxito aparece tras la confirmación de Express, con identificador, detalles y enlaces a Mis citas e Inicio.
- Archivos. `web/components/client-portal/{booking,booking-steps,fields,shell}.tsx`, `web/app/panel/cliente/{booking.css,portal.css,layout.tsx}`, `web/lib/api.ts`, `api/src/{care-routes,validation}.js`, `api/test/integration.test.js` y este registro. La mejora no requiere migración.
- Pruebas. Pasó la compilación de producción y TypeScript. Pasaron 11/11 pruebas de integración. Se verificó por HTTP contra Next.js, Express y PostgreSQL la consulta de turno, el aislamiento del cliente, el cambio de precio, una sola reserva concurrente, el comprobante, la consulta de Mis citas y la cancelación. Las pruebas de componentes comprobaron los cuatro pasos, la conservación de datos, el filtro, las franjas de Lima y el éxito condicionado a la respuesta. Se revisaron las reglas responsive a 375, 768, 1024 y 1440 px y movimiento reducido.
- Pendientes. El permiso del navegador sigue bloqueando la comprobación visual, por teclado y táctil del asistente. Continúan pendientes la validación del despliegue y de proveedores externos con sus credenciales reales.


## Intervención 20 · Pulido del portal cliente y portal veterinario

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. La implementación local del portal veterinario amplía el alcance funcional. La matriz general mantiene abiertos los hitos de verificación visual y despliegue.

### Portal cliente

- Se pulieron la alineación, los espacios y la iconografía del portal privado. Las citas separan fecha, hora y profesional. El historial muestra las indicaciones publicadas y las vacunas distinguen dosis aplicadas, próximas, para hoy, vencidas y anteriores. Mi perfil permite mostrar u ocultar cada contraseña de forma independiente.
- El asistente conserva sus cuatro pasos y sus llamadas a Express. Se revisaron los estados de carga, error y ausencia de datos, así como las reglas de adaptación de las acciones y la navegación. Las mascotas conservan el icono por especie mientras se define el almacenamiento de fotografías.

### Portal veterinario

- Se habilitaron Inicio, Mi agenda, Pacientes, Consultas, Historial clínico, Vacunación, Mi perfil y Cerrar sesión. Los datos y recuentos provienen de Express y se limitan al profesional autenticado. La agenda emplea America/Lima.
- El profesional puede atender citas asignadas, guardar diagnóstico, tratamiento, indicaciones y notas internas, registrar vacunas, publicar y retirar registros. Un registro nuevo queda en borrador. El titular ve el historial y las vacunas al publicarse. Las notas internas se reservan al profesional asignado.
- Next.js valida la sesión y el rol al servir el portal. Express verifica además el rol y la asignación para cada operación clínica. Administración gestiona las cuentas profesionales y el registro público conserva el rol cliente. La cuenta independiente de demostración y su preparación local están documentadas en `docs/portal-veterinario.md`.
- Se corrigió la pérdida del estado de publicación al editar una ficha sin cambiar su visibilidad. Las indicaciones para la familia tienen ahora un campo distinto al de las notas internas mediante una migración aditiva.

### Archivos y pruebas

- Cliente y estructura compartida. `web/components/client-portal/{care,profile,shell,ui}.tsx`, `web/lib/client-portal.ts`, `web/app/panel/cliente/portal.css` y `web/components/private-portal.tsx`.
- Veterinaria e integración web. `web/app/panel/veterinario/`, `web/components/vet-portal/`, `web/lib/{api,express-origin,server-session,vet-portal}.ts`, `web/app/api/[...path]/route.ts`, `web/app/panel/[role]/page.tsx` y `web/components/panel.tsx`. Se retiró `web/components/vet-sections.tsx`.
- API y preparación local. `api/src/{app,care-routes,validation}.js`, `api/prisma/schema.prisma`, `api/prisma/migrations/20261204030000_clinical_instructions/`, `api/prisma/seed-vet-demo.js`, `api/package.json`, `api/.env.example`, `api/test/integration.test.js`, `docs/portal-veterinario.md` y `README.md`.
- Pasaron la generación de Prisma, las cinco migraciones en una base aislada, la compilación de producción con TypeScript y las 11 pruebas de integración. Las pruebas de lógica comprobaron los cambios de día en Lima y los estados de vacunación.
- En la vista local se verificaron por HTTP las siete secciones veterinarias, la consulta individual, ocho rutas del portal cliente, las redirecciones y restricciones por rol. Se registró y retiró una publicación clínica con vacuna en PostgreSQL. Se comprobó que el titular solo la recibe mientras está publicada y que la respuesta excluye las notas internas. Se retiraron los datos temporales de la prueba y se conservó la cuenta de demostración.
- Pendientes. El acceso al navegador local sigue bloqueando la comprobación visual, táctil y por teclado. Se revisaron las reglas responsive a 375, 768, 1024 y 1440 px. Continúan pendientes el almacenamiento seguro de fotografías, la validación del despliegue y la verificación de proveedores externos con credenciales reales.


## Intervención 21 · Portal administrativo independiente

- Fecha. 4 de diciembre de 2026, hora de Lima.
- Avance general. Anterior 76 %. Actual 76 %. El tercer portal ya funciona en la vista local. La ponderación general conserva los pendientes de revisión visual y despliegue.
- Portal. Se reemplazó el panel genérico por once rutas de Administración, incluida la bandeja existente de Consultas recibidas. El inicio muestra indicadores calculados desde PostgreSQL, actividad de citas, próximas atenciones y accesos de trabajo. Se reutilizó la navegación privada.
- Gestión. Administración filtra, reasigna, reprograma y cancela reservas, administra las cuentas de veterinarios y clientes, y consulta mascotas y titulares. Los servicios se gestionan con precio, duración y visibilidad. Los horarios admiten jornadas por profesional, rango y días, con descansos y bloqueos. Se incorporaron reportes por periodo, configuración interna de la clínica y perfil propio con cambio de contraseña.
- Integración y seguridad. Next.js valida la sesión al servir las rutas. Express exige el rol ADMIN y conserva las operaciones clínicas bajo control veterinario. La reserva del cliente consulta disponibilidad por servicio y mascota. Express comprueba el intervalo completo y conflictos al reservar o reasignar. Se conservan los registros históricos y la duración original de las citas. La nueva cuenta local y el guion de prueba están en `docs/portal-administrativo.md`.
- Archivos. `web/app/panel/administracion/`, `web/components/admin-portal/`, `web/lib/admin-portal.ts`, `web/components/client-portal/{booking,profile}.tsx`, `api/src/{admin-routes,admin-operations,admin-schedule,scheduling,app,auth-routes,care-routes,validation}.js`, `api/prisma/schema.prisma`, `api/prisma/migrations/20261204040000_administration/`, `api/prisma/seed-admin-demo.js`, `api/package.json`, `api/test/integration.test.js`, `README.md` y documentación. Se retiraron la ruta genérica y sus componentes administrativos reemplazados.
- Pruebas. Pasaron generación de Prisma, seis migraciones, compilación de producción con TypeScript y 12/12 pruebas de integración. Se validaron los tres roles, la protección clínica, jornadas y descansos, reservas de 60 minutos, conflictos al bloquear, reasignación visible solo para los usuarios correspondientes, cancelación y reportes. En la vista local se verificaron por HTTP once páginas administrativas, diez consultas API, restricciones, redirecciones y persistencia de configuración.
- Pendientes. Revisión visual, táctil y por teclado en navegador, despliegue y validación en la nube. La ficha institucional se guarda en el portal administrativo.


## Intervención 22 · Páginas de error y fotografías privadas

- Fecha. 5 de diciembre de 2026, hora de Lima. Avance general verificado. Anterior 76 %. Actual 76 % según la matriz.
- Errores. Next.js muestra páginas propias para 404, 403 y errores inesperados. El 404 usa la foto entregada por el usuario, permite volver al inicio y regresar a la página anterior, y respeta movimiento reducido. Se corrigió el estado HTTP del detalle de un servicio inexistente y de rutas inválidas dentro de los portales. Se conservan el acceso por rol y el retorno a una reserva después de iniciar sesión.
- Perfil y mascotas. El cliente puede actualizar nombre, teléfono, dirección y avatar, e incluir, cambiar y retirar la foto de una mascota. Las vistas previas se generan localmente. Las fotos aparecen en perfil, menú, dashboard, citas e historiales permitidos. La importación inicial de Google respeta los cambios posteriores del cliente.
- Datos y seguridad. La migración `20261205000000_private_photos` agrega campos opcionales y la tabla `PrivatePhoto`. Express valida JPEG, PNG y WebP, limita el tamaño de entrada a 5 MB y guarda WebP optimizado. Las fotos se entregan mediante endpoints privados. PostgreSQL mantiene las fotos y su referencia en la misma transacción.
- Archivos. `web/app/{not-found,error,global-error,forbidden}.tsx`, `web/app/error-page.css`, `web/app/acceso-denegado/`, `web/proxy.ts`, `web/components/{error-screen,private-portal}.tsx`, portal cliente y vistas veterinarias, `web/public/errores/`, `api/src/private-photos.js`, rutas de Express, esquema, migración, pruebas y `docs/fotos-privadas.md`.
- Pruebas. Pasaron las siete migraciones en base local, la compilación de producción y 14/14 pruebas de integración. Por HTTP se verificaron las rutas públicas, los códigos 404, 403 y 500, el retorno a reserva, las fotos con control de propietario y las 11 rutas de Administración con el rol ADMIN. Google se comprobó con un proveedor de prueba.
- Pendientes. Revisar la experiencia visual e interactiva en navegador, aplicar la migración a la base de producción antes de publicar en Vercel y verificar el acceso real de Google con el dominio desplegado.


## Intervención 23 · Refinamiento de Administración, Veterinaria y perfiles

- Fecha. 5 de diciembre de 2026, hora de Lima. Avance general verificado. Anterior 76 %. Actual 76 % según la matriz. La comprobación visual y Vercel permanecen abiertos.
- Administración. Se actualizaron indicadores, gráfico con leyenda y detalle accesible, próximas citas, bandeja y reportes. Citas, clientes, veterinarios, mascotas y servicios usan tablas adaptables. Se conservaron filtros y operaciones de gestión, se añadieron filtros de especie y estado de ficha, y la disponibilidad muestra semanas y distingue turnos abiertos, reservados y bloqueados.
- Veterinaria. La agenda ofrece día, semana y mes en America/Lima. Las vistas de pacientes, consultas, historial y carnet de vacunación muestran únicamente los registros existentes dentro del alcance del profesional. La edición clínica diferencia guardar, actualizar y publicar. Los cambios sin guardar pueden recuperarse mientras sigue abierto el portal veterinario y se solicita confirmación al salir desde sus enlaces.
- Perfiles. Los tres roles comparten la cabecera, la vista previa de foto y la presentación de datos protegidos. Administración edita nombre, teléfono, foto y contraseña. El cliente conserva sus permisos actuales. Veterinaria puede gestionar su propia foto y consultar correo, rol, especialidad y fecha de registro. Se usan fechas de registro reales. El proyecto aún carece de un dato de último acceso.
- Componentes y dependencias. Se reutilizaron los selectores, calendario en español y Lucide React. Los diálogos usan dialog nativo, las tablas HTML y los gráficos CSS. Se evaluaron shadcn/ui, Radix UI, React DayPicker, TanStack Table, Sonner y Recharts como alternativas. Los flujos existentes se pudieron cubrir con las dependencias del proyecto.
- Datos y permisos. Se reutiliza la tabla de fotos privadas y la migración anterior. Administración lee fotos de sus directorios a través de rutas exclusivas de su rol. Veterinaria edita únicamente su avatar y sigue leyendo fotos de pacientes asignados. Se conserva la comprobación de publicación y la privacidad de las notas internas.
- Archivos. `web/components/{workspace-controls,profile-card,private-portal,admin-contacts}.tsx`, `web/components/{admin-portal,vet-portal,client-portal}/`, `web/app/panel/{workspace,profile}.css`, estilos y layouts privados, rutas de perfil y fotos de Express, `api/test/integration.test.js` y `docs/fotos-privadas.md`.
- Pruebas. Pasaron el build de producción y 14/14 pruebas de integración. En la vista local se comprobaron por HTTP las 11 rutas administrativas y las siete veterinarias, acceso por rol, persistencia de perfil y foto, visibilidad del avatar, fotos de pacientes asignados y publicación clínica al titular sin notas internas. Se revisaron las reglas responsive de las tablas, diálogos y perfiles.
- Pendientes antes de publicar. Falta la comprobación visual en escritorio, tablet y móvil porque el permiso del navegador bloquea el sitio local. Vercel queda pendiente de revisión y de la migración de producción documentada en la intervención anterior.
