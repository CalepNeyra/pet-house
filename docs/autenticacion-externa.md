# Autenticación externa en PetHouse

## Entorno y callbacks

Ejecuta `npm run generate` y `npm run migrate` en `api/` antes de habilitar un proveedor. La migración conserva las cuentas de correo existentes y agrega identidades externas e intentos de autenticación de un solo uso.

Configura las variables en **Express**. En local usa `api/.env`. En producción configúralas en el servicio que ejecuta Express, en Render o en el entorno del proyecto multiservicio de Vercel según la arquitectura desplegada. `OAUTH_PUBLIC_ORIGIN` es el origen público de **Next.js**, sin barra final. Debe figurar en `FRONTEND_ORIGINS`. Next.js recibe el callback bajo `/api` y lo pasa a Express. Entra por ese mismo dominio para iniciar el flujo.

| Variable en Express | Valor |
|---|---|
| `OAUTH_PUBLIC_ORIGIN` | `http://localhost:3000` para Google y Microsoft localmente. Para Facebook en pruebas usa una URL HTTPS de desarrollo. En producción usa `https://<dominio-de-la-web>`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Identificador y secreto del cliente web de Google |
| `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | Application (client) ID y **valor** del secreto de Microsoft |
| `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` | App ID y App Secret de Meta |
| `FACEBOOK_GRAPH_VERSION` | Versión de Graph API válida para la app. El valor inicial es `v27.0`. |

| Proveedor | Callback local o de pruebas | Callback de producción |
|---|---|---|
| Google | `http://localhost:3000/api/auth/oauth/google/callback` | `https://<dominio-de-la-web>/api/auth/oauth/google/callback` |
| Microsoft | `http://localhost:3000/api/auth/oauth/microsoft/callback` | `https://<dominio-de-la-web>/api/auth/oauth/microsoft/callback` |
| Facebook | `https://<dominio-https-de-pruebas>/api/auth/oauth/facebook/callback` | `https://<dominio-de-la-web>/api/auth/oauth/facebook/callback` |

Usa credenciales separadas por entorno y conserva los secretos en Express. La UI consulta `/api/auth/oauth/providers` y muestra únicamente los proveedores preparados para el origen configurado. Esa ruta solo devuelve los nombres de proveedores y el origen público. Si falta un identificador, un secreto o el origen válido, el botón queda oculto. Los callbacks se registran exactamente como figuran en la tabla, sustituyendo los dominios.

## Google

1. En Google Cloud, abre Google Auth Platform y configura la marca, la audiencia y la pantalla de consentimiento. Si la app está en pruebas, agrega las cuentas de prueba que usarás.
2. En Clientes, crea una credencial OAuth de tipo **Aplicación web**. Agrega el callback de Google bajo **URIs de redirección autorizados**.
3. Copia el ID y el secreto a las variables `GOOGLE_*`. Verifica consentimiento, cancelación y retorno a una reserva con una cuenta autorizada. [Documentación oficial de OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)

## Microsoft

1. En Microsoft Entra, registra una aplicación que admita cuentas personales Microsoft. Este flujo usa el endpoint `consumers` y valida su emisor específico.
2. En **Autenticación**, agrega la plataforma **Web** y registra el callback exacto. En **Certificados y secretos**, crea un secreto y copia su valor al gestor de variables antes de salir de esa pantalla.
3. Configura `MICROSOFT_*` y prueba con una cuenta personal que comparta un correo válido. [Flujo oficial de código y PKCE](https://learn.microsoft.com/entra/identity-platform/v2-oauth2-auth-code-flow) [Configuración del emisor de cuentas personales](https://login.microsoftonline.com/consumers/v2.0/.well-known/openid-configuration)

## Facebook

1. Crea una app en Meta for Developers con el caso de uso de Facebook Login. En la configuración de inicio de sesión web, habilita OAuth web y registra el callback en **Valid OAuth Redirect URIs**.
2. Obtén el App ID y App Secret de la configuración de la app. Configura el acceso a `public_profile` y `email` según el modo de la app. En desarrollo usa una cuenta de prueba con acceso a esa app y el origen HTTPS configurado. Completa requisitos de publicación y revisión de Meta antes de abrir el acceso al público.
3. Configura `FACEBOOK_*`. Express canjea el código del flujo web de Facebook, comprueba que el token de usuario pertenece a la app y coteja el identificador devuelto por `/me` con `debug_token`. [Graph API y permisos](https://developers.facebook.com/docs/graph-api/get-started/) [Validación del token de Meta](https://developers.facebook.com/docs/graph-api/reference/debug_token) [App Secret Proof](https://developers.facebook.com/docs/graph-api/guides/secure-requests)

## Identidad y reservas

- `state` se consume una sola vez en PostgreSQL y queda asociado a una cookie `HttpOnly` con `SameSite=Lax`. El intento caduca en diez minutos. Google y Microsoft usan PKCE S256, `nonce` y tokens OIDC verificados con las claves públicas y el emisor del proveedor. Facebook web usa el código de autorización y la validación de Graph API.
- Para acceder se usa el par proveedor e identificador estable. Si el correo ya existe con otro método, se solicita usar ese método. El correo de perfil de Microsoft o Facebook solo se usa para registrar el dato y detectar colisiones. Google exige `email_verified: true` al registrar un correo. Las cuentas externas se crean como `CLIENT`, con contraseña local nula. Las cuentas de personal se gestionan con su autenticación existente.
- La intención de reserva se guarda junto con el intento OAuth y viaja a Citas después del retorno, conservando el servicio elegido. El navegador recibe la cookie JWT habitual de PetHouse. Los tokens de los proveedores se usan durante el callback y se descartan.

## Apple · evaluación

Se deja como integración opcional. Para web, Apple requiere un Services ID asociado a un App ID principal con Sign in with Apple habilitado, dominios y URLs de retorno registrados y una clave privada. Antes de implementarlo conviene confirmar la disponibilidad de esos recursos y validar el callback `form_post` y sus cookies en un dominio HTTPS. [Configuración oficial para web](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web) [Requisitos del entorno](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple)
