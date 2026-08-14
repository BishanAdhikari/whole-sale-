"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { Expense } from "@/lib/types";

export default function ExpensesPage() {
  const { toast, show, dismiss } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [addModal, setAddModal] = useState(false);

  // Form fields
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");

  const loadExpenses = () => {
    setLoading(true);
    api.get<Expense[]>(`/expenses?q=${encodeURIComponent(search)}`)
      .then(setExpenses)
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExpenses();
  }, [search]); // eslint-disable-line

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || !amount) {
      show("Please enter all required fields", "error");
      return;
    }
    try {
      await api.post("/expenses/", {
        reason,
        amount: parseFloat(amount),
        expense_date: expenseDate ? new Date(expenseDate).toISOString() : undefined
      });
      show("Expense recorded successfully", "success");
      setAddModal(false);
      setReason("");
      setAmount("");
      setExpenseDate("");
      loadExpenses();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this expense?")) return;
    try {
      await api.delete(`/expenses/${id}`);
      show("Expense deleted successfully", "success");
      loadExpenses();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const totalExpenseSum = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Operational Expenses</h1>
          <p className="text-slate-500 text-sm mt-1">Log tea, rent, electricity, travels, and other store operating costs</p>
        </div>
        <button className="btn-primary" onClick={() => setAddModal(true)}>
          Record Expense
        </button>
      </div>

      {/* Overview Stat card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card shadow-sm border-l-4 border-red-500">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Filtered Expenses</p>
          <p className="text-3xl font-bold text-red-600 mt-2">Rs. {totalExpenseSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      <div className="w-full md:w-80">
        <input
          className="input"
          type="text"
          placeholder="Search by reason..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={8} /></div>
      ) : (
        <Table<Expense & Record<string, unknown>>
          columns={[
            {
              key: "expense_date",
              header: "Date/Time",
              render: (row) => new Date(row.expense_date).toLocaleString()
            },
            { key: "reason", header: "Reason / Explanation" },
            {
              key: "amount",
              header: "Amount",
              render: (row) => `Rs. ${Number(row.amount).toFixed(2)}`
            },
            {
              key: "actions",
              header: "Actions",
              className: "text-right",
              render: (row) => (
                <button
                  className="btn-danger btn-sm"
                  onClick={() => handleDelete(row.id)}
                >
                  Delete
                </button>
              )
            }
          ]}
          rows={expenses as unknown as (Expense & Record<string, unknown>)[]}
          keyField="id"
          emptyMessage="No expenses found."
        />
      )}

      {/* Add Expense Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Record Operational Expense">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Expense Reason *</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. Electricity Bill, Office Rent, Staff Lunch"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Amount (Rs.) *</label>
              <input
                className="input"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Expense Date (Optional)</label>
              <input
                className="input"
                type="datetime-local"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setAddModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Record Expense</button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
