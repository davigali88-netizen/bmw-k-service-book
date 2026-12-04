# Adent · Commandes du laboratoire

Aplicación independiente y adaptable a móvil para gestionar pedidos del laboratorio dental. La interfaz empieza en francés y permite cambiar a español o inglés. Incluye pedidos clínicos vinculados a dentista y paciente, y compras de materiales del laboratorio con foto opcional.

## Arquitectura

- `server/`: API ASP.NET Core 10, autenticación por cuenta y roles, PostgreSQL, pedidos y fotos, eventos en tiempo real y Web Push opcional para responsables.
- `compose.yaml`: PostgreSQL privado, API y Caddy para HTTPS automático.
- `sw.js` / `manifest.webmanifest`: instalación PWA; las respuestas de la API se excluyen de la caché del navegador.

La interfaz requiere la API para iniciar sesión y gestionar pedidos. El servidor estático `serve.ps1` solo muestra los archivos y no es operativo; la opción de servidor local con API y base de datos se describe a continuación. Los pedidos no se guardan en el almacenamiento local del navegador.

## Notificaciones Android

La app puede enviar notificaciones Web Push a las cuentas `manager` y `admin` con una suscripción activa. Cada responsable las activa desde su propio dispositivo con **Activar las notificaciones** y acepta el permiso de Android/Chrome. Los mensajes solo indican si se trata de una nueva orden clínica o una compra de laboratorio; no incluyen nombres ni detalles de pacientes.

El envío está **desactivado hasta configurar VAPID** en el servidor. No requiere crear un proyecto Firebase; Chrome Android entrega los mensajes mediante su servicio push. Se admiten los endpoints oficiales de FCM y Mozilla Push. Genera un par de claves una sola vez en una consola .NET temporal:

```csharp
using WebPush;
var keys = VapidHelper.GenerateVapidKeys();
Console.WriteLine($"Public: {keys.PublicKey}");
Console.WriteLine($"Private: {keys.PrivateKey}");
```

Prepara la consola temporal con `dotnet new console -n GenerateWebPushKeys` y `dotnet add .\GenerateWebPushKeys\ package WebPush --version 1.0.13`; pega el fragmento en `GenerateWebPushKeys/Program.cs` y ejecuta `dotnet run --project .\GenerateWebPushKeys`. No guardes ni compartas la clave privada en el repositorio.

Configura juntas estas variables en el entorno del servidor (`.env` para Docker Compose o variables privadas del servicio Render): `WebPush__Subject` (`mailto:correo-de-contacto` o URL), `WebPush__PublicKey` y `WebPush__PrivateKey`. Conserva la clave privada solo en el servidor y no cambies el par después de que los móviles se suscriban. Si falta alguna, el API informa que las notificaciones aún no están configuradas y no afirma que el envío funcione. Para probar, abre la PWA por HTTPS en Android, inicia sesión como responsable, activa el permiso y crea un pedido sintético desde otra cuenta.

## Fotos y urgencia

Al añadir una foto a una compra de laboratorio, la app la convierte a JPEG con una resolución de hasta 1920 px, la guarda junto con el pedido y la muestra en su ficha. Toca la miniatura para abrirla; usa los controles de zoom o el gesto de pellizcar para ampliar las etiquetas. El archivo seleccionado puede ocupar hasta 20 MB; la imagen convertida debe quedar por debajo de 1,9 MB para guardarse en PostgreSQL. Las fotos son opcionales y solo están disponibles para compras de materiales.

En cada pedido pendiente, usa **! Marcar como urgente** para mostrar la marca roja, destacar la ficha y situarla antes del resto de pendientes. La misma acción permite retirar la urgencia.

## Prueba en este PC (Windows, sin Docker)

Desde PowerShell, en esta carpeta, ejecuta:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local.ps1
```

En el primer inicio descarga los binarios oficiales de PostgreSQL 17, comprueba su SHA-256 y guarda la base de datos en `%LOCALAPPDATA%\AdentLab\data\postgres`. La API y PostgreSQL solo escuchan en `127.0.0.1`; abre `http://127.0.0.1:8080` en este equipo. El script crea `.env.local` con contraseñas aleatorias si aún no existen. Entra con el correo indicado en ese archivo y la contraseña inicial que genera; cámbiala desde la aplicación después de iniciar sesión. No compartas `.env.local`.

Si falta el ejecutable de la API, instala el SDK .NET 10 y, desde esta carpeta, publícala antes de iniciar:

```powershell
dotnet publish .\server\AdentLab.Api.csproj -c Release -r win-x64 --self-contained true -o .\server\bin\Release\net10.0\win-x64\publish
```

Para detener los procesos sin borrar los pedidos, ejecuta `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\stop-local.ps1`. Los registros técnicos están en `%LOCALAPPDATA%\AdentLab\logs`. Para volver a iniciar la app, ejecuta de nuevo el comando de inicio. `ExecutionPolicy Bypass` solo afecta a ese proceso de PowerShell; no cambia la configuración del equipo.

Esta configuración es deliberadamente solo local: la red de este equipo está marcada como pública, así que no se habilita el acceso desde Android ni desde otros equipos. No uses datos identificables de pacientes. La prueba móvil requerirá configurar una red privada y HTTPS de forma segura.

## Alternativa local con Docker

La opción `compose.local.yaml` levanta la API y PostgreSQL en el propio PC; el volumen local conserva los pedidos al detener los contenedores. Requiere Docker Desktop con el motor iniciado.

1. En PowerShell, desde esta carpeta, crea la configuración privada: `Copy-Item .env.local.example .env.local`. Completa las contraseñas vacías con secretos diferentes. Para generar un secreto hexadecimal desde PowerShell, ejecuta esto dos veces y usa un resultado distinto en cada contraseña: `$bytes = New-Object byte[] 32; $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($bytes); [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant(); $rng.Dispose()`.
2. Para probar solo en este PC, deja `LOCAL_BIND_ADDRESS=127.0.0.1` y `LOCAL_ORIGIN=http://127.0.0.1:8080`. Inicia el servidor:

   ```powershell
   docker compose --env-file .env.local -f compose.local.yaml up -d --build
   ```

3. Abre `http://127.0.0.1:8080`. Para detenerlo sin borrar los pedidos: `docker compose --env-file .env.local -f compose.local.yaml down`. No uses `down -v`, porque elimina la base local.

Para probar desde un móvil en una red privada, la opción Docker permite cambiar `LOCAL_BIND_ADDRESS` a `0.0.0.0` y `LOCAL_ORIGIN` a `http://IP-LOCAL-DEL-PC:8080`; limita el firewall al perfil **Privado** y a la subred local. No configures reenvío de puertos en el router ni expongas este servidor a Internet.

El acceso LAN usa HTTP sin cifrar y la instalación PWA en un móvil requiere HTTPS; por tanto, usa datos completamente ficticios. El modo local es solo para una prueba en el equipo o la red de confianza, no para datos de pacientes ni trabajo remoto.

## Prueba remota gratuita (solo datos sintéticos)

Hay un Blueprint de Render en `render.yaml` para una prueba compartida sin contratar un dominio. La demo pública existente usa Frankfurt, HTTPS y el subdominio gratuito `onrender.com`; los cambios de esta tarea no se han desplegado.

1. Publica los cambios de esta app en una rama de GitHub y conecta ese repositorio a Render.
2. Crea un Blueprint y selecciona `laboratorio-pedidos/render.yaml`. Conserva la región Frankfurt y el plan gratuito; usa un correo de prueba y una contraseña única para la cuenta administradora inicial. Las tres variables `WebPush__*` son opcionales; complétalas en la configuración privada del servicio para activar push.
3. Usa únicamente nombres y productos ficticios. El servicio gratuito se suspende tras 15 minutos sin tráfico y puede tardar alrededor de un minuto en reanudarse. La base gratuita tiene 1 GB, no incluye copias de seguridad y caduca a los 30 días; los datos se eliminan si no se actualiza durante el periodo de gracia. No es adecuado para pedidos reales ni datos de pacientes.

## Preparar el VPS

Requisitos: VPS europeo con Docker Engine y Compose plugin, un dominio con DNS apuntando al VPS y acceso SSH. Antes de registrar datos reales, confirma con el proveedor la ubicación, las condiciones de tratamiento de datos, el acceso administrativo y una política de copias de seguridad adecuada para datos de pacientes.

1. Copia el contenido de esta carpeta a un directorio dedicado del VPS. Configura el DNS del dominio y permite tráfico entrante TCP en los puertos 80 y 443; limita SSH a direcciones de confianza.
2. En el VPS, copia `.env.example` a `.env` y sustituye todos los valores de ejemplo. Usa el dominio real y secretos aleatorios únicos; una forma de generar secretos seguros compatibles con la cadena de conexión es `openssl rand -hex 32`. No publiques ni envíes el archivo `.env`.
3. Desde el directorio copiado, inicia el servicio:

   ```sh
   docker compose up -d --build
   docker compose ps
   curl -fsS https://TU-DOMINIO/api/health
   ```

4. Abre `https://TU-DOMINIO`, inicia sesión con la cuenta administradora inicial, cambia su contraseña desde la interfaz y crea cuentas individuales para el equipo. No compartas la cuenta administradora; cada persona puede cambiar su propia contraseña y el cambio cierra las demás sesiones de esa cuenta. El administrador puede desactivar cuentas del equipo y cerrar sus sesiones.
5. En Android, abre la URL en Chrome y toca **Instalar aplicación**. Si no aparece el cuadro de instalación, sigue las instrucciones del botón o abre el menú ⋮ de Chrome y selecciona **Instalar aplicación** / **Añadir a pantalla de inicio**. En otros navegadores se puede usar directamente la interfaz web.

El puerto de PostgreSQL no se publica al exterior. Caddy obtiene y renueva TLS cuando el DNS es correcto y los puertos 80/443 son accesibles. Mantén `.env` privado y protege también el acceso SSH, el host y los volúmenes de Docker.

## Copias de seguridad y restauración

Las fotos se guardan en la base de datos. Para crear una copia SQL desde el directorio de despliegue:

```sh
mkdir -p backups
docker compose exec -T db sh -lc 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > "backups/adent-orders-$(date +%F).sql"
```

Guarda y cifra la copia fuera del VPS, limita su acceso y define una retención. Comprueba periódicamente la restauración en una base aislada antes de confiar en las copias. La restauración JSON que ofrece la app es una sustitución completa de pedidos y solo está permitida al administrador; no reemplaza las copias de seguridad de PostgreSQL.

## Límites de esta primera versión

- Los pedidos y las fotos se comparten entre cuentas y dispositivos conectados.
- El administrador gestiona las cuentas y las copias; el rol de responsable puede marcar y reabrir pedidos o compras sin administrar usuarios ni restaurar datos.
- Los avisos en tiempo real funcionan mientras la app está abierta. Las notificaciones Android requieren configurar las claves VAPID y que cada responsable otorgue permiso en su dispositivo.
- No se importan automáticamente registros de la versión antigua guardados en `localStorage`.
- La demo pública gratuita sigue siendo solo para datos sintéticos; esta versión con Web Push aún no se ha desplegado ni probado contra el servicio remoto. No introduzcas datos identificables hasta completar una revisión de privacidad y copias de seguridad en un entorno adecuado.

## Pruebas focalizadas

Ejecuta las validaciones de fotos, prioridad urgente, privacidad del contenido push y límites de endpoints push con:

```sh
dotnet test server.Tests/AdentLab.Api.Tests.csproj -c Release
```
