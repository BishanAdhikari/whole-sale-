"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Toast, useToast } from "@/components/ui/Toast";
import { Product, Customer } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";

interface CartItem {
  product: Product;
  quantity: number;
  customPrice?: number;
}

export default function POSPage() {
  const { toast, show, dismiss } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [discount, setDiscount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Customer search & registration state
  const [customerModal, setCustomerModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustAddress, setNewCustAddress] = useState("");
  const [newCustPanVat, setNewCustPanVat] = useState("");

  useEffect(() => {
    Promise.all([
      api.get<Product[]>("/products?limit=1000"),
      api.get<Customer[]>("/customers?limit=1000")
    ])
      .then(([p, c]) => {
        setProducts(p);
        setCustomers(c);
      })
      .catch((err) => show(err.message, "error"))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.product_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCustomers = customers.filter((c) => {
    if (!customerSearch.trim()) return true;
    const term = customerSearch.toLowerCase().trim();
    const nameMatch = c.full_name.toLowerCase().includes(term);
    const phoneMatch = c.phone ? c.phone.toLowerCase().includes(term) : false;
    return nameMatch || phoneMatch;
  });

  const selectedCustomerObj = customers.find((c) => c.id === selectedCustomerId);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) {
      show("Customer full name is mandatory", "error");
      return;
    }
    if (!newCustPhone.trim()) {
      show("Customer phone number is mandatory", "error");
      return;
    }
    try {
      const created = await api.post<Customer>("/customers/", {
        full_name: newCustName.trim(),
        phone: newCustPhone.trim(),
        address: newCustAddress.trim() || undefined,
        pan_vat: newCustPanVat.trim() || undefined
      });
      show(`Customer '${created.full_name}' registered successfully!`, "success");
      
      setCustomerModal(false);
      setNewCustName("");
      setNewCustPhone("");
      setNewCustAddress("");
      setNewCustPanVat("");

      const updatedCustomers = await api.get<Customer[]>("/customers?limit=1000");
      setCustomers(updatedCustomers);

      setSelectedCustomerId(created.id);
    } catch (err: any) {
      show(err.message, "error");
    }
  };

  const addToCart = (product: Product) => {
    if (product.quantity <= 0) {
      show(`'${product.name}' is out of stock!`, "error");
      return;
    }

    const existing = cart.find((item) => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.quantity) {
        show(`Insufficient stock. Only ${product.quantity} ${product.unit || "pcs"} available.`, "error");
        return;
      }
      setCart(
        cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const item = cart.find((i) => i.product.id === productId);
    if (!item) return;

    if (quantity <= 0) {
      setCart(cart.filter((i) => i.product.id !== productId));
      return;
    }

    if (quantity > item.product.quantity) {
      show(`Insufficient stock. Only ${item.product.quantity} ${item.product.unit || "pcs"} available.`, "error");
      return;
    }

    setCart(
      cart.map((i) =>
        i.product.id === productId ? { ...i, quantity } : i
      )
    );
  };

  const updatePrice = (productId: string, price: number) => {
    setCart(
      cart.map((i) =>
        i.product.id === productId ? { ...i, customPrice: price } : i
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + (item.customPrice !== undefined ? item.customPrice : item.product.selling_price) * item.quantity, 0);
  const discountVal = parseFloat(discount) || 0;
  const total = Math.max(0, subtotal - discountVal);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      show("Cart is empty!", "error");
      return;
    }

    setCheckoutLoading(true);
    try {
      await api.post("/sales/checkout", {
        customer_id: selectedCustomerId || undefined,
        discount: discountVal,
        payment_method: paymentMethod,
        payment_status: paymentMethod === "pending" ? "pending" : "paid",
        line_items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: item.customPrice !== undefined ? item.customPrice : item.product.selling_price
        }))
      });

      show("Checkout completed successfully!", "success");
      setCart([]);
      setDiscount("0");
      setSelectedCustomerId("");
      
      // Reload products list to get updated stock quantities
      const p = await api.get<Product[]>("/products?limit=1000");
      setProducts(p);
    } catch (err: any) {
      show(err.message, "error");
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1>POS / Checkout</h1>
        <p className="text-slate-500 text-sm mt-1">Search products and process transactions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Product selection */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card shadow-sm space-y-4">
            <h3>Select Products</h3>
            <input
              className="input"
              type="text"
              placeholder="Search product by name or barcode code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            {loading ? (
              <div className="flex justify-center py-10"><Spinner size={6} /></div>
            ) : (
              <div className="max-h-[50vh] overflow-y-auto divide-y divide-border">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex justify-between items-center py-2.5 hover:bg-slate-50 px-2 rounded-md transition-colors cursor-pointer"
                    onClick={() => addToCart(p)}
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-400">Code: {p.product_code} | Stock: {p.quantity} {p.unit || "pcs"} | Cost: Rs. {Number(p.cost_price).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold text-slate-900">Rs. {Number(p.selling_price).toFixed(2)}</span>
                      <button
                        className="btn-secondary btn-sm"
                        disabled={p.quantity <= 0}
                      >
                        {p.quantity <= 0 ? "Out of Stock" : "Add"}
                      </button>
                    </div>
                  </div>
                ))}
                {filteredProducts.length === 0 && (
                  <p className="text-center py-6 text-slate-400 text-sm">No products found.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Cart and Checkout parameters */}
        <div className="space-y-6">
          <div className="card shadow-sm space-y-6">
            <h3>Shopping Cart</h3>

            {/* Cart Items */}
            <div className="space-y-4 max-h-[35vh] overflow-y-auto">
              {cart.map((item) => (
                <div key={item.product.id} className="flex justify-between items-start text-sm">
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-semibold text-slate-800 truncate">{item.product.name}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs text-slate-400">Price (Rs.):</span>
                      <input
                        className="input w-24 py-0.5 px-1.5 text-xs text-left"
                        type="number"
                        step="0.01"
                        value={item.customPrice !== undefined ? item.customPrice : item.product.selling_price}
                        onChange={(e) => updatePrice(item.product.id, parseFloat(e.target.value) || 0)}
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
                <p className="text-center py-10 text-slate-400 text-sm">Cart is empty. Add products to start checkout.</p>
              )}
            </div>

            {/* Config & Totals */}
            <div className="border-t border-border pt-4 space-y-4">
              <div>
                <label className="label font-semibold text-slate-800">Link Customer</label>
                {selectedCustomerObj ? (
                  <div className="flex items-center justify-between p-2.5 bg-accent-light/40 border border-accent/40 rounded-lg text-sm">
                    <div>
                      <div className="font-semibold text-accent">{selectedCustomerObj.full_name}</div>
                      <div className="text-xs text-slate-500 font-mono">Phone: {selectedCustomerObj.phone || "N/A"}</div>
                    </div>
                    <button
                      type="button"
                      className="text-xs text-slate-500 hover:text-red-600 bg-white border border-border px-2.5 py-1 rounded-md font-medium transition-colors"
                      onClick={() => setSelectedCustomerId("")}
                    >
                      Clear / Walk-in ✕
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          className="input pr-8 text-xs"
                          type="text"
                          placeholder="Search customer by name or phone..."
                          value={customerSearch}
                          onChange={(e) => {
                            setCustomerSearch(e.target.value);
                            setCustomerDropdownOpen(true);
                          }}
                          onFocus={() => setCustomerDropdownOpen(true)}
                        />
                        {customerSearch && (
                          <button
                            type="button"
                            className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-600"
                            onClick={() => setCustomerSearch("")}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <button
                        className="btn-primary shrink-0 px-3 py-1.5 text-xs font-semibold"
                        type="button"
                        onClick={() => {
                          setNewCustName(customerSearch);
                          setCustomerModal(true);
                        }}
                      >
                        + New
                      </button>
                    </div>

                    {customerDropdownOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-border rounded-lg shadow-xl z-30 max-h-52 overflow-y-auto">
                        <button
                          type="button"
                          className="w-full text-left px-3 py-2 text-xs text-slate-500 hover:bg-slate-50 border-b border-border font-medium"
                          onClick={() => {
                            setSelectedCustomerId("");
                            setCustomerDropdownOpen(false);
                            setCustomerSearch("");
                          }}
                        >
                          -- Walk-in Customer (Default) --
                        </button>
                        {filteredCustomers.length > 0 ? (
                          filteredCustomers.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className="w-full text-left px-3 py-2 text-sm hover:bg-accent-light/50 border-b border-slate-50 last:border-0 flex justify-between items-center group"
                              onClick={() => {
                                setSelectedCustomerId(c.id);
                                setCustomerDropdownOpen(false);
                                setCustomerSearch("");
                              }}
                            >
                              <span className="font-medium text-slate-800 group-hover:text-accent">{c.full_name}</span>
                              <span className="text-xs text-slate-400 font-mono">{c.phone || "No phone"}</span>
                            </button>
                          ))
                        ) : (
                          <div className="px-3 py-3 text-center text-xs text-slate-400">
                            No customer found matching "{customerSearch}".{" "}
                            <span
                              className="text-accent underline cursor-pointer font-medium"
                              onClick={() => {
                                setNewCustName(customerSearch);
                                setCustomerModal(true);
                                setCustomerDropdownOpen(false);
                              }}
                            >
                              Register now?
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="label">Discount Value (Rs.)</label>
                <input
                  className="input"
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>

              <div>
                <label className="label">Payment Method</label>
                <select
                  className="input"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card / POS</option>
                  <option value="bank_transfer">Online / Fonepay / QR</option>
                </select>
              </div>

              {/* Order summary stats */}
              <div className="space-y-2 pt-2 border-t border-border text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>Rs. {subtotal.toFixed(2)}</span>
                </div>
                {discountVal > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>- Rs. {discountVal.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg text-slate-900 pt-2 border-t border-border">
                  <span>Final Total</span>
                  <span className="text-accent">Rs. {total.toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn-primary w-full py-3 text-base font-bold shadow-md hover:shadow-lg transition-all"
                disabled={cart.length === 0 || checkoutLoading}
                onClick={handleCheckout}
              >
                {checkoutLoading ? "Processing Sale..." : `Pay Rs. ${total.toFixed(2)}`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Add Customer Modal */}
      <Modal open={customerModal} onClose={() => setCustomerModal(false)} title="Quick Register Customer">
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <div>
            <label className="label font-semibold text-slate-900">Full Name *</label>
            <input className="input" type="text" value={newCustName} onChange={(e) => setNewCustName(e.target.value)} required />
          </div>
          <div>
            <label className="label font-semibold text-slate-900">Phone Number *</label>
            <input
              className="input"
              type="tel"
              value={newCustPhone}
              onChange={(e) => setNewCustPhone(e.target.value)}
              placeholder="e.g. 98XXXXXXXX"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Address (Optional)</label>
              <input className="input" type="text" value={newCustAddress} onChange={(e) => setNewCustAddress(e.target.value)} />
            </div>
            <div>
              <label className="label">PAN / VAT (Optional)</label>
              <input className="input" type="text" value={newCustPanVat} onChange={(e) => setNewCustPanVat(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <button className="btn-secondary" type="button" onClick={() => setCustomerModal(false)}>Cancel</button>
            <button className="btn-primary" type="submit">Register Customer</button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
