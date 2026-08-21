"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Toast, useToast } from "@/components/ui/Toast";
import { Product, Customer } from "@/lib/types";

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

  useEffect(() => {
    Promise.all([
      api.get<Product[]>("/products?limit=1000"),
      api.get<Customer[]>("/customers")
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
                      <p className="text-xs text-slate-400">Code: {p.product_code} | Stock: {p.quantity} {p.unit || "pcs"}</p>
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
                <label className="label">Link Customer</label>
                <select
                  className="input"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                >
                  <option value="">-- Walk-in Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} {c.phone ? `(${c.phone})` : ""}
                    </option>
                  ))}
                </select>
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
                  <option value="qr">QR Code / Online</option>
                  <option value="card">Card</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              {/* Final numbers */}
              <div className="space-y-1 pt-2 border-t border-border">
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Subtotal:</span>
                  <span>Rs. {subtotal.toFixed(2)}</span>
                </div>
                {discountVal > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600">
                    <span>Discount:</span>
                    <span>-Rs. {discountVal.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-slate-900 pt-1">
                  <span>Total:</span>
                  <span>Rs. {total.toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn-primary w-full"
                onClick={handleCheckout}
                disabled={cart.length === 0 || checkoutLoading}
              >
                {checkoutLoading ? <div className="flex justify-center"><Spinner size={4} /></div> : "Complete checkout"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
