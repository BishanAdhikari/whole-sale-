"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Customer, Sale } from "@/lib/types";
import { Toast, useToast } from "@/components/ui/Toast";

export default function CustomerHistoryPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { toast, show, dismiss } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<Customer>(`/customers/${params.id}`),
      api.get<Sale[]>(`/customers/${params.id}/purchase-history`)
    ])
      .then(([c, s]) => {
        setCustomer(c);
        setSales(s);
      })
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  }, [params.id]); // eslint-disable-line

  if (loading) {
    return (
      <div className="flex justify-center py-20"><Spinner size={8} /></div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button 
          className="btn-secondary btn-sm"
          onClick={() => router.push("/customers")}
        >
          &larr; Back to Customers
        </button>
        <h1>Customer Purchase History</h1>
      </div>

      {customer && (
        <div className="card shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Name</p>
            <p className="text-base font-semibold text-slate-800">{customer.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Phone</p>
            <p className="text-base font-semibold text-slate-800">{customer.phone || "-"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">PAN / VAT</p>
            <p className="text-base font-semibold text-slate-800">{customer.pan_vat || "-"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Address</p>
            <p className="text-base font-semibold text-slate-800">{customer.address || "-"}</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h3>Transactions ({sales.length})</h3>

        {sales.length === 0 ? (
          <div className="card text-center text-slate-400 py-10">
            No sales transactions found for this customer.
          </div>
        ) : (
          sales.map((sale) => (
            <div key={sale.id} className="card shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="font-mono text-sm font-semibold text-slate-800">{sale.invoice_number}</span>
                  <span className="text-slate-400 text-xs ml-3">{new Date(sale.created_at).toLocaleString()}</span>
                </div>
                <div className="text-right">
                  <span className="badge-green">Paid</span>
                </div>
              </div>

              {/* Line items list */}
              <div className="space-y-2">
                {sale.line_items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-slate-600">
                      {item.product_name} <span className="text-slate-400">({item.sku})</span> &times; {item.quantity}
                    </span>
                    <span className="font-medium text-slate-800">
                      Rs. {Number(item.line_total).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="border-t border-border pt-3 flex flex-col items-end text-sm space-y-1">
                <div className="flex justify-between w-64 text-slate-500">
                  <span>Subtotal:</span>
                  <span>Rs. {Number(sale.subtotal).toFixed(2)}</span>
                </div>
                {Number(sale.discount) > 0 && (
                  <div className="flex justify-between w-64 text-emerald-600">
                    <span>Discount:</span>
                    <span>-Rs. {Number(sale.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between w-64 text-base font-bold text-slate-900 border-t border-border pt-1">
                  <span>Total Amount:</span>
                  <span>Rs. {Number(sale.total).toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
