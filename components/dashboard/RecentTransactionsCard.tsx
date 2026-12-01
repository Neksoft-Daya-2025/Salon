"use client";

import Link from "next/link";
import { Receipt, ChevronRight, ExternalLink, CreditCard, Banknote } from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

export interface TransactionItem {
    id: string;
    invoiceNumber: string;
    customerName: string;
    itemsSummary: string;
    totalAmount: number;
    paymentMethod: string;
    status: string;
    time: string;
}

interface RecentTransactionsCardProps {
    transactions: TransactionItem[];
}

export default function RecentTransactionsCard({ transactions = [] }: RecentTransactionsCardProps) {
    const { settings } = useSettings();

    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-emerald-100 text-emerald-900 rounded-[4px]">
                        <Receipt className="w-4 h-4" />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">Recent Sales & Invoices</h3>
                        <p className="text-xs text-gray-500">Live feed of completed store transactions</p>
                    </div>
                </div>

                <Link
                    href="/invoices"
                    className="text-xs font-bold text-emerald-900 hover:text-emerald-700 flex items-center gap-0.5"
                >
                    View Invoices <ChevronRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            <div className="mt-3 divide-y divide-gray-100 overflow-y-auto max-h-[300px] pr-1">
                {transactions.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 text-xs">
                        <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="font-semibold text-gray-600">No invoices created yet today.</p>
                        <Link
                            href="/pos"
                            className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 bg-emerald-900 text-white rounded-[5px] text-xs font-bold hover:bg-emerald-800 transition-colors shadow-xs"
                        >
                            Open POS Register
                        </Link>
                    </div>
                ) : (
                    transactions.map((t) => (
                        <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 rounded-[4px] px-2 transition-colors">
                            <div className="flex items-start gap-3 min-w-0">
                                <div className="p-2 bg-emerald-50 text-emerald-800 rounded-[4px] shrink-0 mt-0.5">
                                    {/card|visa|pos/i.test(t.paymentMethod) ? (
                                        <CreditCard className="w-4 h-4" />
                                    ) : (
                                        <Banknote className="w-4 h-4" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={`/invoices/print/${t.id}`}
                                            className="text-xs font-black text-blue-900 hover:underline flex items-center gap-1"
                                        >
                                            #{t.invoiceNumber}
                                            <ExternalLink className="w-3 h-3 opacity-60" />
                                        </Link>
                                        <span className="text-xs font-bold text-gray-800 truncate">
                                            · {t.customerName}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-500 truncate mt-0.5">{t.itemsSummary}</p>
                                </div>
                            </div>

                            <div className="text-right shrink-0">
                                <p className="text-xs font-black text-gray-900">
                                    {settings.symbol}{t.totalAmount.toFixed(2)}
                                </p>
                                <div className="flex items-center justify-end gap-1.5 mt-0.5">
                                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-[3px] bg-gray-100 text-gray-700 border border-gray-200">
                                        {t.paymentMethod || "Cash"}
                                    </span>
                                    <span className="text-[10px] text-gray-400 font-medium">{t.time}</span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Total Invoices Logged: <strong className="text-gray-900">{transactions.length}</strong></span>
                <Link href="/reports/sales" className="text-xs font-bold text-emerald-900 hover:underline">
                    Full Sales Analytics →
                </Link>
            </div>
        </div>
    );
}
