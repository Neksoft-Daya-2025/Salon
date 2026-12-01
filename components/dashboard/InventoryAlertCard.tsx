"use client";

import Link from "next/link";
import { AlertTriangle, Package, ChevronRight, Plus, ShoppingCart } from "lucide-react";

export interface LowStockItem {
    id: string;
    name: string;
    sku?: string;
    category?: string;
    stock: number;
    alertQuantity: number;
    price: number;
}

interface InventoryAlertCardProps {
    items: LowStockItem[];
    totalLowStockCount: number;
}

export default function InventoryAlertCard({ items = [], totalLowStockCount = 0 }: InventoryAlertCardProps) {
    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-rose-100 text-rose-900 rounded-[4px]">
                        <AlertTriangle className="w-4 h-4" />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">Inventory & Restock Alerts</h3>
                        <p className="text-xs text-gray-500">Products near or below minimum stock threshold</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-[4px] border ${
                        totalLowStockCount > 0 ? "bg-rose-50 text-rose-800 border-rose-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"
                    }`}>
                        {totalLowStockCount} {totalLowStockCount === 1 ? "Item" : "Items"}
                    </span>
                    <Link
                        href="/products"
                        className="text-xs font-bold text-rose-900 hover:text-rose-700 flex items-center gap-0.5 ml-1"
                    >
                        Stock List <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            <div className="mt-3 divide-y divide-gray-100 overflow-y-auto max-h-[300px] pr-1">
                {items.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 text-xs">
                        <Package className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-600" />
                        <p className="font-semibold text-gray-700">Healthy Inventory Levels</p>
                        <p className="text-gray-400 text-[11px] mt-0.5">All products are currently above their safety thresholds.</p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 rounded-[4px] px-2 transition-colors">
                            <div className="flex items-start gap-2.5 min-w-0">
                                <div className="p-1.5 bg-rose-50 text-rose-700 rounded-[4px] shrink-0 mt-0.5">
                                    <Package className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-black text-gray-900 truncate">{item.name}</p>
                                    <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                        {item.sku ? `SKU: ${item.sku} · ` : ""}{item.category || "General Product"}
                                    </p>
                                </div>
                            </div>

                            <div className="text-right shrink-0 flex items-center gap-3">
                                <div>
                                    <span className="inline-block px-2 py-0.5 rounded-[4px] bg-rose-100 text-rose-900 text-xs font-black">
                                        {item.stock} left
                                    </span>
                                    <p className="text-[10px] text-gray-400 mt-0.5">Alert at ≤{item.alertQuantity}</p>
                                </div>

                                <Link
                                    href={`/purchases/create?productId=${item.id}`}
                                    className="px-2 py-1 bg-white border border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 rounded-[4px] text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors"
                                    title="Create Purchase Order"
                                >
                                    <ShoppingCart className="w-3 h-3 text-gray-600" /> Restock
                                </Link>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Total Items Alerting: <strong className="text-rose-700">{totalLowStockCount}</strong></span>
                <Link href="/reports/inventory" className="text-xs font-bold text-rose-900 hover:underline">
                    Inventory Valuation Report →
                </Link>
            </div>
        </div>
    );
}
