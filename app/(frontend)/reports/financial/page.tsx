
"use client";

import { useState, useEffect } from "react";
import { ArrowRight, DollarSign, TrendingUp, TrendingDown, ShoppingBag, CreditCard, RefreshCcw, Package, Sparkles, Briefcase, ReceiptText } from "lucide-react";
import { FormButton } from "@/components/dashboard/FormInput";
import { useSettings } from "@/components/providers/SettingsProvider";
import { getMonthDateRangeInTimezone } from "@/lib/dateUtils";

export default function FinancialReportPage() {
    const { settings } = useSettings();
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState(() => getMonthDateRangeInTimezone(settings.timezone || "UTC"));
    const [data, setData] = useState<any>(null);

    useEffect(() => {
        setDateRange(getMonthDateRangeInTimezone(settings.timezone || "UTC"));
    }, [settings.timezone]);

    useEffect(() => {
        fetchReport();
    }, [dateRange]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            const query = new URLSearchParams(dateRange);
            const res = await fetch(`/api/reports/financial?${query.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount: number) => {
        const val = amount || 0;
        return `${settings.symbol}${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const revenueBreakdown = data?.sales?.revenueBreakdown || { productSales: 0, serviceSales: 0 };
    const expenseBreakdown = data?.expenseBreakdown || { generalExpenses: 0, payroll: 0, purchase: 0, saleReturns: 0 };

    return (
        <div className="p-6 min-h-screen bg-gray-50 text-black">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Financial Report</h1>
                        <p className="text-gray-500 text-sm">Overview of income, expenses, and profitability</p>
                        <p className="text-xs text-blue-700 mt-1">Timezone: {settings.timezone}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 bg-white p-2 rounded-xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-gray-500 uppercase px-2">From</span>
                            <input
                                type="date"
                                value={dateRange.startDate}
                                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                                className="border-none bg-gray-50 rounded-lg text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-900/20 py-1.5 px-3"
                            />
                        </div>
                        <div className="hidden sm:block w-px bg-gray-200" />
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-gray-500 uppercase px-2">To</span>
                            <input
                                type="date"
                                value={dateRange.endDate}
                                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                                className="border-none bg-gray-50 rounded-lg text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-900/20 py-1.5 px-3"
                            />
                        </div>
                        <div className="hidden sm:block w-px bg-gray-200" />
                        <FormButton
                            onClick={fetchReport}
                            loading={loading}
                            variant="ghost"
                            className="p-2"
                            title="Refresh Data"
                        >
                            <RefreshCcw className="w-4 h-4" />
                        </FormButton>
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
                        ))}
                    </div>
                ) : data ? (
                    <div className="space-y-6">
                        {/* Primary Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            {/* Net Profit */}
                            <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <TrendingUp className="w-24 h-24" />
                                </div>
                                <div className="relative z-10">
                                    <p className="text-blue-200 font-medium mb-1">Net Profit</p>
                                    <h3 className="text-3xl font-bold mb-4">{formatCurrency(data.netProfit)}</h3>
                                    <div className="flex items-center gap-2 text-sm bg-white/10 w-fit px-3 py-1 rounded-full backdrop-blur-sm">
                                        <span>Sales - (Purchases + Expenses)</span>
                                    </div>
                                </div>
                            </div>

                            {/* Sales Revenue */}
                            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-blue-900/30 transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
                                        <DollarSign className="w-6 h-6 text-emerald-600" />
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Sales</p>
                                        <p className="text-sm font-medium text-emerald-600">Collected: {formatCurrency(data.sales.totalCollected)}</p>
                                    </div>
                                </div>
                                <h3 className="text-2xl font-bold text-gray-900 mb-1">{formatCurrency(data.sales.totalSales)}</h3>
                                <p className="text-sm text-gray-500">{data.sales.count} Invoices</p>
                            </div>

                            {/* Cash Flow */}
                            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-blue-900/30 transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-indigo-50 rounded-xl group-hover:bg-indigo-100 transition-colors">
                                        <CreditCard className="w-6 h-6 text-indigo-600" />
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Cash Flow</p>
                                    </div>
                                </div>
                                <h3 className={`text-2xl font-bold mb-1 ${data.cashFlow >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                                    {formatCurrency(data.cashFlow)}
                                </h3>
                                <p className="text-sm text-gray-500">Actual Cash In - Out</p>
                            </div>

                            {/* Total Expenses */}
                            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm relative overflow-hidden group hover:border-sky-900/30 transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-sky-50 rounded-xl group-hover:bg-sky-100 transition-colors">
                                        <TrendingDown className="w-6 h-6 text-sky-600" />
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Expenses</p>
                                    </div>
                                </div>
                                <h3 className="text-2xl font-bold text-gray-900 mb-1">{formatCurrency((data.expenses.totalExpenses || 0) + (data.expenseBreakdown?.payroll || 0) + (data.expenseBreakdown?.purchase || 0) + (data.expenseBreakdown?.generalExpenses || 0) + (data.expenseBreakdown?.saleReturns || 0))}</h3>
                                <p className="text-sm text-gray-500">Includes all expense categories</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-3 bg-emerald-50 rounded-xl">
                                        <Package className="w-5 h-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">Revenue Breakdown</h3>
                                        <p className="text-sm text-gray-500">How sales were generated in this period</p>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-blue-600" />
                                            <span className="text-sm font-medium text-gray-700">Product Sales</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(revenueBreakdown.productSales)}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <ReceiptText className="w-4 h-4 text-purple-600" />
                                            <span className="text-sm font-medium text-gray-700">Service Sales</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(revenueBreakdown.serviceSales)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-3 bg-rose-50 rounded-xl">
                                        <TrendingDown className="w-5 h-5 text-rose-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">Expense Breakdown</h3>
                                        <p className="text-sm text-gray-500">Operational costs grouped by type</p>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <ReceiptText className="w-4 h-4 text-amber-600" />
                                            <span className="text-sm font-medium text-gray-700">General Expenses</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(expenseBreakdown.generalExpenses)}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <Briefcase className="w-4 h-4 text-indigo-600" />
                                            <span className="text-sm font-medium text-gray-700">Payroll</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(expenseBreakdown.payroll)}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <ShoppingBag className="w-4 h-4 text-orange-600" />
                                            <span className="text-sm font-medium text-gray-700">Purchases</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(expenseBreakdown.purchase)}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <ArrowRight className="w-4 h-4 text-red-600" />
                                            <span className="text-sm font-medium text-gray-700">Sale Return</span>
                                        </div>
                                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(expenseBreakdown.saleReturns)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                ) : (
                    <div className="text-center py-20 text-gray-500">
                        Failed to load data
                    </div>
                )}
            </div>
        </div>
    );
}
