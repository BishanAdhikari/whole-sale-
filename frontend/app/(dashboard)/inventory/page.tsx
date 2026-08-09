"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { Product } from "@/lib/types";

export default function InventoryPage() {
  const { toast, show, dismiss } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");

  // Modals state
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [adjustModal, setAdjustModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [productCode, setProductCode] = useState("");
  const [sku, setSku] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reorderThreshold, setReorderThreshold] = useState("5");
  const [unit, setUnit] = useState("pcs");
  const [costPrice, setCostPrice] = useState("");
  const [adjustDelta, setAdjustDelta] = useState("");
  const [adjustReason, setAdjustReason] = useState("purchase");

  const loadProducts = () => {
    setLoading(true);
    let path = `/products?q=${encodeURIComponent(search)}`;
    if (filter === "low") path += "&low_stock_only=true";
    if (filter === "out") path += "&out_of_stock_only=true";

    api.get<Product[]>(path)
      .then(setProducts)
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, [search, filter]); // eslint-disable-line

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/products/", {
        name,
        product_code: productCode,
        sku: sku || undefined,
        selling_price: parseFloat(sellingPrice),
        cost_price: costPrice ? parseFloat(costPrice) : undefined,
        quantity: parseInt(quantity) || 0,
        reorder_threshold: parseInt(reorderThreshold) || 5,
        unit: unit || "pcs"
      });
      show("Product added successfully", "success");
      setAddModal(false);
      // Clear forms
      setName("");
      setProductCode("");
      setSku("");
      setSellingPrice("");
      setCostPrice("");
      setQuantity("");
      setUnit("pcs");
      loadProducts();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      await api.put(`/products/${selectedProduct.id}`, {
        name,
        product_code: productCode,
        sku: sku || undefined,
        selling_price: parseFloat(sellingPrice),
        cost_price: costPrice ? parseFloat(costPrice) : null,
        reorder_threshold: parseInt(reorderThreshold) || 5,
        unit: unit || "pcs"
      });
      show("Product updated successfully", "success");
      setEditModal(false);
      loadProducts();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      await api.post(`/products/${selectedProduct.id}/adjust-stock`, {
        delta: parseInt(adjustDelta),
        reason: adjustReason
      });
      show("Stock adjusted successfully", "success");
      setAdjustModal(false);
      setAdjustDelta("");
      loadProducts();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const openEdit = (p: Product) => {
    setSelectedProduct(p);
    setName(p.name);
    setProductCode(p.product_code);
    setSku(p.sku || "");
    setSellingPrice(p.selling_price.toString());
    setCostPrice(p.cost_price ? p.cost_price.toString() : "");
    setReorderThreshold(p.reorder_threshold.toString());
    setUnit(p.unit || "pcs");
    setEditModal(true);
  };

  const openAdjust = (p: Product) => {
    setSelectedProduct(p);
    setAdjustDelta("5");
    setAdjustModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to deactivate this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      show("Product deactivated", "success");
      loadProducts();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Inventory & Stock</h1>
          <p className="text-slate-500 text-sm mt-1">Manage catalog and stock adjustments</p>
        </div>
        <button className="btn-primary" onClick={() => setAddModal(true)}>
          Add Product
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="w-full md:w-80">
          <input
            className="input"
            type="text"
            placeholder="Search by name, SKU or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filter tabs */}
        <div className="flex bg-white border border-border rounded-lg p-1 gap-1">
          {(["all", "low", "out"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                filter === f ? "bg-accent text-white" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {f === "all" ? "All Products" : f === "low" ? "Low Stock" : "Out of Stock"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={8} /></div>
      ) : (
        <Table<Product & Record<string, unknown>>
          columns={[
            { key: "name", header: "Product Name" },
            { key: "product_code", header: "Product Code" },
            { key: "sku", header: "SKU" },
            { 
              key: "selling_price", 
              header: "Price", 
              render: (row) => `Rs. ${Number(row.selling_price).toFixed(2)}` 
            },
            { 
              key: "cost_price", 
              header: "Cost Price", 
              render: (row) => row.cost_price ? `Rs. ${Number(row.cost_price).toFixed(2)}` : "-" 
            },
            { 
              key: "quantity", 
              header: "Stock Quantity",
              render: (row) => {
                const out = row.quantity <= 0;
                const low = row.quantity <= row.reorder_threshold;
                const unitStr = row.unit || "pcs";
                return (
                  <span className={`font-semibold ${out ? "text-red-600" : low ? "text-amber-600" : "text-slate-700"}`}>
                    {row.quantity} {unitStr} {out ? "(Out of stock)" : low ? "(Low Stock)" : ""}
                  </span>
                );
              }
            },
            {
              key: "actions",
              header: "Actions",
              className: "text-right",
              render: (row) => (
                <div className="flex gap-2 justify-end">
                  <button className="btn-secondary btn-sm" onClick={() => openAdjust(row)}>
                    Adjust Stock
                  </button>
                  <button className="btn-secondary btn-sm" onClick={() => openEdit(row)}>
                    Edit
                  </button>
                  <button className="btn-danger btn-sm" onClick={() => handleDelete(row.id)}>
                    Deactivate
                  </button>
                </div>
              )
            }
          ]}
          rows={products as unknown as (Product & Record<string, unknown>)[]}
          keyField="id"
          emptyMessage="No matching products found."
        />
      )}

      {/* Add Product Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add New Product">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Product Name *</label>
            <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Product Code / Barcode *</label>
              <input className="input" type="text" value={productCode} onChange={(e) => setProductCode(e.target.value)} required />
            </div>
            <div>
              <label className="label">SKU (Optional)</label>
              <input className="input" type="text" value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Selling Price (Rs.) *</label>
              <input className="input" type="number" step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} required />
            </div>
            <div>
              <label className="label">Cost Price (Rs.) (Optional)</label>
              <input className="input" type="number" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="For earning calculations" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Opening Stock *</label>
              <input className="input" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
            <div>
              <label className="label">Unit (e.g. box, meter)</label>
              <input className="input" type="text" placeholder="pcs" value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
            <div>
              <label className="label">Reorder Threshold</label>
              <input className="input" type="number" value={reorderThreshold} onChange={(e) => setReorderThreshold(e.target.value)} required />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setAddModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Save Product</button>
          </div>
        </form>
      </Modal>

      {/* Edit Product Modal */}
      <Modal open={editModal} onClose={() => setEditModal(false)} title={`Edit Product: ${selectedProduct?.name}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Product Name *</label>
            <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Product Code *</label>
              <input className="input" type="text" value={productCode} onChange={(e) => setProductCode(e.target.value)} required />
            </div>
            <div>
              <label className="label">SKU (Optional)</label>
              <input className="input" type="text" value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Selling Price (Rs.) *</label>
              <input className="input" type="number" step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} required />
            </div>
            <div>
              <label className="label">Cost Price (Rs.) (Optional)</label>
              <input className="input" type="number" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="For earning calculations" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Unit (e.g. box, meter)</label>
              <input className="input" type="text" placeholder="pcs" value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
            <div>
              <label className="label">Reorder Threshold *</label>
              <input className="input" type="number" value={reorderThreshold} onChange={(e) => setReorderThreshold(e.target.value)} required />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setEditModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Update Product</button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal open={adjustModal} onClose={() => setAdjustModal(false)} title={`Adjust Stock: ${selectedProduct?.name}`}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <p className="text-slate-500 text-xs">
            Current Stock: <strong>{selectedProduct?.quantity} {selectedProduct?.unit || "pcs"}</strong>
          </p>
          <div>
            <label className="label">Adjustment Delta (positive or negative) *</label>
            <input
              className="input"
              type="number"
              value={adjustDelta}
              onChange={(e) => setAdjustDelta(e.target.value)}
              placeholder="e.g. 5 to add, -3 to subtract"
              required
            />
          </div>
          <div>
            <label className="label">Adjustment Reason / Notes *</label>
            <input
              className="input"
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g. stock replenishment / damage write-off"
              required
            />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setAdjustModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Adjust</button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
