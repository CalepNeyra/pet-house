# Fotos privadas de perfiles y mascotas

La migración `20261205000000_private_photos` agrega campos opcionales de contacto a `User` y la tabla `PrivatePhoto`. Cada foto se relaciona con una sola cuenta o mascota. El archivo optimizado queda en PostgreSQL. Los perfiles y fichas devuelven únicamente la marca de actualización de la foto en sus respuestas JSON.

## Guardado y acceso

- Mi perfil del cliente guarda nombre, teléfono, dirección y el cambio de foto en la misma transacción. Administración puede guardar su nombre, teléfono y foto. Veterinaria puede gestionar su propia foto. El correo, el rol y los datos profesionales se mantienen protegidos.
- La ficha de mascota guarda sus datos y foto de forma atómica. Se puede previsualizar, reemplazar o quitar la foto. Cada especie conserva el icono predeterminado.
- La interfaz admite JPEG, PNG y WebP de hasta 5 MB. La imagen se reduce antes del envío. Express valida el contenido, limita las dimensiones de entrada y guarda WebP de hasta 900 píxeles por lado. Cambiar o quitar la foto no deja archivos anteriores asociados en PostgreSQL.
- La foto de Google se importa desde una URL de imágenes permitida, obtenida de la identidad de Google ya verificada. Si el usuario quita o sustituye su foto, los inicios de sesión posteriores conservan esa decisión.
- El avatar propio se sirve mediante una ruta autenticada. La foto de una mascota también es visible para los profesionales que tienen acceso a su ficha por una atención asignada. Los directorios administrativos usan endpoints de foto exclusivos para el rol ADMIN. Las respuestas de imagen declaran `no-store`.

## Almacenamiento

Se evaluó Cloudinary con entrega autenticada. Para estas imágenes pequeñas, PostgreSQL permite usar la base administrada existente de Render o cualquier conexión configurada para Vercel. Mantiene el cambio de ficha y foto en la misma transacción y evita depender de archivos temporales o credenciales adicionales. Si el volumen de fotos exige almacenamiento de objetos, la alternativa requiere entrega privada, un control equivalente de permisos y migración de referencias.

## Despliegue

Ejecuta `npm ci`, `npm run generate` y `npm run migrate` desde `api/` antes de exponer la versión que usa el nuevo esquema. La nueva migración agrega columnas y una tabla, y conserva usuarios y mascotas existentes. No requiere variables adicionales. El build web de producción se ejecuta con `npm run build` desde `web/`.

Comprueba con una cuenta de cliente el cambio de nombre, teléfono y dirección, la creación de una mascota con foto, el reemplazo y retiro de ambos tipos de imagen y la denegación desde otra cuenta. La comprobación con Google real requiere un origen y un callback autorizados en Google OAuth.
