# kirkira · turnos y cuotas

App web (pensada para el celular) para el taller de cerámica **Kirkira**.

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

**Reglas de cobro:** la cuota se paga del 1 al día de vencimiento (10, configurable). Después se suma el
recargo (10%, configurable). Solo se cuentan los pagos **confirmados** por una dueña.

**Acceso sin SMS ni costos:** la dueña da de alta a la alumna con su teléfono, genera un link de activación y
se lo manda por WhatsApp con un botón. La alumna elige su contraseña y después entra con teléfono (o email) y
contraseña. Si se la olvida, la dueña le genera otro link.

## Tecnología

- Next.js 16 (App Router, Server Actions) + Tailwind 4.
- PostgreSQL (con el cliente `postgres`) y SQL plano en `db/migrations`.
- Sesiones propias en cookie httpOnly; contraseñas con scrypt.
- Los comprobantes se guardan en la misma base, comprimidos (en general, menos de 300 KB).

## Desarrollo local

```bash
cp .env.example .env.local    # completar DATABASE_URL
npm install
npm run db:migrate            # crea las tablas
npm run db:demo               # (opcional) carga 130 alumnas ficticias
npm run dev
```

Usuarios de la demo (contraseña `kirkira123`): dueña `11 1111 1111` · alumna `11 2222 2222` ·
familia con dos chicos `11 3333 3333`.

## Puesta en producción (gratis)

1. **Base de datos.** Crear un proyecto en [Supabase](https://supabase.com) (región São Paulo). En *Connect*,
   copiar la cadena **Transaction pooler** (puerto 6543): esa es la `DATABASE_URL`.
2. **Crear las tablas y la primera dueña** desde una compu con el proyecto:
   ```bash
   DATABASE_URL="..." npm run db:migrate
   DATABASE_URL="..." npm run crear-admin -- "Nombre" "11 2345 6789" "una-contraseña-segura"
   ```
3. **Publicar.** Subir el repo a GitHub e importarlo en [Vercel](https://vercel.com). Cargar las variables
   `DATABASE_URL` y `APP_URL` y hacer el deploy.
4. **Configurar** desde la app: *Ajustes* (planes, vencimiento, recargo, alias/CBU, WhatsApp del taller,
   otras dueñas), después *Turnos* y por último *Alumnas*.
5. **Instalar en el celular:** abrir la URL y elegir "Agregar a pantalla de inicio".

> Supabase pausa los proyectos gratuitos que pasan una semana sin uso. Con uso diario no pasa; si pasa, se
> reactiva desde su panel.

## Estructura

```
db/migrations/        esquema SQL (npm run db:migrate)
scripts/              migrate, crear-admin, demo
src/lib/              db, auth, fechas, teléfonos, recargos, consultas
src/app/page.tsx      portal de la alumna
src/app/admin/        panel de las dueñas (pagos, alumnas, turnos, estadisticas, ajustes)
src/app/comprobante/  descarga protegida de comprobantes
```

## Próximas etapas

- **Etapa 2 · turnos flexibles:** avisar faltas (24 h antes = crédito), recuperar en otro turno del mismo
  grupo con lugar, tope de 2 recuperaciones por mes, cambios hasta 2 h antes, feriados y cierres.
- **Etapa 3:** recordatorios automáticos, lista de espera, Mercado Pago, exportar a Excel.
