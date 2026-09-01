"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Customer, Sale } from "@/lib/types";
import { Toast, useToast } from "@/components/ui/Toast";

export default function SalesHistoryPage() {
  const { toast, show, dismiss } = useToast();
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Detail Modal state
  const [detailModal, setDetailModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const loadSales = () => {
    setLoading(true);
    Promise.all([
      api.get<Sale[]>("/sales"),
      api.get<Customer[]>("/customers")
    ])
      .then(([s, c]) => {
        setSales(s);
        setCustomers(c);
      })
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSales();
  }, []); // eslint-disable-line

  const getCustomerName = (customerId?: string) => {
    if (!customerId) return "Walk-in Customer";
    const cust = customers.find((c) => c.id === customerId);
    return cust ? cust.full_name : "Unknown Customer";
  };

  const openDetails = (sale: Sale) => {
    setSelectedSale(sale);
    setDetailModal(true);
  };

  const handleDelete = async (saleId: string) => {
    if (!confirm("Are you sure you want to delete this sale? This will restore the sold quantities back into stock!")) return;
    try {
      await api.delete(`/sales/${saleId}`);
      show("Sale deleted and stock levels restored successfully", "success");
      loadSales();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleMarkAsPaid = async (saleId: string) => {
    try {
      await api.put(`/sales/${saleId}/pay`, {});
      show("Sale payment status updated to Paid", "success");
      loadSales();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const filteredSales = sales.filter((s) => {
    const customerName = getCustomerName(s.customer_id).toLowerCase();
    const invoiceNo = s.invoice_number ? s.invoice_number.toLowerCase() : "";
    const q = search.toLowerCase();
    return customerName.includes(q) || invoiceNo.includes(q);
  });

  const calculateBillProfit = (sale: Sale) => {
    const totalCost = sale.line_items.reduce((sum, item) => {
      const cost = item.cost_price !== null && item.cost_price !== undefined 
        ? Number(item.cost_price) 
        : Number(item.unit_price);
      return sum + (cost * item.quantity);
    }, 0);
    return Number(sale.total) - totalCost;
  };

  const filteredTotalAmount = filteredSales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const filteredTotalProfit = filteredSales.reduce((sum, sale) => sum + calculateBillProfit(sale), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1>Sales History</h1>
          <p className="text-slate-500 text-sm mt-1">Review previous sales invoices and records</p>
        </div>
        
        {search && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-4 py-3 text-right shadow-sm">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Search Totals</p>
            <p className="text-lg font-bold text-slate-800">Amount: Rs. {filteredTotalAmount.toFixed(2)}</p>
            <p className="text-sm font-semibold text-emerald-600">Profit: Rs. {filteredTotalProfit.toFixed(2)}</p>
          </div>
        )}
      </div>

      <div className="w-full md:w-80">
        <input
          className="input"
          type="text"
          placeholder="Search by customer name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={8} /></div>
      ) : (
        <Table<Sale & Record<string, unknown>>
          columns={[
            { key: "invoice_number", header: "Invoice No." },
            { 
              key: "created_at", 
              header: "Date/Time", 
              render: (row) => new Date(row.created_at).toLocaleString() 
            },
            { 
              key: "customer_id", 
              header: "Customer", 
              render: (row) => getCustomerName(row.customer_id) 
            },
            { 
              key: "payment_method", 
              header: "Payment",
              render: (row) => (
                <div className="flex flex-col gap-1 items-start">
                  <span className="uppercase font-semibold text-xs text-slate-500">
                    {row.payment_method || "cash"}
                  </span>
                  {row.payment_status === "pending" ? (
                    <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-100 rounded px-1.5 py-0.5">
                      Pending
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5">
                      Paid
                    </span>
                  )}
                </div>
              )
            },
            { 
              key: "total", 
              header: "Total Paid", 
              render: (row) => `Rs. ${Number(row.total).toFixed(2)}` 
            },
            {
              key: "actions",
              header: "Actions",
              className: "text-right",
              render: (row) => (
                <div className="flex gap-2 justify-end" onClick={(e) => e.stopPropagation()}>
                  {row.payment_status === "pending" && (
                    <button 
                      className="btn-primary btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleMarkAsPaid(row.id)}
                    >
                      Mark Paid
                    </button>
                  )}
                  <button 
                    className="btn-secondary btn-sm"
                    onClick={() => openDetails(row)}
                  >
                    View Details
                  </button>
                  <button 
                    className="btn-danger btn-sm"
                    onClick={() => handleDelete(row.id)}
                  >
                    Delete
                  </button>
                </div>
              )
            }
          ]}
          rows={filteredSales as unknown as (Sale & Record<string, unknown>)[]}
          keyField="id"
          onRowClick={openDetails}
          emptyMessage="No sales records registered yet."
        />
      )}

      {/* Sale Details Modal */}
      <Modal open={detailModal} onClose={() => setDetailModal(false)} title={`Invoice Details: ${selectedSale?.invoice_number}`}>
        {selectedSale && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm border-b border-border pb-4">
              <div>
                <p className="text-slate-400 text-xs">Customer Name</p>
                <p className="font-semibold text-slate-800">{getCustomerName(selectedSale.customer_id)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Date / Time</p>
                <p className="font-semibold text-slate-800">{new Date(selectedSale.created_at).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Payment Method</p>
                <p className="font-semibold text-slate-800 uppercase">{selectedSale.payment_method || "cash"}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Payment Status</p>
                <p className={`font-semibold uppercase ${selectedSale.payment_status === "pending" ? "text-red-600" : "text-emerald-600"}`}>
                  {selectedSale.payment_status}
                </p>
              </div>
            </div>

            {selectedSale.payment_status === "pending" && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex justify-between items-center text-amber-800 text-sm">
                <span>This bill payment is currently pending/credit. Has the customer paid now?</span>
                <button
                  className="btn-primary btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    handleMarkAsPaid(selectedSale.id);
                    setDetailModal(false);
                  }}
                >
                  Mark as Paid
                </button>
              </div>
            )}

            <div className="space-y-3">
              <p className="font-semibold text-xs text-slate-400 uppercase tracking-wider">Line Items</p>
              <div className="divide-y divide-border border border-border rounded-lg bg-slate-50/50 p-2">
                {selectedSale.line_items.map((item) => (
                  <div key={item.id} className="flex justify-between py-2 text-sm px-2">
                    <div>
                      <p className="font-semibold text-slate-800">{item.product_name}</p>
                      <p className="text-xs text-slate-400">SKU: {item.sku || "-"} | Rs. {Number(item.unit_price).toFixed(2)} &times; {item.quantity}</p>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-slate-800">Rs. {Number(item.line_total).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-end text-sm space-y-1.5 pt-3 border-t border-border">
              <div className="flex justify-between w-64 text-slate-500">
                <span>Subtotal:</span>
                <span>Rs. {Number(selectedSale.subtotal).toFixed(2)}</span>
              </div>
              {Number(selectedSale.discount) > 0 && (
                <div className="flex justify-between w-64 text-emerald-600">
                  <span>Discount Applied:</span>
                  <span>-Rs. {Number(selectedSale.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between w-64 text-base font-bold text-slate-900 border-t border-border pt-1.5">
                <span>Grand Total:</span>
                <span>Rs. {Number(selectedSale.total).toFixed(2)}</span>
              </div>
              <div className="flex justify-between w-64 text-base font-bold text-emerald-600 border-t border-dashed border-emerald-200 pt-1.5">
                <span>Profit from this Bill:</span>
                <span>Rs. {calculateBillProfit(selectedSale).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button className="btn-primary" onClick={() => setDetailModal(false)}>Close</button>
            </div>
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
