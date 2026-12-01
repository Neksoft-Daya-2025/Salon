"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Boxes, CalendarRange, Package, RefreshCcw, ShoppingCart, TrendingDown, TrendingUp, Warehouse } from "lucide-react";
import { FormButton } from "@/components/dashboard/FormInput";
import { useSettings } from "@/components/providers/SettingsProvider";
import { getMonthDateRangeInTimezone } from "@/lib/dateUtils";

interface InventoryProduct {
    _id: string;
    name: string;
    sku: string;
    category: string;
    brand: string;
    currentStock: number;
    alertQuantity: number;
    costPrice: number;
    retailPrice: number;
    stockValueCost: number;
    stockValueRetail: number;
    purchasedQuantity: number;
    purchasedCost: number;
    purchaseCount: number;
    usedQuantity: number;
    usageCount: number;
    usageReasons: Record<string, number>;
    netMovement: number;
    lastPurchaseDate: string | null;
    lastUsageDate: string | null;
    status: string;
}

export default function InventoryReportPage() {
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
            const query = new URLSearchParams({ type: "inventory", ...dateRange });
            const res = await fetch(`/api/reports?${query.toString()}`);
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
        const value = amount || 0;
        return `${settings.symbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const lowStockProducts = useMemo(() => {
        return (data?.products || []).filter((item: InventoryProduct) => item.status === "Low Stock" || item.status === "Out of Stock");
    }, [data]);

    return (
        <div className="min-h-screen bg-gray-50 p-6 text-black">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Inventory Report</h1>
                        <p className="mt-1 text-sm text-gray-500">Monitor current stock, purchasing activity, and product usage across the selected range.</p>
                        <p className="mt-1 text-xs text-blue-700">Timezone: {settings.timezone}</p>
                    </div>

                    <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:flex-row">
                        <div className="flex items-center gap-2">
                            <span className="px-2 text-xs font-semibold uppercase tracking-wide text-gray-500">From</span>
                            <input
                                type="date"
                                value={dateRange.startDate}
                                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                                className="rounded-lg border-none bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-900/20"
                            />
                        </div>
                        <div className="hidden w-px bg-gray-200 sm:block" />
                        <div className="flex items-center gap-2">
                            <span className="px-2 text-xs font-semibold uppercase tracking-wide text-gray-500">To</span>
                            <input
                                type="date"
                                value={dateRange.endDate}
                                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                                className="rounded-lg border-none bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-900/20"
                            />
                        </div>
                        <FormButton
                            onClick={fetchReport}
                            loading={loading}
                            variant="ghost"
                            className="p-2"
                            title="Refresh Data"
                        >
                            <RefreshCcw className="h-4 w-4" />
                        </FormButton>
                    </div>
                </div>

                {loading ? (
                    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />
                        ))}
                    </div>
                ) : data ? (
                    <div className="space-y-6">
                        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Total Products</p>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{data.summary.totalProducts}</p>
                                    </div>
                                    <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                                        <Boxes className="h-5 w-5" />
                                    </div>
                                </div>
                            </div>
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Active Stock Items</p>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{data.summary.activeProducts}</p>
                                    </div>
                                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                                        <Warehouse className="h-5 w-5" />
                                    </div>
                                </div>
                            </div>
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Low / Out of Stock</p>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{data.summary.lowStockCount + data.summary.outOfStockCount}</p>
                                    </div>
                                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                                        <AlertTriangle className="h-5 w-5" />
                                    </div>
                                </div>
                            </div>
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Stock Value (Cost)</p>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{formatCurrency(data.summary.totalStockValueCost)}</p>
                                    </div>
                                    <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                                        <Package className="h-5 w-5" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                                        <TrendingUp className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">Purchases & Usage Summary</h2>
                                        <p className="text-sm text-gray-500">Inventory movement and consumption over the selected range.</p>
                                    </div>
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="rounded-xl bg-gray-50 p-4">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                            <ShoppingCart className="h-4 w-4 text-blue-700" /> Purchased Quantity
                                        </div>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{data.summary.totalPurchasedQuantity}</p>
                                        <p className="mt-1 text-sm text-gray-500">{formatCurrency(data.summary.totalPurchasedCost)} total purchase value</p>
                                    </div>
                                    <div className="rounded-xl bg-gray-50 p-4">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                            <TrendingDown className="h-4 w-4 text-amber-700" /> Used Quantity
                                        </div>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">{data.summary.totalUsedQuantity}</p>
                                        <p className="mt-1 text-sm text-gray-500">{data.summary.usageLogCount} usage logs recorded</p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Top Usage Reasons</h3>
                                    <div className="mt-3 space-y-2">
                                        {(data.usageReasons || []).map(([reason, quantity]: [string, number]) => (
                                            <div key={reason} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                                                <span className="font-medium text-gray-700">{reason}</span>
                                                <span className="font-semibold text-gray-900">{quantity} units</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                                        <AlertTriangle className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">Attention Required</h2>
                                        <p className="text-sm text-gray-500">Products that are below their reorder threshold.</p>
                                    </div>
                                </div>

                                {lowStockProducts.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                                        No low stock or out of stock items in the current selection.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {lowStockProducts.slice(0, 8).map((product: InventoryProduct) => (
                                            <div key={product._id} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div>
                                                        <p className="font-semibold text-gray-900">{product.name}</p>
                                                        <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                                                    </div>
                                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.status === "Out of Stock" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>
                                                        {product.status}
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-sm text-gray-600">Stock: {product.currentStock} | Alert: {product.alertQuantity}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                                    <CalendarRange className="h-5 w-5" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900">Inventory Detail</h2>
                                    <p className="text-sm text-gray-500">A complete product-level view of stock, purchases, usage, and movement.</p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Product</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">SKU</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Category</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Stock</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Purchased</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Used</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Net</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Value</th>
                                            <th className="px-3 py-3 text-left font-semibold text-gray-700">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 bg-white">
                                        {(data.products || []).map((product: InventoryProduct) => (
                                            <tr key={product._id} className="hover:bg-gray-50">
                                                <td className="px-3 py-3">
                                                    <div className="font-semibold text-gray-900">{product.name}</div>
                                                    <div className="text-xs text-gray-500">{product.brand}</div>
                                                </td>
                                                <td className="px-3 py-3 text-gray-600">{product.sku}</td>
                                                <td className="px-3 py-3 text-gray-600">{product.category}</td>
                                                <td className="px-3 py-3 text-gray-600">{product.currentStock}</td>
                                                <td className="px-3 py-3 text-gray-600">{product.purchasedQuantity} / {formatCurrency(product.purchasedCost)}</td>
                                                <td className="px-3 py-3 text-gray-600">{product.usedQuantity}</td>
                                                <td className={`px-3 py-3 font-semibold ${product.netMovement >= 0 ? "text-emerald-700" : "text-amber-700"}`}>{product.netMovement}</td>
                                                <td className="px-3 py-3 text-gray-600">{formatCurrency(product.stockValueCost)}</td>
                                                <td className="px-3 py-3">
                                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.status === "Out of Stock" ? "bg-rose-100 text-rose-700" : product.status === "Low Stock" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                                                        {product.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
                        Failed to load inventory data.
                    </div>
                )}
            </div>
        </div>
    );
}
