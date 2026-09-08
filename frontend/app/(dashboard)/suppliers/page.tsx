"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { Supplier } from "@/lib/types";

export default function SuppliersPage() {
  const { toast, show, dismiss } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modals state
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [panVat, setPanVat] = useState("");

  const loadSuppliers = () => {
    setLoading(true);
    api.get<Supplier[]>(`/suppliers?q=${encodeURIComponent(search)}`)
      .then(setSuppliers)
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSuppliers();
  }, [search]); // eslint-disable-line

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      show("Supplier company name is mandatory", "error");
      return;
    }
    if (!phone.trim()) {
      show("Supplier phone number is mandatory", "error");
      return;
    }
    try {
      await api.post("/suppliers/", {
        name: name.trim(),
        contact_person: contactPerson.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        pan_vat: panVat.trim() || undefined
      });
      show("Supplier registered successfully", "success");
      setAddModal(false);
      setName("");
      setContactPerson("");
      setPhone("");
      setEmail("");
      setAddress("");
      setPanVat("");
      loadSuppliers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    if (!name.trim()) {
      show("Supplier company name is mandatory", "error");
      return;
    }
    if (!phone.trim()) {
      show("Supplier phone number is mandatory", "error");
      return;
    }
    try {
      await api.put(`/suppliers/${selectedSupplier.id}`, {
        name: name.trim(),
        contact_person: contactPerson.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        pan_vat: panVat.trim() || undefined
      });
      show("Supplier updated successfully", "success");
      setEditModal(false);
      loadSuppliers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const openEdit = (s: Supplier) => {
    setSelectedSupplier(s);
    setName(s.name);
    setContactPerson(s.contact_person || "");
    setPhone(s.phone || "");
    setEmail(s.email || "");
    setAddress(s.address || "");
    setPanVat(s.pan_vat || "");
    setEditModal(true);
  };

  const handleDelete = async (supplierId: string) => {
    if (!confirm("Are you sure you want to delete this supplier?")) return;
    try {
      await api.delete(`/suppliers/${supplierId}`);
      show("Supplier deleted successfully", "success");
      loadSuppliers();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Suppliers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage vendor contact profiles and catalog partners</p>
        </div>
        <button className="btn-primary" onClick={() => setAddModal(true)}>
          Register Supplier
        </button>
      </div>

      <div className="w-full md:w-80">
        <input
          className="input"
          type="text"
          placeholder="Search by supplier name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={8} /></div>
      ) : (
        <Table<Supplier & Record<string, unknown>>
          columns={[
            { key: "name", header: "Supplier Name" },
            { key: "contact_person", header: "Contact Person", render: (row) => row.contact_person || "-" },
            { key: "phone", header: "Phone", render: (row) => row.phone || "-" },
            { key: "email", header: "Email", render: (row) => row.email || "-" },
            { key: "pan_vat", header: "PAN / VAT", render: (row) => row.pan_vat || "-" },
            { key: "address", header: "Address", render: (row) => row.address || "-" },
            {
              key: "actions",
              header: "Actions",
              className: "text-right",
              render: (row) => (
                <div className="flex gap-2 justify-end">
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => openEdit(row)}
                  >
                    Edit Details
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
          rows={suppliers as unknown as (Supplier & Record<string, unknown>)[]}
          keyField="id"
          emptyMessage="No suppliers found."
        />
      )}

      {/* Add Supplier Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Register Supplier">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label font-semibold text-slate-900">Supplier Company Name *</label>
            <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Person</label>
              <input className="input" type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
            </div>
            <div>
              <label className="label">PAN / VAT Number</label>
              <input className="input" type="text" value={panVat} onChange={(e) => setPanVat(e.target.value)} placeholder="e.g. 123456789" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label font-semibold text-slate-900">Phone Number *</label>
              <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98XXXXXXXX" required />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" type="text" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setAddModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Register Vendor</button>
          </div>
        </form>
      </Modal>

      {/* Edit Supplier Modal */}
      <Modal open={editModal} onClose={() => setEditModal(false)} title={`Edit Supplier: ${selectedSupplier?.name}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label font-semibold text-slate-900">Supplier Company Name *</label>
            <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Person</label>
              <input className="input" type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
            </div>
            <div>
              <label className="label">PAN / VAT Number</label>
              <input className="input" type="text" value={panVat} onChange={(e) => setPanVat(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label font-semibold text-slate-900">Phone Number *</label>
              <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98XXXXXXXX" required />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" type="text" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setEditModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Update Vendor</button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
