import type { Category } from "@/lib/format";
import type { PayState } from "@/components/ui";

export type RowVM = {
  id: string;
  name: string;
  category: Category;
  slots: string;
  planName: string | null;
  phone: string | null;
  state: PayState;
  price: number;
  expected: number;
  pay: null | {
    id: string;
    method: "transferencia" | "efectivo";
    amount: number;
    paidOn: string;
    lateFee: boolean;
    receiptMime: string | null;
    note: string | null;
  };
};
