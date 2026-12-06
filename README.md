# Turnos y cuotas para talleres

App web (pensada para el celular) para talleres de cerámica (y parecidos). Empezó en el taller **Kirkira**;
cada taller la ve con su nombre, logo y color (*Ajustes › Marca del taller*).

**¿Más de un taller?** Mismo repositorio, una base y un proyecto de Vercel por taller: ver
[docs/NUEVO-TALLER.md](docs/NUEVO-TALLER.md). Ahí también está cómo armar la **demo pública**.

- **Dueñas** (`/admin`): quién pagó y quién no, verificación de transferencias, registro de efectivo y
  clases sueltas, ocupación de turnos, porcentaje transferencia/efectivo, alumnas, planes y ajustes.
- **Alumnas** (`/`): estado de la cuota del mes, datos para transferir, subir el comprobante e historial.
  Las familias con varios chicos ven a todos en una misma cuenta.

## Etapa 1: qué incluye

| Para las dueñas | Para las alumnas |
|---|---|
| Lista del mes: Pagó / Por verificar / Debe / Vencida | Estado de la cuota del mes y monto (con recargo si venció) |
| Verificar la transferencia viendo el comprobante y confirmar o rechazar | Subir el comprobante (las fotos se achican solas) |
| Registrar efectivo en dos toques | Ver el motivo si se rechazó y volver a subirlo |
| Recordatorio por WhatsApp con el mensaje ya escrito | Copiar alias y CBU con un toque |
| Copiar la lista de deudoras para la difusión | Historial de pagos |
| Clases sueltas y otros cobros | Entrar con teléfono **o** email |
| Grilla de turnos con lugares libres | |
| Números: % transferencia/efectivo, cobrado por mes | |
| Alumnas, planes, vencimiento, recargo, otras administradoras | |

**Precios iniciales** (editables en Ajustes): cuota mensual de adultos y adolescentes $96.000 (clase de 2 h),
niños $84.000 (clase de 1 h 15). Clase suelta: adultos/adolescentes $30.000, niños $24.000.

**Estética:** sigue la identidad del taller: logo "kirkira." en serif sobre círculo negro, títulos en
mayúsculas con letras separadas (Jost), etiquetas monoespaciadas (IBM Plex Mono), fondo blanco hueso.

**Reglas de cobro:** la cuota se paga del 1 al día de vencimiento (10, configurable). Después se suma el
recargo (10%, configurable). Solo se cuentan los pagos **confirmados** por una dueña.

**Acceso sin SMS ni costos:** la dueña manda una vez por la lista de difusión el mensaje de *Ajustes › Acceso
de las alumnas*. Cada alumna entra a `/primera-vez`, pone su teléfono (el que cargó el taller) y el código del
taller, y elige su contraseña. Solo funciona para cuentas que todavía no tienen contraseña. La sesión queda
abierta un año en ese celular. Si alguna se olvida la contraseña, la dueña le genera un link personal desde su
ficha y se lo manda por WhatsApp con un botón.

## Etapa 2: faltas, recuperaciones y cierres

**Alumnas** (en el inicio, por cada alumna de la cuenta):
- Ven sus próximas clases de las 2 semanas siguientes.
- **"No puedo ir"** libera el lugar. Si se avisa con al menos 2 h de anticipación, suma un **crédito** para
  recuperar; con menos tiempo, el lugar se libera igual pero no hay crédito.
- **"Cambiarla a otro día"** avisa la falta y anota en otro turno con lugar, en un solo paso.
- **Recuperar:** muestra los turnos de su mismo grupo (adultos, adolescentes o niños) con los lugares libres
  en vivo. Se puede reservar hasta 3 semanas adelante, con un máximo de 2 recuperaciones por mes. El crédito
  dura 30 días desde la clase perdida.
- Se puede deshacer un aviso ("Al final voy", si el lugar sigue libre) o cancelar una recuperación. Si se
  cancela con tiempo, el crédito vuelve.

**Dueñas** (pestaña *Turnos*):
- Agenda semana a semana: ocupación real de cada clase, sumando las de turno fijo, restando faltas y sumando
  recuperaciones.
- En cada clase: quién viene, quién avisó y quién recupera. Pueden marcar faltas (con o sin crédito), anotar
  a alguien (con crédito o como clase extra, incluso sobre el cupo) y cerrar esa clase.
- **Feriados y cierres:** se carga un día entero o un turno puntual, y se elige si se puede recuperar. Las
  alumnas afectadas reciben el crédito automáticamente.
- *Configurar horarios* (dentro de Turnos) es la semana tipo: crear o editar horarios, cupos y alumnas fijas.
- Colores de disponibilidad en cada turno: verde = 5 lugares o más, naranja = de 1 a 4, rojo = completo.
  Las alumnas ven lo mismo en el calendario para recuperar.
- Las reglas (horas de aviso, máximo por mes, validez del crédito, semanas para reservar) se cambian en *Ajustes*.

**"Ya pagué" con sticker NFC o QR:** la dirección `/pagar` abre directamente el aviso de pago de la
alumna (si no inició sesión, primero le pide entrar y después vuelve). Con un toque queda "por verificar" hasta
que una dueña lo confirma. En *Ajustes › Sticker NFC y QR para pagar* está el link para grabar en el sticker
(con la app gratuita NFC Tools) y un cartel imprimible con el QR.

**Datos de demostración:** en *Ajustes* hay un botón que carga 130 alumnas ficticias con pagos, faltas,
recuperaciones y un cierre. También hay otro para vaciar todo. Los dos piden el `SETUP_CODE` y conservan las
cuentas de las dueñas. Para la versión real, agregá en Vercel la variable `DISABLE_DEMO=1` y la sección desaparece.

## Tecnología

- Next.js 16 (App Router, Server Actions) + Tailwind 4.
- PostgreSQL (con el cliente `postgres`) y SQL plano en `db/migrations`.
- Sesiones propias en cookie httpOnly; contraseñas con scrypt.
- Los comprobantes se guardan en la misma base, comprimidos (en general, menos de 300 KB).

## Desarrollo local

```bash
cp .env.example .env.local    # completar DATABASE_URL y SETUP_CODE
npm install
npm run db:migrate            # crea las tablas
npm run db:demo               # (opcional) carga 130 alumnas ficticias
npm run dev
```

Usuarios de la demo (contraseña `demo1234`): dueña `11 1111 1111` · alumna `11 2222 2222` ·
familia con dos chicos `11 3333 3333`.

## Puesta en producción

Se necesitan dos servicios: **Supabase** (la base de datos) y **Vercel** (la página web). Ninguno pide terminal.

### 1. Supabase (base de datos)
1. Crear una cuenta en [supabase.com](https://supabase.com) y elegir **New project**.
2. Nombre: `kirkira`. **Database password:** generar una larga y guardarla en un lugar seguro.
   **Region:** *South America (São Paulo)*.
3. Si aparece la opción **Enable Data API**, desactivarla (la app no la usa).
4. Cuando el proyecto esté listo: botón **Connect** › pestaña **Connection string** › **Transaction pooler**.
   Copiar la URL (termina en `:6543/postgres`) y reemplazar `[YOUR-PASSWORD]` por la contraseña del paso 2.
   Esa es la `DATABASE_URL`. **No la compartas por chat ni la subas a GitHub.**

### 2. Vercel (la página)
1. Crear una cuenta en [vercel.com](https://vercel.com) entrando con GitHub.
2. **Add New › Project** › importar el repositorio `pottery-managment`.
3. En **Environment Variables** cargar:
   - `DATABASE_URL`: la de Supabase.
   - `SETUP_CODE`: una frase secreta cualquiera (mínimo 8 caracteres) para crear la primera cuenta.
4. **Deploy.** En cada deploy se crean o actualizan solas las tablas de la base.
5. Abrir la URL que da Vercel: aparece **Configuración inicial**. Con el `SETUP_CODE` se crea la cuenta de la
   primera dueña. Esa pantalla desaparece una vez creada la cuenta.
6. Opcional: en *Settings › Domains* se puede poner un dominio propio. Si se cambia el dominio, agregar
   `APP_URL` con la dirección nueva (se usa en los links que se mandan por WhatsApp).

### 3. Pasar a uso real
1. Si se cargó la demo: *Ajustes › Datos de demostración › Vaciar todo*. Esto borra las alumnas, los pagos y
   los datos de transferencia de prueba, y también la cuenta "Dueña Demo", que tiene una contraseña conocida.
   Los planes vuelven a los precios del taller.
2. En Vercel, agregá la variable `DISABLE_DEMO=1` y hacé *Redeploy*: la sección de demo desaparece.
3. Las dueñas siguen la lista **Primeros pasos** que aparece en *Pagos*: datos para transferir, WhatsApp,
   horarios, Excel y mensaje de acceso para la difusión. En el menú, **Ayuda** tiene una guía rápida.

### 4. Copias de seguridad (gratis, todos los días)
El repositorio tiene una tarea automática (`.github/workflows/backup.yml`) que todas las noches copia la base,
la cifra y la guarda 30 días en GitHub (pestaña *Actions*). Además, la consulta diaria evita que Supabase
pause el proyecto por inactividad, por ejemplo en vacaciones. Para activarla, en GitHub entrá a
*Settings › Secrets and variables › Actions › New repository secret* y cargá dos secretos:
- `BACKUP_DATABASE_URL`: en Supabase, *Connect*, elegí **Session pooler** (puerto **5432**), con la contraseña
  puesta.
- `BACKUP_PASSPHRASE`: una contraseña larga inventada. **Guardala en un lugar seguro**: sin ella la copia no
  se puede abrir.

Para probarla: *Actions › Copia de seguridad › Run workflow*. GitHub desactiva las tareas programadas si el
repositorio pasa 60 días sin cambios; en ese caso se reactivan desde la misma pantalla.

**Restaurar** (en una base nueva y vacía, por ejemplo un proyecto nuevo de Supabase):
```bash
gpg -d kirkira-AAAA-MM-DD.sql.gz.gpg | gunzip | psql "DIRECCION_DE_LA_BASE_NUEVA"
```
Después se cambia `DATABASE_URL` en Vercel por la base nueva y se hace *Redeploy*.

### Seguridad
- La base solo se usa desde el servidor de la app. Las tablas tienen **RLS activado** y sin permisos para los
  roles públicos de Supabase (`anon`/`authenticated`), así que la API automática de Supabase no expone nada.
- Contraseñas con *scrypt*; sesiones en cookie `httpOnly`; los comprobantes solo los ven las dueñas y la
  propia alumna. Límite de intentos en el ingreso y en "primera vez".
- Encabezados de seguridad: la app no se puede embeber en otros sitios y se fuerza HTTPS.
- Supabase cifra los datos en disco y en tránsito. El plan gratis no tiene backups automáticos: por eso existe
  la copia diaria de arriba.
- **El repositorio es público**: no tiene datos ni contraseñas, pero conviene pasarlo a privado
  (*Settings › General › Danger Zone › Change visibility*). Vercel sigue funcionando igual.

## Importar alumnas desde Excel

*Alumnas › Importar Excel* acepta `.xlsx` y `.csv` (para un `.xls` viejo: abrirlo en Excel y guardarlo como
`.xlsx`). No hace falta usar la plantilla (`public/plantilla-alumnas.xlsx`), porque las columnas se reconocen
por su título: Nombre (o Nombre y Apellido), Teléfono/Celular, Email, Grupo (o Edad), Turno ("Martes 18:30"),
o Día y Hora por separado, Responsable y Notas. Si cada hoja es un turno ("Martes 18hs"), también funciona.

Antes de guardar se muestra una vista previa fila por fila con avisos y errores. Las filas repetidas o que ya
existen se saltean, así que subir el mismo archivo dos veces no duplica nada. Los hermanos con el mismo teléfono
quedan en una sola cuenta, y los turnos que no existen se pueden crear en el momento.

## Estructura

```
db/migrations/        esquema SQL (npm run db:migrate)
scripts/              migrate, crear-admin, demo, plantilla
src/lib/              db, auth, fechas, teléfonos, recargos, consultas
src/app/page.tsx      portal de la alumna
src/app/admin/        panel de las dueñas (pagos, alumnas, turnos, estadisticas, ajustes)
src/app/comprobante/  descarga protegida de comprobantes
```

## Próximas etapas

- **Etapa 3:** recordatorios automáticos, lista de espera, Mercado Pago, exportar a Excel.
