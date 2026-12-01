"use client";

import {
    AreaChart,
    Area,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
    ComposedChart
} from "recharts";
import { useSettings } from "@/components/providers/SettingsProvider";
import { TrendingUp, ArrowUpRight, DollarSign } from "lucide-react";

interface SalesExpenseChartProps {
    data: {
        name: string;
        date: string;
        sales: number;
        expenses: number;
        netProfit: number;
    }[];
    totalSalesWeek: number;
    totalExpensesWeek: number;
}

export default function SalesExpenseChart({
    data,
    totalSalesWeek,
    totalExpensesWeek,
}: SalesExpenseChartProps) {
    const { settings } = useSettings();
    const netProfitWeek = totalSalesWeek - totalExpensesWeek;

    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="p-1 bg-blue-100 text-blue-900 rounded-[4px]">
                            <TrendingUp className="w-4 h-4" />
                        </span>
                        <h3 className="text-base font-bold text-gray-900">Revenue & Expense Trend</h3>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">Last 7 days comparative financial trajectory</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-[4px]">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-900"></span>
                        <span className="text-gray-600 font-medium">Sales:</span>
                        <span className="font-black text-blue-950">{settings.symbol}{totalSalesWeek.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-[4px]">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                        <span className="text-gray-600 font-medium">Expenses:</span>
                        <span className="font-black text-rose-800">{settings.symbol}{totalExpensesWeek.toLocaleString()}</span>
                    </div>
                </div>
            </div>

            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        data={data}
                        margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#1e3a8a" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#1e3a8a" stopOpacity={0.0} />
                            </linearGradient>
                            <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#e11d48" stopOpacity={0.2} />
                                <stop offset="95%" stopColor="#e11d48" stopOpacity={0.0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="name"
                            axisLine={{ stroke: '#e2e8f0' }}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                            dy={8}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 11 }}
                            tickFormatter={(value) => `${settings.symbol}${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#ffffff',
                                borderRadius: '5px',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
                                fontSize: '12px',
                                padding: '8px 12px',
                            }}
                            formatter={(value: any, name: any) => [
                                `${settings.symbol}${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                                name === 'sales' ? 'Revenue' : name === 'expenses' ? 'Expense' : 'Net Margin'
                            ]}
                        />
                        <Area
                            type="monotone"
                            dataKey="sales"
                            name="sales"
                            stroke="#1e3a8a"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#colorSales)"
                        />
                        <Bar
                            dataKey="expenses"
                            name="expenses"
                            barSize={14}
                            fill="#f43f5e"
                            radius={[3, 3, 0, 0]}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1">
                    7-Day Net Profit: <strong className={`font-black ${netProfitWeek >= 0 ? "text-emerald-700" : "text-rose-600"}`}>{settings.symbol}{netProfitWeek.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                </span>
                <span className="text-[11px] text-gray-400">Aggregated live from paid invoices and expense vouchers</span>
            </div>
        </div>
    );
}
