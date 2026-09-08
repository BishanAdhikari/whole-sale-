"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { Customer } from "@/lib/types";

export default function CustomersPage() {
  const router = useRouter();
  const { toast, show, dismiss } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  // Modals state
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Form fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [panVat, setPanVat] = useState("");

  const loadCustomers = () => {
    setLoading(true);
    api.get<Customer[]>(`/customers?q=${encodeURIComponent(search)}`)
      .then(setCustomers)
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, [search]); // eslint-disable-line

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      show("Customer full name is mandatory", "error");
      return;
    }
    if (!phone.trim()) {
      show("Customer phone number is mandatory", "error");
      return;
    }
    try {
      await api.post("/customers/", {
        full_name: fullName.trim(),
        phone: phone.trim(),
        address: address.trim() || undefined,
        pan_vat: panVat.trim() || undefined
      });
      show("Customer registered successfully", "success");
      setAddModal(false);
      setFullName("");
      setPhone("");
      setAddress("");
      setPanVat("");
      loadCustomers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    if (!fullName.trim()) {
      show("Customer full name is mandatory", "error");
      return;
    }
    if (!phone.trim()) {
      show("Customer phone number is mandatory", "error");
      return;
    }
    try {
      await api.put(`/customers/${selectedCustomer.id}`, {
        full_name: fullName.trim(),
        phone: phone.trim(),
        address: address.trim() || undefined,
        pan_vat: panVat.trim() || undefined
      });
      show("Customer details updated successfully", "success");
      setEditModal(false);
      loadCustomers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const openEdit = (e: React.MouseEvent, c: Customer) => {
    e.stopPropagation();
    setSelectedCustomer(c);
    setFullName(c.full_name);
    setPhone(c.phone || "");
    setAddress(c.address || "");
    setPanVat(c.pan_vat || "");
    setEditModal(true);
  };

  const handleDelete = async (e: React.MouseEvent, customerId: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this customer?")) return;
    try {
      await api.delete(`/customers/${customerId}`);
      show("Customer profile deleted successfully", "success");
      loadCustomers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Customers</h1>
          <p className="text-slate-500 text-sm mt-1">View profiles and purchase histories</p>
        </div>
        <button className="btn-primary" onClick={() => setAddModal(true)}>
          Register Customer
        </button>
      </div>

      <div className="w-full md:w-80">
        <input
          className="input"
          type="text"
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={8} /></div>
      ) : (
        <Table<Customer & Record<string, unknown>>
          columns={[
            { key: "full_name", header: "Customer Name" },
            { key: "phone", header: "Phone Number", render: (row) => row.phone || "-" },
            { key: "address", header: "Address", render: (row) => row.address || "-" },
            { key: "pan_vat", header: "PAN / VAT", render: (row) => row.pan_vat || "-" },
            { 
              key: "created_at", 
              header: "Member Since", 
              render: (row) => new Date(row.created_at).toLocaleDateString() 
            },
            {
              key: "actions",
              header: "Actions",
              className: "text-right",
              render: (row) => (
                <div className="flex gap-2 justify-end" onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="btn-secondary btn-sm"
                    onClick={() => router.push(`/customers/${row.id}`)}
                  >
                    History
                  </button>
                  <button 
                    className="btn-secondary btn-sm"
                    onClick={(e) => openEdit(e, row)}
                  >
                    Edit
                  </button>
                  <button 
                    className="btn-danger btn-sm"
                    onClick={(e) => handleDelete(e, row.id)}
                  >
                    Delete
                  </button>
                </div>
              )
            }
          ]}
          rows={customers as unknown as (Customer & Record<string, unknown>)[]}
          keyField="id"
          onRowClick={(row) => router.push(`/customers/${row.id}`)}
          emptyMessage="No customers found."
        />
      )}

      {/* Add Customer Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Register Customer">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Customer Full Name *</label>
            <input className="input" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label font-semibold text-slate-900">Phone Number *</label>
              <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98XXXXXXXX" required />
            </div>
            <div>
              <label className="label">PAN / VAT Number</label>
              <input className="input" type="text" value={panVat} onChange={(e) => setPanVat(e.target.value)} placeholder="e.g. 123456789" />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" type="text" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setAddModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Register</button>
          </div>
        </form>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal open={editModal} onClose={() => setEditModal(false)} title={`Edit Customer: ${selectedCustomer?.full_name}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Customer Full Name *</label>
            <input className="input" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label font-semibold text-slate-900">Phone Number *</label>
              <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98XXXXXXXX" required />
            </div>
            <div>
              <label className="label">PAN / VAT Number</label>
              <input className="input" type="text" value={panVat} onChange={(e) => setPanVat(e.target.value)} placeholder="e.g. 123456789" />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" type="text" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setEditModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Update Details</button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
