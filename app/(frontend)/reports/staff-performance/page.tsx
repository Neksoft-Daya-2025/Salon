"use client";

import { useEffect, useState } from "react";
import { CalendarRange, Users } from "lucide-react";
import ReportPageShell from "@/components/dashboard/ReportPageShell";
import { getMonthDateRangeInTimezone } from "@/lib/dateUtils";

type StaffPerformanceRow = {
  id: string;
  name: string;
  sales: number;
  revenue: number;
  commission: number;
  appointments: number;
  averageTicket: number;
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

export default function StaffPerformancePage() {
  const [dateRange, setDateRange] = useState("This Month");
  const [rangeDates, setRangeDates] = useState(() => getRangeDates("This Month"));
  const [staff, setStaff] = useState<StaffPerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRangeDates(getRangeDates(dateRange));
  }, [dateRange]);

  useEffect(() => {
    const fetchStaffPerformance = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          type: "staff",
          startDate: rangeDates.startDate,
          endDate: rangeDates.endDate
        });

        const response = await fetch(`/api/reports?${params.toString()}`);
        const json = await response.json();

        if (json.success) {
          const rows: StaffPerformanceRow[] = (json.data || []).map((member: any) => ({
            id: member._id || member.id,
            name: member.name || "Unnamed Staff",
            sales: Number(member.sales || 0),
            revenue: Number(member.revenue || 0),
            commission: Number(member.commission || 0),
            appointments: Number(member.appointments || 0),
            averageTicket: member.sales > 0 ? Number(member.revenue || 0) / Number(member.sales || 0) : 0
          }));

          setStaff(rows.sort((a, b) => b.revenue - a.revenue));
        } else {
          setStaff([]);
        }
      } catch (error) {
        console.error("Failed to load staff performance", error);
        setStaff([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStaffPerformance();
  }, [rangeDates.startDate, rangeDates.endDate]);

  const topPerformer = staff[0];
  const averageRevenue = staff.length > 0 ? staff.reduce((sum, member) => sum + member.revenue, 0) / staff.length : 0;
  const totalAppointments = staff.reduce((sum, member) => sum + member.appointments, 0);

  return (
    <ReportPageShell
      title="Staff Performance"
      subtitle="People"
      description="Track revenue, sales count, commission, and appointment volume across your team."
      icon={Users}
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
            <p className="text-sm font-medium text-slate-500">Top Performer</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{topPerformer ? topPerformer.name : "No data"}</p>
            <p className="mt-1 text-sm text-slate-500">{topPerformer ? `${topPerformer.sales} sales` : "No staff data yet"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Average Revenue / Staff</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(averageRevenue)}</p>
            <p className="mt-1 text-sm text-slate-500">Across the selected range</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Appointments</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{totalAppointments}</p>
            <p className="mt-1 text-sm text-slate-500">Tracked from staff activity</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Staff Performance Table</h2>
              <p className="text-sm text-slate-500">Revenue, commission, appointments, and average ticket per staff member.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{loading ? "Loading..." : `${staff.length} staff`}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Staff</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Sales</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Revenue</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Commission</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Appointments</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Avg. Ticket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading staff performance...</td>
                  </tr>
                ) : staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">No staff performance data found for this range.</td>
                  </tr>
                ) : (
                  staff.map((member) => (
                    <tr key={member.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{member.name}</td>
                      <td className="px-4 py-3 text-slate-600">{member.sales}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(member.revenue)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatCurrency(member.commission)}</td>
                      <td className="px-4 py-3 text-slate-600">{member.appointments}</td>
                      <td className="px-4 py-3 text-slate-600">{formatCurrency(member.averageTicket)}</td>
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
