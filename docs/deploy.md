# Deploy: API en Render, base en Neon, frontend en Vercel

La configuración de la API está en [`render.yaml`](../render.yaml). Los secretos se cargan en los paneles: nunca en el repo.

## 1. Base de datos (Neon)

1. Crear un proyecto nuevo con **Postgres 16** en la región **AWS us-east-1 (N. Virginia)**. No reutilizar la base de otro proyecto.
2. En *Connect*, **desactivar "Connection pooling"**: la API corre migraciones y necesita la conexión directa (el host no lleva `-pooler`).
3. Armar la cadena en formato Npgsql (la API no acepta la URL `postgresql://`):

   ```
   Host=<host>;Database=<base>;Username=<usuario>;Password=<clave>;SSL Mode=VerifyFull;Channel Binding=Require
   ```

PostGIS no hay que activarlo a mano: lo hace la primera migración.

## 2. API (Render)

1. *New → Blueprint* y elegir el repo `AgroNexo`. Render lee `render.yaml` de `main`.
2. Completar los valores que pide:

   | Variable | Valor |
   |---|---|
   | `ConnectionStrings__DefaultConnection` | La cadena del paso 1 |
   | `Storage__FirebaseBucket` | Nombre del bucket de Firebase Storage, sin `gs://` |
   | `Storage__CredentialsJson` | Contenido completo del JSON de la cuenta de servicio con acceso al bucket |

3. Al terminar, `https://<servicio>.onrender.com/health` responde `"status":"Healthy"`. Las migraciones corren al arrancar: si fallan, el deploy falla y el error queda en los logs.

**Sin bucket** la API arranca igual, pero los documentos fiscales no funcionan: el contenedor no puede escribir en su carpeta y el disco del plan gratis se borra en cada reinicio.

## 3. Frontend (Vercel)

1. En el proyecto `agro-nexo`, poner `NEXT_PUBLIC_API_URL` = `https://<servicio>.onrender.com` para Production.
2. **Volver a deployar**: las variables `NEXT_PUBLIC_*` se graban en el build, no alcanza con guardarlas.
3. En Firebase → Authentication → Settings → *Authorized domains*, verificar que esté `agro-nexo.vercel.app`.

## 4. Verificar

Crear una cuenta en <https://agro-nexo.vercel.app>, completar el registro y crear un campo.

## Límites del plan gratis

Render apaga la API tras 15 minutos sin tráfico y el primer pedido siguiente tarda cerca de un minuto. Antes de una demo, abrir `/health` para despertarla.
