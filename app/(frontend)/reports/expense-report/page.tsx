"use client";

import { useEffect, useState } from "react";
import { CalendarRange, ShoppingBag } from "lucide-react";
import ReportPageShell from "@/components/dashboard/ReportPageShell";
import { getMonthDateRangeInTimezone } from "@/lib/dateUtils";

type ExpenseRow = {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  vendor: string;
};

type ExpenseCategorySummary = {
  name: string;
  total: number;
  count: number;
};

const formatCurrency = (value: number) => `$${value.toLocaleString()}`;

const getRangeDates = (selectedRange: string) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  switch (selectedRange) {
    case "Last Month": {
      const start = new Date(currentYear, currentMonth - 1, 1);
      const end = new Date(currentYear, currentMonth, 0);
      return {
        startDate: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`,
        endDate: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`
      };
    }
    case "Last 3 Months": {
      const start = new Date(currentYear, currentMonth - 2, 1);
      const end = new Date(currentYear, currentMonth + 1, 0);
      return {
        startDate: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`,
        endDate: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`
      };
    }
    case "Custom":
      return getMonthDateRangeInTimezone("UTC", now);
    default:
      return getMonthDateRangeInTimezone("UTC", now);
  }
};

export default function ExpenseReportPage() {
  const [dateRange, setDateRange] = useState("This Month");
  const [rangeDates, setRangeDates] = useState(() => getRangeDates("This Month"));
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRangeDates(getRangeDates(dateRange));
  }, [dateRange]);

  useEffect(() => {
    const fetchExpenses = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          type: "expenses",
          startDate: rangeDates.startDate,
          endDate: rangeDates.endDate
        });

        const response = await fetch(`/api/reports?${params.toString()}`);
        const json = await response.json();

        if (json.success) {
          const rows: ExpenseRow[] = (json.data || []).map((expense: any) => ({
            id: expense._id || expense.id,
            title: expense.title || expense.description || "Expense",
            category: expense.category || "General",
            amount: Number(expense.amount || 0),
            date: expense.date ? new Date(expense.date).toLocaleDateString() : "N/A",
            vendor: expense.vendor || expense.supplier || "—"
          }));

          setExpenses(rows);
        } else {
          setExpenses([]);
        }
      } catch (error) {
        console.error("Failed to load expenses", error);
        setExpenses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, [rangeDates.startDate, rangeDates.endDate]);

  const totalSpend = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const categorySummary = expenses.reduce<Record<string, ExpenseCategorySummary>>((acc, expense) => {
    if (!acc[expense.category]) {
      acc[expense.category] = { name: expense.category, total: 0, count: 0 };
    }

    acc[expense.category].total += expense.amount;
    acc[expense.category].count += 1;
    return acc;
  }, {});

  const topCategory = Object.values(categorySummary).sort((a, b) => b.total - a.total)[0];

  return (
    <ReportPageShell
      title="Expense Report"
      subtitle="Finance"
      description="Track vendor spend, operational costs, and expense categories at a glance."
      icon={ShoppingBag}
      actionHref="/reports"
      actionLabel="Back to reports"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <CalendarRange className="h-4 w-4 text-blue-600" />
            <span>Date range</span>
          </div>
          <select
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option>This Month</option>
            <option>Last Month</option>
            <option>Last 3 Months</option>
            <option>Custom</option>
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Spend</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(totalSpend)}</p>
            <p className="mt-1 text-sm text-slate-500">Current selected period</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Top Category</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{topCategory ? topCategory.name : "No data"}</p>
            <p className="mt-1 text-sm text-slate-500">{topCategory ? `${formatCurrency(topCategory.total)} across ${topCategory.count} entries` : "No expenses yet"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Expense Count</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{expenses.length}</p>
            <p className="mt-1 text-sm text-slate-500">Tracked transactions</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Expense Transactions</h2>
              <p className="text-sm text-slate-500">Detailed list of expenses and their categories.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{loading ? "Loading..." : `${expenses.length} records`}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Title</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Vendor</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Amount</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading expenses...</td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No expenses found for this range.</td>
                  </tr>
                ) : (
                  expenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{expense.title}</td>
                      <td className="px-4 py-3 text-slate-600">{expense.category}</td>
                      <td className="px-4 py-3 text-slate-600">{expense.vendor}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(expense.amount)}</td>
                      <td className="px-4 py-3 text-slate-600">{expense.date}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ReportPageShell>
  );
}
