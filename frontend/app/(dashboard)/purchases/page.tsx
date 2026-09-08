"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { Product, Supplier, SupplierPurchase } from "@/lib/types";

interface PurchaseCartItem {
  product: Product;
  quantity: number;
  unitCost: number;
}

export default function PurchasesPage() {
  const { toast, show, dismiss } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<SupplierPurchase[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Cart state
  const [cart, setCart] = useState<PurchaseCartItem[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [billNumber, setBillNumber] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Selected Purchase Modal
  const [detailModal, setDetailModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<SupplierPurchase | null>(null);

  // Quick Add Product state
  const [newProductModal, setNewProductModal] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCode, setNewProdCode] = useState("");
  const [newProdSku, setNewProdSku] = useState("");
  const [newProdCostPrice, setNewProdCostPrice] = useState("");
  const [newProdMarginPercent, setNewProdMarginPercent] = useState("");
  const [newProdSellingPrice, setNewProdSellingPrice] = useState("");
  const [newProdUnit, setNewProdUnit] = useState("pcs");
  const [newProdThreshold, setNewProdThreshold] = useState("5");

  // Quick Add Supplier state
  const [newSupplierModal, setNewSupplierModal] = useState(false);
  const [supplierName, setSupplierName] = useState("");
  const [supplierContact, setSupplierContact] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierEmail, setSupplierEmail] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [supplierPanVat, setSupplierPanVat] = useState("");
  const [creatingSupplier, setCreatingSupplier] = useState(false);

  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get<Product[]>("/products?limit=1000"),
      api.get<Supplier[]>("/suppliers"),
      api.get<SupplierPurchase[]>("/suppliers/purchases")
    ])
      .then(([prods, supps, purchs]) => {
        setProducts(prods);
        setSuppliers(supps);
        setPurchases(purchs);
      })
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []); // eslint-disable-line

  const handleNewProdCostPriceChange = (val: string) => {
    setNewProdCostPrice(val);
    const cost = parseFloat(val);
    const margin = parseFloat(newProdMarginPercent);
    if (!isNaN(cost) && cost > 0 && !isNaN(margin)) {
      const calculated = cost + (cost * margin) / 100;
      setNewProdSellingPrice(calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2));
    } else if (!isNaN(cost) && cost > 0 && newProdSellingPrice && !isNaN(parseFloat(newProdSellingPrice))) {
      const sp = parseFloat(newProdSellingPrice);
      const calculatedMargin = ((sp - cost) / cost) * 100;
      setNewProdMarginPercent(calculatedMargin % 1 === 0 ? calculatedMargin.toString() : calculatedMargin.toFixed(1));
    }
  };

  const handleNewProdMarginChange = (val: string) => {
    setNewProdMarginPercent(val);
    const margin = parseFloat(val);
    const cost = parseFloat(newProdCostPrice);
    if (!isNaN(cost) && cost > 0) {
      if (!isNaN(margin)) {
        const calculated = cost + (cost * margin) / 100;
        setNewProdSellingPrice(calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2));
      } else {
        setNewProdSellingPrice("");
      }
    } else if (val) {
      show("Please enter Cost Price first to calculate markup percentage", "error");
    }
  };

  const handleNewProdSellingPriceChange = (val: string) => {
    if (val.includes("%")) {
      const numericPart = parseFloat(val.replace("%", "").trim());
      const cost = parseFloat(newProdCostPrice);
      if (!isNaN(numericPart)) {
        setNewProdMarginPercent(numericPart.toString());
        if (!isNaN(cost) && cost > 0) {
          const calculated = cost + (cost * numericPart) / 100;
          const spStr = calculated % 1 === 0 ? calculated.toString() : calculated.toFixed(2);
          setNewProdSellingPrice(spStr);
          return;
        } else {
          show("Please enter Cost Price first to calculate percentage", "error");
          setNewProdSellingPrice(val);
          return;
        }
      }
    }

    setNewProdSellingPrice(val);
    const sp = parseFloat(val);
    const cost = parseFloat(newProdCostPrice);
    if (!isNaN(sp) && !isNaN(cost) && cost > 0) {
      const calculatedMargin = ((sp - cost) / cost) * 100;
      setNewProdMarginPercent(calculatedMargin % 1 === 0 ? calculatedMargin.toString() : calculatedMargin.toFixed(1));
    } else {
      setNewProdMarginPercent("");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName) return;
    const sp = parseFloat(newProdSellingPrice);
    if (isNaN(sp) || sp <= 0) {
      show("Selling price is mandatory and must be greater than 0", "error");
      return;
    }
    try {
      const created = await api.post<Product>("/products/", {
        name: newProdName,
        product_code: newProdCode || undefined,
        sku: newProdSku || undefined,
        selling_price: sp,
        cost_price: newProdCostPrice ? parseFloat(newProdCostPrice) : undefined,
        quantity: 0,
        reorder_threshold: parseInt(newProdThreshold) || 5,
        unit: newProdUnit || "pcs"
      });
      show(`Product '${created.name}' created in inventory successfully!`, "success");
      
      setNewProductModal(false);
      setNewProdName("");
      setNewProdCode("");
      setNewProdSku("");
      setNewProdCostPrice("");
      setNewProdMarginPercent("");
      setNewProdSellingPrice("");
      setNewProdUnit("pcs");
      setNewProdThreshold("5");

      // Refresh list
      const updatedProducts = await api.get<Product[]>("/products?limit=1000");
      setProducts(updatedProducts);

      // Add to purchase cart
      addToCart(created);
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const handleQuickAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      show("Supplier company name is mandatory", "error");
      return;
    }
    if (!supplierPhone.trim()) {
      show("Supplier phone number is mandatory", "error");
      return;
    }
    setCreatingSupplier(true);
    try {
      const created = await api.post<Supplier>("/suppliers/", {
        name: supplierName.trim(),
        contact_person: supplierContact.trim() || undefined,
        phone: supplierPhone.trim(),
        email: supplierEmail.trim() || undefined,
        address: supplierAddress.trim() || undefined,
        pan_vat: supplierPanVat.trim() || undefined
      });
      show(`Supplier '${created.name}' registered successfully!`, "success");

      setNewSupplierModal(false);
      setSupplierName("");
      setSupplierContact("");
      setSupplierPhone("");
      setSupplierEmail("");
      setSupplierAddress("");
      setSupplierPanVat("");

      // Refresh suppliers list
      const updatedSupps = await api.get<Supplier[]>("/suppliers");
      setSuppliers(updatedSupps);

      // Auto-select this newly registered supplier
      if (created?.id) {
        setSelectedSupplierId(created.id);
      }
    } catch (err: any) {
      show(err.message || "Failed to register supplier", "error");
    } finally {
      setCreatingSupplier(false);
    }
  };

  const handleStartEdit = (purchase: SupplierPurchase) => {
    setEditingPurchaseId(purchase.id);
    setSelectedSupplierId(purchase.supplier_id || "");
    setBillNumber(purchase.bill_number || "");
    
    const cartItems: PurchaseCartItem[] = purchase.line_items.map((item) => {
      const prod = products.find((p) => p.id === item.product_id) || {
        id: item.product_id || "",
        name: item.product_name,
        product_code: "",
        selling_price: 0,
        quantity: 0,
        reorder_threshold: 5,
        is_active: true,
        created_at: ""
      };
      return {
        product: prod as Product,
        quantity: item.quantity,
        unitCost: Number(item.unit_cost)
      };
    });
    setCart(cartItems);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addToCart = (product: Product) => {
    const existing = cart.find((item) => item.product.id === product.id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1, unitCost: product.cost_price || 0 }]);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(cart.filter((item) => item.product.id !== productId));
      return;
    }
    setCart(
      cart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const updateCost = (productId: string, unitCost: number) => {
    setCart(
      cart.map((item) =>
        item.product.id === productId ? { ...item, unitCost: unitCost >= 0 ? unitCost : 0 } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.unitCost * item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      show("Please add products to the purchase cart first", "error");
      return;
    }
    if (!selectedSupplierId) {
      show("Please select a Supplier", "error");
      return;
    }

    setCheckoutLoading(true);
    try {
      const payload = {
        supplier_id: selectedSupplierId,
        bill_number: billNumber || undefined,
        line_items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_cost: item.unitCost
        }))
      };

      if (editingPurchaseId) {
        await api.put(`/suppliers/purchases/${editingPurchaseId}`, payload);
        show("Stock purchase log updated successfully!", "success");
        setEditingPurchaseId(null);
      } else {
        await api.post("/suppliers/purchases", payload);
        show("Stock purchase registered successfully. Stock levels updated!", "success");
      }

      setCart([]);
      setBillNumber("");
      setSelectedSupplierId("");
      loadData();
    } catch (err: any) {
      show(err.message, "error");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const openDetails = (pur: SupplierPurchase) => {
    setSelectedPurchase(pur);
    setDetailModal(true);
  };

  const handleDelete = async (purchaseId: string) => {
    if (!confirm("Are you sure you want to delete this purchase log? This will subtract the purchased quantities from your stock levels!")) return;
    try {
      await api.delete(`/suppliers/purchases/${purchaseId}`);
      show("Stock purchase log deleted and stock levels restored successfully", "success");
      loadData();
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.product_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1>Stock Purchases</h1>
        <p className="text-slate-500 text-sm mt-1">Record purchases from suppliers to increase stock levels and log cost values</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column: product picker */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card shadow-sm space-y-4">
            <h3>Add Items to Purchase Bill</h3>
            <div className="flex gap-4">
              <input
                className="input flex-1"
                type="text"
                placeholder="Search product to buy..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="btn-primary shrink-0" type="button" onClick={() => setNewProductModal(true)}>
                + New Product
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-10"><Spinner size={6} /></div>
            ) : (
              <div className="max-h-[45vh] overflow-y-auto divide-y divide-border">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex justify-between items-center py-2.5 hover:bg-slate-50 px-2 rounded-md transition-colors cursor-pointer"
                    onClick={() => addToCart(p)}
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-400">Code: {p.product_code} | Current Stock: {p.quantity} {p.unit || "pcs"}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-slate-400">Current Cost: Rs. {Number(p.cost_price || 0).toFixed(2)}</span>
                      <button className="btn-secondary btn-sm">Select</button>
                    </div>
                  </div>
                ))}
                {filteredProducts.length === 0 && (
                  <p className="text-center py-6 text-slate-400 text-sm">No products found.</p>
                )}
              </div>
            )}
          </div>

          {/* History of purchases table */}
          <div className="card shadow-sm">
            <h3 className="mb-4">Recent Stock Purchases Logs</h3>
            {loading ? (
              <div className="flex justify-center py-6"><Spinner size={6} /></div>
            ) : (
              <Table<SupplierPurchase & Record<string, unknown>>
                columns={[
                  {
                    key: "purchase_date",
                    header: "Date",
                    render: (row) => new Date(row.purchase_date).toLocaleString()
                  },
                  {
                    key: "supplier",
                    header: "Supplier",
                    render: (row) => row.supplier?.name || "Unknown"
                  },
                  { key: "bill_number", header: "Bill Number", render: (row) => row.bill_number || "-" },
                  {
                    key: "total_amount",
                    header: "Total Cost",
                    render: (row) => `Rs. ${Number(row.total_amount).toFixed(2)}`
                  },
                  {
                    key: "actions",
                    header: "Action",
                    className: "text-right",
                    render: (row) => (
                      <div className="flex gap-2 justify-end">
                        <button className="btn-secondary btn-sm" onClick={() => handleStartEdit(row)}>
                          Edit
                        </button>
                        <button className="btn-secondary btn-sm" onClick={() => openDetails(row)}>
                          View Details
                        </button>
                        <button className="btn-danger btn-sm" onClick={() => handleDelete(row.id)}>
                          Delete
                        </button>
                      </div>
                    )
                  }
                ]}
                rows={purchases as unknown as (SupplierPurchase & Record<string, unknown>)[]}
                keyField="id"
                emptyMessage="No stock purchase logs found."
              />
            )}
          </div>
        </div>

        {/* Right column: purchase cart & vendor link */}
        <div className="space-y-6">
          <div className="card shadow-sm space-y-6">
            <h3>Purchase Cart</h3>

            <div className="space-y-4 max-h-[35vh] overflow-y-auto">
              {cart.map((item) => (
                <div key={item.product.id} className="flex justify-between items-start text-sm border-b border-slate-50 pb-2">
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-semibold text-slate-800 truncate">{item.product.name}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs text-slate-400">Unit Cost (Rs.):</span>
                      <input
                        className="input w-24 py-0.5 px-1.5 text-xs text-left"
                        type="number"
                        step="0.01"
                        value={item.unitCost}
                        onChange={(e) => updateCost(item.product.id, parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      className="input w-16 text-center py-1 px-2"
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateQuantity(item.product.id, parseInt(e.target.value) || 0)}
                    />
                    <button
                      className="text-red-500 hover:text-red-700 font-bold"
                      onClick={() => removeFromCart(item.product.id)}
                    >
                      &times;
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <p className="text-center py-10 text-slate-400 text-sm">Cart is empty. Select products to buy.</p>
              )}
            </div>

            <div className="border-t border-border pt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label mb-0 font-medium">Select Supplier *</label>
                  <button
                    type="button"
                    onClick={() => setNewSupplierModal(true)}
                    className="text-xs font-semibold text-primary-600 hover:text-primary-700 hover:underline cursor-pointer"
                  >
                    + New Supplier
                  </button>
                </div>
                <div className="flex gap-2">
                  <select
                    className="input flex-1"
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.phone ? `(${s.phone})` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setNewSupplierModal(true)}
                    className="btn-primary text-xs px-3 py-1.5 shrink-0 whitespace-nowrap"
                    title="Register New Supplier"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div>
                <label className="label">Supplier Bill Number</label>
                <input
                  className="input"
                  type="text"
                  placeholder="e.g. BILL-9921"
                  value={billNumber}
                  onChange={(e) => setBillNumber(e.target.value)}
                />
              </div>

              <div className="border-t border-border pt-4 flex justify-between items-center text-slate-800 font-semibold">
                <span>Total Bill Cost:</span>
                <span className="text-xl font-bold text-slate-900">Rs. {subtotal.toFixed(2)}</span>
              </div>

              {editingPurchaseId && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800 text-xs flex justify-between items-center mb-2">
                  <span>Currently editing a purchase bill log.</span>
                  <button 
                    className="underline font-bold text-amber-950" 
                    type="button" 
                    onClick={() => {
                      setEditingPurchaseId(null);
                      setCart([]);
                      setBillNumber("");
                      setSelectedSupplierId("");
                    }}
                  >
                    Cancel Edit
                  </button>
                </div>
              )}

              <button
                className={`w-full py-3 ${editingPurchaseId ? "btn-secondary bg-amber-600 hover:bg-amber-700 text-white" : "btn-primary"}`}
                disabled={checkoutLoading || cart.length === 0}
                onClick={handleCheckout}
              >
                {checkoutLoading 
                  ? "Processing..." 
                  : editingPurchaseId 
                    ? "Save Edited Purchase" 
                    : "Complete Stock Purchase"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      <Modal open={detailModal} onClose={() => setDetailModal(false)} title="Stock Purchase Bill Details">
        {selectedPurchase && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Supplier Vendor</p>
                <p className="text-sm font-semibold text-slate-800">{selectedPurchase.supplier?.name || "Unknown Vendor"}</p>
                <p className="text-xs text-slate-500 mt-1">{selectedPurchase.supplier?.contact_person}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Purchase details</p>
                <p className="text-xs text-slate-600">Bill Number: <strong>{selectedPurchase.bill_number || "-"}</strong></p>
                <p className="text-xs text-slate-600">Date: <strong>{new Date(selectedPurchase.purchase_date).toLocaleString()}</strong></p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-slate-700 text-sm">Line Items Purchased</h4>
              <Table<any>
                columns={[
                  { key: "product_name", header: "Product" },
                  { key: "quantity", header: "Quantity Bought" },
                  {
                    key: "unit_cost",
                    header: "Unit Cost",
                    render: (row) => `Rs. ${Number(row.unit_cost).toFixed(2)}`
                  },
                  {
                    key: "line_total",
                    header: "Total Cost",
                    render: (row) => `Rs. ${Number(row.line_total).toFixed(2)}`
                  }
                ]}
                rows={selectedPurchase.line_items}
                keyField="id"
                emptyMessage="No items found."
              />
            </div>

            <div className="border-t border-border pt-4 flex justify-between items-center text-slate-800 font-semibold">
              <span>Total Bill Amount:</span>
              <span className="text-xl font-bold text-slate-900">Rs. {Number(selectedPurchase.total_amount).toFixed(2)}</span>
            </div>

            <div className="flex justify-end pt-2">
              <button className="btn-secondary" type="button" onClick={() => setDetailModal(false)}>Close</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Add Product Modal */}
      <Modal open={newProductModal} onClose={() => setNewProductModal(false)} title="Quick Create Product" size="lg">
        <form onSubmit={handleCreateProduct} className="space-y-4">
          <div>
            <label className="label">Product Name *</label>
            <input className="input" type="text" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Product Code / Barcode (Optional)</label>
              <input className="input" type="text" value={newProdCode} onChange={(e) => setNewProdCode(e.target.value)} placeholder="Auto-generated if empty" />
            </div>
            <div>
              <label className="label">SKU (Optional)</label>
              <input className="input" type="text" value={newProdSku} onChange={(e) => setNewProdSku(e.target.value)} />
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
                  value={newProdCostPrice}
                  onChange={(e) => handleNewProdCostPriceChange(e.target.value)}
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
                    value={newProdMarginPercent}
                    onChange={(e) => handleNewProdMarginChange(e.target.value)}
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
                  value={newProdSellingPrice}
                  onChange={(e) => handleNewProdSellingPriceChange(e.target.value)}
                  placeholder="e.g. 550 or 10%"
                  required
                />
              </div>
            </div>
            {newProdCostPrice && newProdSellingPrice && !isNaN(parseFloat(newProdCostPrice)) && !isNaN(parseFloat(newProdSellingPrice)) && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 text-slate-600">
                <span>
                  Unit Profit:{" "}
                  <strong className={parseFloat(newProdSellingPrice) >= parseFloat(newProdCostPrice) ? "text-emerald-600" : "text-red-600"}>
                    Rs. {(parseFloat(newProdSellingPrice) - parseFloat(newProdCostPrice)).toFixed(2)}
                  </strong>
                </span>
                {newProdMarginPercent && (
                  <span className="text-slate-500">
                    Markup: <strong className="text-slate-800">+{newProdMarginPercent}%</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Unit (e.g. box, meter, pcs)</label>
              <input className="input" type="text" placeholder="pcs" value={newProdUnit} onChange={(e) => setNewProdUnit(e.target.value)} />
            </div>
            <div>
              <label className="label h-5 flex items-center whitespace-nowrap">Reorder Threshold *</label>
              <input className="input" type="number" value={newProdThreshold} onChange={(e) => setNewProdThreshold(e.target.value)} required />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setNewProductModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Create & Add to Cart</button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Supplier Modal */}
      <Modal open={newSupplierModal} onClose={() => setNewSupplierModal(false)} title="Register Supplier">
        <form onSubmit={handleQuickAddSupplier} className="space-y-4">
          <div>
            <label className="label font-semibold text-slate-900">Supplier Company Name *</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. Acme Distributions"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Person</label>
              <input
                className="input"
                type="text"
                placeholder="e.g. John Doe"
                value={supplierContact}
                onChange={(e) => setSupplierContact(e.target.value)}
              />
            </div>
            <div>
              <label className="label">PAN / VAT Number</label>
              <input
                className="input"
                type="text"
                value={supplierPanVat}
                onChange={(e) => setSupplierPanVat(e.target.value)}
                placeholder="e.g. 123456789"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label font-semibold text-slate-900">Phone Number *</label>
              <input
                className="input"
                type="tel"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
                placeholder="e.g. 98XXXXXXXX"
                required
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input
                className="input"
                type="email"
                value={supplierEmail}
                onChange={(e) => setSupplierEmail(e.target.value)}
                placeholder="supplier@example.com"
              />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. Kathmandu, Nepal"
              value={supplierAddress}
              onChange={(e) => setSupplierAddress(e.target.value)}
            />
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setNewSupplierModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" type="submit" disabled={creatingSupplier}>
              {creatingSupplier ? "Registering..." : "Register Vendor"}
            </button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
