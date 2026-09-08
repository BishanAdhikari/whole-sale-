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
  const [marginPercent, setMarginPercent] = useState("");
  const [adjustDelta, setAdjustDelta] = useState("");
  const [adjustReason, setAdjustReason] = useState("purchase");

  // History states
  const [historyModal, setHistoryModal] = useState(false);
  const [historyData, setHistoryData] = useState<any>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadProducts = () => {
    setLoading(true);
    let path = `/products?q=${encodeURIComponent(search)}&limit=1000`;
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

  const handleCostPriceChange = (val: string) => {
    setCostPrice(val);
    const cost = parseFloat(val);
    const margin = parseFloat(marginPercent);
    if (!isNaN(cost) && cost > 0 && !isNaN(margin)) {
      const calculated = cost + (cost * margin) / 100;
      setSellingPrice(calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2));
    } else if (!isNaN(cost) && cost > 0 && sellingPrice && !isNaN(parseFloat(sellingPrice))) {
      const sp = parseFloat(sellingPrice);
      const calculatedMargin = ((sp - cost) / cost) * 100;
      setMarginPercent(calculatedMargin % 1 === 0 ? calculatedMargin.toString() : calculatedMargin.toFixed(1));
    }
  };

  const handleMarginChange = (val: string) => {
    setMarginPercent(val);
    const margin = parseFloat(val);
    const cost = parseFloat(costPrice);
    if (!isNaN(cost) && cost > 0) {
      if (!isNaN(margin)) {
        const calculated = cost + (cost * margin) / 100;
        setSellingPrice(calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2));
      } else {
        setSellingPrice("");
      }
    } else if (val) {
      show("Please enter Cost Price first to calculate percentage markup", "error");
    }
  };

  const handleSellingPriceChange = (val: string) => {
    // Detect percentage notation like "10%"
    if (val.includes("%")) {
      const numericPart = parseFloat(val.replace("%", "").trim());
      const cost = parseFloat(costPrice);
      if (!isNaN(numericPart)) {
        setMarginPercent(numericPart.toString());
        if (!isNaN(cost) && cost > 0) {
          const calculated = cost + (cost * numericPart) / 100;
          const spStr = calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2);
          setSellingPrice(spStr);
          return;
        } else {
          show("Please enter Cost Price first to calculate percentage", "error");
          setSellingPrice(val);
          return;
        }
      }
    }

    setSellingPrice(val);
    const sp = parseFloat(val);
    const cost = parseFloat(costPrice);
    if (!isNaN(sp) && !isNaN(cost) && cost > 0) {
      const calculatedMargin = ((sp - cost) / cost) * 100;
      setMarginPercent(calculatedMargin % 1 === 0 ? calculatedMargin.toString() : calculatedMargin.toFixed(1));
    } else {
      setMarginPercent("");
    }
  };

  const resetForm = () => {
    setName("");
    setProductCode("");
    setSku("");
    setSellingPrice("");
    setCostPrice("");
    setMarginPercent("");
    setQuantity("");
    setUnit("pcs");
    setReorderThreshold("5");
  };

  const openAdd = () => {
    resetForm();
    setAddModal(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const sp = parseFloat(sellingPrice);
    if (isNaN(sp) || sp <= 0) {
      show("Selling price is mandatory and must be greater than 0", "error");
      return;
    }
    try {
      await api.post("/products/", {
        name,
        product_code: productCode || undefined,
        sku: sku || undefined,
        selling_price: sp,
        cost_price: costPrice ? parseFloat(costPrice) : undefined,
        quantity: parseInt(quantity) || 0,
        reorder_threshold: parseInt(reorderThreshold) || 5,
        unit: unit || "pcs"
      });
      show("Product added successfully", "success");
      setAddModal(false);
      resetForm();
      loadProducts();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const sp = parseFloat(sellingPrice);
    if (isNaN(sp) || sp <= 0) {
      show("Selling price is mandatory and must be greater than 0", "error");
      return;
    }
    try {
      await api.put(`/products/${selectedProduct.id}`, {
        name,
        product_code: productCode,
        sku: sku || undefined,
        selling_price: sp,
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
    const spStr = p.selling_price.toString();
    const cpStr = p.cost_price ? p.cost_price.toString() : "";
    setSellingPrice(spStr);
    setCostPrice(cpStr);
    if (p.cost_price && Number(p.cost_price) > 0) {
      const margin = ((Number(p.selling_price) - Number(p.cost_price)) / Number(p.cost_price)) * 100;
      setMarginPercent(margin % 1 === 0 ? margin.toString() : margin.toFixed(1));
    } else {
      setMarginPercent("");
    }
    setReorderThreshold(p.reorder_threshold.toString());
    setUnit(p.unit || "pcs");
    setEditModal(true);
  };

  const openAdjust = (p: Product) => {
    setSelectedProduct(p);
    setAdjustDelta("5");
    setAdjustModal(true);
  };

  const openHistory = async (p: Product) => {
    setSelectedProduct(p);
    setHistoryLoading(true);
    setHistoryModal(true);
    setHistoryData(null);
    try {
      const data = await api.get<any>(`/products/${p.id}/sales-summary`);
      setHistoryData(data);
    } catch (err: any) {
      show(err.message, "error");
    } finally {
      setHistoryLoading(false);
    }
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
        <button className="btn-primary" onClick={openAdd}>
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
                  <button className="btn-secondary btn-sm" onClick={() => openHistory(row)}>
                    Sales History
                  </button>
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
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add New Product" size="lg">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Product Name *</label>
            <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Product Code / Barcode (Optional)</label>
              <input className="input" type="text" value={productCode} onChange={(e) => setProductCode(e.target.value)} placeholder="Auto-generated if empty" />
            </div>
            <div>
              <label className="label">SKU (Optional)</label>
              <input className="input" type="text" value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
          </div>

          {/* Pricing & Markup Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Pricing & Markup</span>
              <span className="text-[11px] text-slate-500">
                Direct price or enter markup % (e.g. 10%)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="label h-5 flex items-center whitespace-nowrap">Cost Price (Rs.)</label>
                <input
                  className="input bg-white"
                  type="number"
                  step="0.01"
                  min="0"
                  value={costPrice}
                  onChange={(e) => handleCostPriceChange(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <div>
                <label className="label h-5 flex items-center whitespace-nowrap">Markup (%)</label>
                <div className="relative">
                  <input
                    className="input bg-white pr-7"
                    type="number"
                    step="0.1"
                    value={marginPercent}
                    onChange={(e) => handleMarginChange(e.target.value)}
                    placeholder="e.g. 10"
                  />
                  <span className="absolute right-2.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">%</span>
                </div>
              </div>
              <div>
                <label className="label font-bold text-slate-900 h-5 flex items-center whitespace-nowrap">
                  Selling Price (Rs.) *
                </label>
                <input
                  className="input bg-white font-semibold text-slate-900 border-accent/50 focus:border-accent"
                  type="text"
                  value={sellingPrice}
                  onChange={(e) => handleSellingPriceChange(e.target.value)}
                  placeholder="e.g. 550 or 10%"
                  required
                />
              </div>
            </div>
            {costPrice && sellingPrice && !isNaN(parseFloat(costPrice)) && !isNaN(parseFloat(sellingPrice)) && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 text-slate-600">
                <span>
                  Unit Profit:{" "}
                  <strong className={parseFloat(sellingPrice) >= parseFloat(costPrice) ? "text-emerald-600" : "text-red-600"}>
                    Rs. {(parseFloat(sellingPrice) - parseFloat(costPrice)).toFixed(2)}
                  </strong>
                </span>
                {marginPercent && (
                  <span className="text-slate-500">
                    Markup: <strong className="text-slate-800">+{marginPercent}%</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Opening Stock (Optional)</label>
              <input className="input" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Unit (e.g. box, meter, pcs)</label>
              <input className="input" type="text" placeholder="pcs" value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Reorder Threshold *</label>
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
      <Modal open={editModal} onClose={() => setEditModal(false)} title={`Edit Product: ${selectedProduct?.name}`} size="lg">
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

          {/* Pricing & Markup Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Pricing & Markup</span>
              <span className="text-[11px] text-slate-500">
                Direct price or enter markup % (e.g. 10%)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="label h-5 flex items-center whitespace-nowrap">Cost Price (Rs.)</label>
                <input
                  className="input bg-white"
                  type="number"
                  step="0.01"
                  min="0"
                  value={costPrice}
                  onChange={(e) => handleCostPriceChange(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <div>
                <label className="label h-5 flex items-center whitespace-nowrap">Markup (%)</label>
                <div className="relative">
                  <input
                    className="input bg-white pr-7"
                    type="number"
                    step="0.1"
                    value={marginPercent}
                    onChange={(e) => handleMarginChange(e.target.value)}
                    placeholder="e.g. 10"
                  />
                  <span className="absolute right-2.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">%</span>
                </div>
              </div>
              <div>
                <label className="label font-bold text-slate-900 h-5 flex items-center whitespace-nowrap">
                  Selling Price (Rs.) *
                </label>
                <input
                  className="input bg-white font-semibold text-slate-900 border-accent/50 focus:border-accent"
                  type="text"
                  value={sellingPrice}
                  onChange={(e) => handleSellingPriceChange(e.target.value)}
                  placeholder="e.g. 550 or 10%"
                  required
                />
              </div>
            </div>
            {costPrice && sellingPrice && !isNaN(parseFloat(costPrice)) && !isNaN(parseFloat(sellingPrice)) && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 text-slate-600">
                <span>
                  Unit Profit:{" "}
                  <strong className={parseFloat(sellingPrice) >= parseFloat(costPrice) ? "text-emerald-600" : "text-red-600"}>
                    Rs. {(parseFloat(sellingPrice) - parseFloat(costPrice)).toFixed(2)}
                  </strong>
                </span>
                {marginPercent && (
                  <span className="text-slate-500">
                    Markup: <strong className="text-slate-800">+{marginPercent}%</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Unit (e.g. box, meter, pcs)</label>
              <input className="input" type="text" placeholder="pcs" value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Reorder Threshold *</label>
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

      {/* Product Sales History Modal */}
      <Modal open={historyModal} onClose={() => setHistoryModal(false)} title={`Product Sales History: ${selectedProduct?.name}`}>
        {historyLoading ? (
          <div className="flex justify-center py-10"><Spinner size={6} /></div>
        ) : historyData ? (
          <div className="space-y-6">
            <div>
              <p className="text-xs text-slate-400">Code: {historyData.product_code} {historyData.sku ? `| SKU: ${historyData.sku}` : ""}</p>
            </div>

            {/* Daily/Monthly/Yearly comparison cards */}
            <div className="grid grid-cols-3 gap-4">
              <div className="card bg-slate-50 border border-slate-100 p-3 shadow-none">
                <p className="text-xs text-slate-400 uppercase font-semibold">Today</p>
                <p className="text-xl font-bold text-slate-800 mt-1">{historyData.today.units_sold} {historyData.unit}</p>
                <div className="text-[10px] text-slate-400 mt-1 space-y-0.5">
                  <p>Rev: Rs. {historyData.today.revenue.toFixed(2)}</p>
                  <p className="text-emerald-600">Profit: Rs. {historyData.today.profit.toFixed(2)}</p>
                </div>
              </div>
              
              <div className="card bg-slate-50 border border-slate-100 p-3 shadow-none">
                <p className="text-xs text-slate-400 uppercase font-semibold">This Month</p>
                <p className="text-xl font-bold text-slate-800 mt-1">{historyData.month.units_sold} {historyData.unit}</p>
                <div className="text-[10px] text-slate-400 mt-1 space-y-0.5">
                  <p>Rev: Rs. {historyData.month.revenue.toFixed(2)}</p>
                  <p className="text-emerald-600">Profit: Rs. {historyData.month.profit.toFixed(2)}</p>
                </div>
              </div>

              <div className="card bg-slate-50 border border-slate-100 p-3 shadow-none">
                <p className="text-xs text-slate-400 uppercase font-semibold">This Year</p>
                <p className="text-xl font-bold text-slate-800 mt-1">{historyData.year.units_sold} {historyData.unit}</p>
                <div className="text-[10px] text-slate-400 mt-1 space-y-0.5">
                  <p>Rev: Rs. {historyData.year.revenue.toFixed(2)}</p>
                  <p className="text-emerald-600">Profit: Rs. {historyData.year.profit.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {/* Recent transactions log table */}
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-700 text-sm">Recent Transactions (Last 10)</h4>
              <Table<any>
                columns={[
                  { key: "invoice_number", header: "Invoice" },
                  { 
                    key: "created_at", 
                    header: "Date",
                    render: (row) => new Date(row.created_at).toLocaleString()
                  },
                  { 
                    key: "quantity", 
                    header: "Qty",
                    render: (row) => `${row.quantity} ${historyData.unit}`
                  },
                  { 
                    key: "unit_price", 
                    header: "Unit Price",
                    render: (row) => `Rs. ${Number(row.unit_price).toFixed(2)}`
                  },
                  { 
                    key: "line_total", 
                    header: "Total",
                    render: (row) => `Rs. ${Number(row.line_total).toFixed(2)}`
                  }
                ]}
                rows={historyData.recent_sales}
                keyField="invoice_number"
                emptyMessage="This product has not been sold yet."
              />
            </div>

            <div className="flex justify-end">
              <button className="btn-secondary" type="button" onClick={() => setHistoryModal(false)}>Close</button>
            </div>
          </div>
        ) : (
          <p className="text-center py-6 text-slate-400">Failed to load statistics.</p>
        )}
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
