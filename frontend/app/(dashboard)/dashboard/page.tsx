"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Product } from "@/lib/types";

interface DashboardSummary {
  today_revenue: number;
  today_profit: number;
  today_expenses: number;
  today_sales_count: number;
  month_revenue: number;
  month_profit: number;
  month_expenses: number;
  year_revenue: number;
  year_profit: number;
  year_expenses: number;
  total_stock_value_cost: number;
  total_stock_value_selling: number;
  total_products: number;
  low_stock_products_count: number;
  out_of_stock_products_count: number;
  total_customers: number;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<DashboardSummary>("/dashboard/summary"),
      api.get<Product[]>("/products?low_stock_only=true&limit=10")
    ])
      .then(([s, ls]) => {
        setSummary(s);
        setLowStock(ls);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size={8} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1>Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Real-time statistics for R.B Adhikari Stores</p>
      </div>

      {/* Financial Summary section */}
      <h3 className="text-slate-700 font-semibold mb-[-1rem]">Financial Summary</h3>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Today Card */}
        <div className="card shadow-sm border-l-4 border-emerald-500 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Summary</p>
            <p className={`text-2xl font-bold mt-2 ${Number(summary?.today_profit) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              Net Profit: Rs. {summary?.today_profit.toLocaleString()}
            </p>
            <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
              <p>Revenue: Rs. {summary?.today_revenue.toLocaleString()}</p>
              <p className="text-red-500">Expenses: Rs. {summary?.today_expenses.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Month Card */}
        <div className="card shadow-sm border-l-4 border-blue-500 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">This Month's Summary</p>
            <p className={`text-2xl font-bold mt-2 ${Number(summary?.month_profit) >= 0 ? "text-blue-600" : "text-red-600"}`}>
              Net Profit: Rs. {summary?.month_profit.toLocaleString()}
            </p>
            <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
              <p>Revenue: Rs. {summary?.month_revenue.toLocaleString()}</p>
              <p className="text-red-500">Expenses: Rs. {summary?.month_expenses.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Year Card */}
        <div className="card shadow-sm border-l-4 border-violet-500 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">This Year's Summary</p>
            <p className={`text-2xl font-bold mt-2 ${Number(summary?.year_profit) >= 0 ? "text-violet-600" : "text-red-600"}`}>
              Net Profit: Rs. {summary?.year_profit.toLocaleString()}
            </p>
            <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
              <p>Revenue: Rs. {summary?.year_revenue.toLocaleString()}</p>
              <p className="text-red-500">Expenses: Rs. {summary?.year_expenses.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Whole Stock Price Card */}
        <div className="card shadow-sm border-l-4 border-amber-500 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Whole Stock Valuation</p>
            <p className="text-2xl font-bold text-amber-600 mt-2">At Cost: Rs. {Number(summary?.total_stock_value_cost).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <p className="text-sm font-semibold text-slate-600 mt-1">At Retail: Rs. {Number(summary?.total_stock_value_selling).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Operational Stats Grid */}
      <h3 className="text-slate-700 font-semibold mb-[-1rem]">Store Operations</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Transactions</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary?.today_sales_count}</p>
        </div>
        <div className="card shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Customers</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary?.total_customers}</p>
        </div>
        <div className="card shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Products</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary?.total_products}</p>
        </div>
        <div className="card shadow-sm">
          <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Low Stock Products</p>
          <p className="text-3xl font-bold text-amber-600 mt-2">{summary?.low_stock_products_count}</p>
        </div>
        <div className="card shadow-sm">
          <p className="text-xs font-semibold text-red-500 uppercase tracking-wider">Out of Stock Products</p>
          <p className="text-3xl font-bold text-red-600 mt-2">{summary?.out_of_stock_products_count}</p>
        </div>
      </div>

      {/* Low Stock alerts */}
      <div className="card shadow-sm">
        <h3 className="mb-4 font-semibold text-slate-700">Low Stock / Reorder Alerts</h3>
        <Table<Product & Record<string, unknown>>
          columns={[
            { key: "name", header: "Product Name" },
            { key: "product_code", header: "Product Code" },
            { 
              key: "quantity", 
              header: "Current Stock",
              render: (row) => {
                const unitStr = row.unit || "pcs";
                return (
                  <span className={row.quantity === 0 ? "text-red-600 font-bold" : "text-amber-600 font-medium"}>
                    {row.quantity} {unitStr}
                  </span>
                );
              }
            },
            { key: "reorder_threshold", header: "Threshold" }
          ]}
          rows={lowStock as unknown as (Product & Record<string, unknown>)[]}
          keyField="id"
          emptyMessage="All products have sufficient stock levels!"
        />
      </div>
    </div>
  );
}
