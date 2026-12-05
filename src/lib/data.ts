import "server-only";
import { sql } from "./db";
import type { Category } from "./format";

export type SlotRef = { id: string; weekday: number; start_time: string; end_time: string };

export type MonthRow = {
  id: string;
  name: string;
  category: Category;
  active: boolean;
  plan_name: string | null;
  price: number | null;
  account_id: string | null;
  phone: string | null;
  email: string | null;
  activated: boolean;
  slots: SlotRef[];
  pay_id: string | null;
  pay_status: "informado" | "confirmado" | null;
  pay_method: "transferencia" | "efectivo" | null;
  pay_amount: number | null;
  pay_paid_on: string | null;
  pay_late_fee: boolean | null;
  pay_receipt_mime: string | null;
  pay_note: string | null;
};

const slotsJson = () => sql`
  coalesce((
    select json_agg(json_build_object('id', sl.id, 'weekday', sl.weekday,
             'start_time', sl.start_time, 'end_time', sl.end_time)
           order by sl.weekday, sl.start_time)
    from enrollments e join slots sl on sl.id = e.slot_id
    where e.student_id = s.id
  ), '[]'::json)`;

/** Estado de la cuota de un mes para cada alumna activa (o que pagó ese mes). */
export async function getMonthRows(period: string): Promise<MonthRow[]> {
  return sql<MonthRow[]>`
    select s.id, s.name, s.category, s.active,
           p.name as plan_name, p.price,
           a.id as account_id, a.phone, a.email, (a.password_hash is not null) as activated,
           ${slotsJson()} as slots,
           pay.id as pay_id, pay.status as pay_status, pay.method as pay_method,
           pay.amount as pay_amount, pay.paid_on as pay_paid_on, pay.late_fee as pay_late_fee,
           pay.receipt_mime as pay_receipt_mime, pay.note as pay_note
    from students s
    left join plans p on p.id = s.plan_id
    left join accounts a on a.id = s.account_id
    left join lateral (
      select * from payments
      where student_id = s.id and kind = 'cuota' and period = ${period} and status <> 'rechazado'
      limit 1
    ) pay on true
    where (s.active and s.joined_on < (${period}::date + interval '1 month'))
       or pay.id is not null
    order by s.name`;
}

export type MethodTotals = {
  month: string; // YYYY-MM
  method: "transferencia" | "efectivo";
  count: number;
  total: number;
};

/**
 * Pagos confirmados por mes y medio de pago.
 * Las cuotas cuentan en el mes al que corresponden; el resto, en el mes en que se pagaron.
 */
export async function getMethodTotals(fromPeriod: string, toPeriod: string): Promise<MethodTotals[]> {
  return sql<MethodTotals[]>`
    select to_char(coalesce(period, date_trunc('month', paid_on)::date), 'YYYY-MM') as month,
           method, count(*)::int as count, sum(amount)::int as total
    from payments
    where status = 'confirmado'
      and coalesce(period, date_trunc('month', paid_on)::date) between ${fromPeriod} and ${toPeriod}
    group by 1, 2
    order by 1, 2`;
}

export type OtherPayment = {
  id: string;
  kind: "clase_suelta" | "otro";
  payer: string;
  amount: number;
  method: "transferencia" | "efectivo";
  status: "informado" | "confirmado";
  paid_on: string;
  note: string | null;
};

/** Clases sueltas y otros cobros del mes */
export async function getOtherPayments(period: string): Promise<OtherPayment[]> {
  return sql<OtherPayment[]>`
    select pay.id, pay.kind, coalesce(s.name, pay.payer_name) as payer, pay.amount, pay.method,
           pay.status, pay.paid_on, pay.note
    from payments pay left join students s on s.id = pay.student_id
    where pay.kind <> 'cuota' and pay.status <> 'rechazado'
      and date_trunc('month', pay.paid_on)::date = ${period}
    order by pay.paid_on desc, pay.created_at desc`;
}

export type SlotWithCount = {
  id: string;
  category: Category;
  weekday: number;
  start_time: string;
  end_time: string;
  capacity: number;
  active: boolean;
  enrolled: number;
};

export async function getSlots(): Promise<SlotWithCount[]> {
  return sql<SlotWithCount[]>`
    select sl.*, (
      select count(*)::int from enrollments e join students s on s.id = e.student_id
      where e.slot_id = sl.id and s.active
    ) as enrolled
    from slots sl
    order by sl.weekday, sl.start_time, sl.category`;
}

export type Plan = {
  id: string;
  name: string;
  category: Category;
  classes_per_week: number;
  price: number;
  active: boolean;
};

export async function getPlans(): Promise<Plan[]> {
  return sql<Plan[]>`select id, name, category, classes_per_week, price, active from plans
                     order by active desc, category, classes_per_week, name`;
}
