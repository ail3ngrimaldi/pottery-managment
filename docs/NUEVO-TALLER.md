# Sumar un taller nuevo

Todos los talleres usan **el mismo código** (este repositorio). Cada taller tiene **su propia base de datos** y
**su propio proyecto en Vercel**. Así los datos de un taller nunca se mezclan con los de otro.

```
                 repositorio (un solo código)
                 /            |              \
     Vercel: kirkira    Vercel: demo     Vercel: otro-taller
          |                  |                  |
     base kirkira       base demo         base otro-taller
```

> Cada `push` a `main` actualiza **todos** los talleres a la vez. Probá los cambios primero en la demo
> (o en un *Preview* de Vercel) antes de subirlos.

## Pasos (unos 15 minutos)

1. **Base de datos.** Crear un proyecto nuevo en Supabase (o en Neon, que tiene un plan gratis con más
   proyectos). Región São Paulo. Copiar la dirección de conexión (*Transaction pooler*, puerto 6543) con la
   contraseña puesta. Esa es la `DATABASE_URL` del taller nuevo.
2. **Vercel.** *Add New › Project* › elegir **el mismo repositorio** `pottery-managment`. Ponerle de nombre
   el del taller (por ejemplo `alfareria-luna`). En **Environment Variables**:
   - `DATABASE_URL`: la del paso 1.
   - `SETUP_CODE`: una frase secreta nueva (mínimo 8 caracteres).
   - `DISABLE_DEMO=1` si el taller va a usar la app de verdad desde el primer día.
3. **Deploy.** Las tablas se crean solas.
4. Abrir la dirección del proyecto: aparece **Configuración inicial**. Con el `SETUP_CODE` se cargan el
   **nombre del taller** y la cuenta de la primera dueña.
5. La app lleva a **Ajustes › Marca del taller**: logo (imagen PNG/JPG/WEBP o texto), color y la frase de la
   pantalla de ingreso. Después, la lista **Primeros pasos** guía el resto (datos para transferir, WhatsApp,
   horarios, Excel con las alumnas).
6. Opcional: dominio propio en *Settings › Domains* y la variable `APP_URL` con esa dirección.

## Demo pública (para mostrar la app)

Un proyecto de Vercel más, con su propia base, que cualquiera puede probar sin contraseña.

1. Crear la base y el proyecto de Vercel como arriba (por ejemplo `taller-demo`), sin `DISABLE_DEMO`.
2. En la configuración inicial ponerle un nombre neutro (por ejemplo *Taller de cerámica*) y, en *Ajustes*,
   elegir color y logo. Cargar los datos con *Ajustes › Datos de demostración › Cargar*.
3. Recién ahora agregar en Vercel estas variables y hacer *Redeploy*:
   - `DEMO_PUBLIC=1`: la pantalla de ingreso muestra los botones **Soy dueña** y **Soy alumna**, y se
     bloquean los cambios de marca, datos de transferencia, contraseñas, nuevas dueñas y subida de archivos.
   - `CRON_SECRET`: una frase secreta larga (mínimo 16 caracteres). Vercel la usa para llamar todas las
     mañanas a `/api/demo-reset`, que vuelve a cargar los datos de ejemplo y cierra las sesiones.

En los talleres reales `/api/demo-reset` no hace nada (responde 404) porque no tienen `DEMO_PUBLIC`.

Datos de la demo: dueña `11 1111 1111`, alumna `11 2222 2222`, familia `11 3333 3333`, contraseña `demo1234`.

## Copias de seguridad

La copia diaria de GitHub (`.github/workflows/backup.yml`) cubre la base cargada en el secreto
`BACKUP_DATABASE_URL`. Para otro taller hay que sumar un par de secretos más y otra tarea igual (o pasar a
Supabase Pro, que ya incluye copias diarias).
