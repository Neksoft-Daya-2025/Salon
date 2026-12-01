"use client";

import { useEffect, useState } from "react";
import { CalendarRange, Scissors } from "lucide-react";
import ReportPageShell from "@/components/dashboard/ReportPageShell";
import { getMonthDateRangeInTimezone } from "@/lib/dateUtils";

type InvoiceRow = {
  id: string;
  customer: string;
  items: string;
  total: string;
  status: string;
  totalValue: number;
  amountPaid: number;
  rawStatus: string;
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

export default function ServiceAnalyticsPage() {
  const [dateRange, setDateRange] = useState("This Month");
  const [rangeDates, setRangeDates] = useState(() => getRangeDates("This Month"));
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRangeDates(getRangeDates(dateRange));
  }, [dateRange]);

  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          type: "services",
          startDate: rangeDates.startDate,
          endDate: rangeDates.endDate
        });

        const response = await fetch(`/api/reports?${params.toString()}`);
        const json = await response.json();

        if (json.success) {
          const rows: InvoiceRow[] = (json.data || []).map((invoice: any, index: number) => {
            const customerName = invoice.customer?.name || "Walk-in Customer";
            const serviceItems = (invoice.serviceItems || []).map((item: any) => item.name).filter(Boolean);
            const itemsText = serviceItems.length > 0 ? serviceItems.join(", ") : "No services";
            const totalValue = Number(invoice.totalAmount || 0);
            const amountPaid = Number(invoice.amountPaid || 0);
            const rawStatus = invoice.status || "paid";
            const statusLabel = rawStatus === "paid" ? "Paid" : rawStatus === "pending" ? "Pending" : rawStatus === "partially_paid" ? "Partial" : "Cancelled";
            const invoiceId = invoice.invoiceNumber || `SRV-2026-${String(400 + index).padStart(5, "0")}`;

            return {
              id: invoiceId,
              customer: customerName,
              items: itemsText,
              total: formatCurrency(totalValue),
              status: statusLabel,
              totalValue,
              amountPaid,
              rawStatus
            };
          });

          setInvoices(rows);
        } else {
          setInvoices([]);
        }
      } catch (error) {
        console.error("Failed to load service invoices", error);
        setInvoices([]);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, [rangeDates.startDate, rangeDates.endDate]);

  const activeData = {
    amount: invoices.reduce((sum, invoice) => sum + invoice.totalValue, 0),
    deposit: invoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0),
    pending: invoices.reduce((sum, invoice) => {
      const pendingAmount = invoice.rawStatus === "pending" || invoice.rawStatus === "partially_paid"
        ? Math.max(invoice.totalValue - invoice.amountPaid, 0)
        : 0;
      return sum + pendingAmount;
    }, 0)
  };

  return (
    <ReportPageShell
      title="Service Analytics"
      subtitle="Services"
      description="Review service invoices and totals for the selected period."
      icon={Scissors}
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

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Service Amount</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(activeData.amount)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Service Orders</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{invoices.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Service Deposit Amount</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(activeData.deposit)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Service Pending Amount</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(activeData.pending)}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Service Invoices</h2>
              <p className="text-sm text-slate-500">Invoices containing service items for the selected date range.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{loading ? "Loading..." : `${invoices.length} records`}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Invoice</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Customer</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Services</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Total</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading invoices...</td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No service invoices found for this range.</td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{invoice.id}</td>
                      <td className="px-4 py-3 text-slate-600">{invoice.customer}</td>
                      <td className="px-4 py-3 text-slate-600">{invoice.items}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{invoice.total}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${invoice.status === "Paid" ? "bg-green-100 text-green-700" : invoice.status === "Pending" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-700"}`}>
                          {invoice.status}
                        </span>
                      </td>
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
