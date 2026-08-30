"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Product } from "@/lib/types";

interface DashboardSummary {
  is_filtered?: boolean;
  filtered_revenue?: number;
  filtered_profit?: number;
  filtered_expenses?: number;
  filtered_sales_count?: number;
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

  // Date Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadDashboardData = () => {
    setLoading(true);
    let summaryUrl = "/dashboard/summary";
    if (startDate && endDate) {
      summaryUrl += `?start_date=${startDate}&end_date=${endDate}`;
    }

    Promise.all([
      api.get<DashboardSummary>(summaryUrl),
      api.get<Product[]>("/products?low_stock_only=true&limit=10")
    ])
      .then(([s, ls]) => {
        setSummary(s);
        setLowStock(ls);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboardData();
  }, [startDate, endDate]); // eslint-disable-line

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size={8} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1>Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Real-time statistics for R.B Adhikari Stores</p>
        </div>

        {/* Calendar / Date Filter Controls */}
        <div className="flex items-center gap-2 bg-white border border-border rounded-lg px-3 py-1.5 shadow-sm text-xs">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Start Date</span>
            <input
              type="date"
              className="border-0 p-0 text-slate-700 bg-transparent focus:ring-0 text-xs w-28 cursor-pointer"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="h-6 w-px bg-border mx-1"></div>
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">End Date</span>
            <input
              type="date"
              className="border-0 p-0 text-slate-700 bg-transparent focus:ring-0 text-xs w-28 cursor-pointer"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={handleClearFilter}
              className="btn-secondary btn-sm px-2 py-0.5 ml-2 text-[10px] font-semibold text-slate-500 hover:text-slate-800"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Financial Summary section */}
      <h3 className="text-slate-700 font-semibold mb-[-1rem]">
        {summary?.is_filtered ? "Filtered Financial Summary" : "Financial Summary"}
      </h3>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {summary?.is_filtered ? (
          <>
            {/* Filtered Range Card */}
            <div className="card shadow-sm border-l-4 border-sky-500 lg:col-span-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Summary for Selected Period: {startDate} to {endDate}
                </p>
                <p className={`text-3xl font-bold mt-2 ${Number(summary?.filtered_profit) >= 0 ? "text-sky-600" : "text-red-600"}`}>
                  Net Profit: Rs. {Number(summary?.filtered_profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="text-sm font-semibold text-slate-600 mt-4 space-y-1">
                  <p>Total Revenue: Rs. {Number(summary?.filtered_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-red-500">Total Expenses: Rs. {Number(summary?.filtered_expenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-slate-500">Transactions: {summary?.filtered_sales_count} sales logged</p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Today Card */}
            <div className="card shadow-sm border-l-4 border-emerald-500 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Summary</p>
                <p className={`text-2xl font-bold mt-2 ${Number(summary?.today_profit) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  Net Profit: Rs. {Number(summary?.today_profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
                  <p>Revenue: Rs. {Number(summary?.today_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-red-500">Expenses: Rs. {Number(summary?.today_expenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>

            {/* Month Card */}
            <div className="card shadow-sm border-l-4 border-blue-500 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">This Month's Summary</p>
                <p className={`text-2xl font-bold mt-2 ${Number(summary?.month_profit) >= 0 ? "text-blue-600" : "text-red-600"}`}>
                  Net Profit: Rs. {Number(summary?.month_profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
                  <p>Revenue: Rs. {Number(summary?.month_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-red-500">Expenses: Rs. {Number(summary?.month_expenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>

            {/* Year Card */}
            <div className="card shadow-sm border-l-4 border-violet-500 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">This Year's Summary</p>
                <p className={`text-2xl font-bold mt-2 ${Number(summary?.year_profit) >= 0 ? "text-violet-600" : "text-red-600"}`}>
                  Net Profit: Rs. {Number(summary?.year_profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="text-xs font-semibold text-slate-600 mt-2 space-y-0.5">
                  <p>Revenue: Rs. {Number(summary?.year_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-red-500">Expenses: Rs. {Number(summary?.year_expenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>
          </>
        )}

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
