"use client";

import Link from "next/link";
import {
    BarChart3,
    Package,
    ReceiptText,
    TrendingUp,
    ShoppingBag,
    Users,
    FileSpreadsheet,
    Receipt,
    Layers,
} from "lucide-react";

const reportCards = [
    {
        title: "Daily Work Sheet",
        description: "Official daily work time, expert assignments, service details, and revenue timesheet.",
        href: "/reports/daily-work-sheet",
        icon: FileSpreadsheet,
    },
    {
        title: "Daily Closing Sheet",
        description: "Full daily ledger with Work Sheet, Expenses, Expert Sales, Financial Summaries & Cash Drawer.",
        href: "/reports/daily-closing-sheet",
        icon: FileSpreadsheet,
    },
    {
        title: "Daily Expense Sheet",
        description: "Dedicated daily expenses details, authorized signatures, and expense category ledger.",
        href: "/reports/daily-expense-sheet",
        icon: Receipt,
    },
    {
        title: "Financial Report",
        description: "Income, expenses, and profitability across the selected date range.",
        href: "/reports/financial",
        icon: TrendingUp,
    },
    {
        title: "Sales Report",
        description: "Invoice performance, order counts, and sales summaries.",
        href: "/reports/sales",
        icon: ReceiptText,
    },
    {
        title: "Expense Report",
        description: "Operational expenses and cost tracking by period.",
        href: "/reports/expense-report",
        icon: ShoppingBag,
    },
    {
        title: "Inventory Report",
        description: "Current stock, purchases, usage, and low-stock insights.",
        href: "/reports/inventory",
        icon: Package,
    },
    {
        title: "Service Analytics",
        description: "Popular services, sales mix, and client demand trends.",
        href: "/reports/service-analytics",
        icon: BarChart3,
    },
    {
        title: "Staff Performance",
        description: "Staff productivity and appointment-driven revenue stats.",
        href: "/reports/staff-performance",
        icon: Users,
    },
];

export default function ReportsPage() {
    return (
        <div className="min-h-screen bg-gray-50 p-6 text-black">
            <div className="mx-auto max-w-7xl space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
                    <p className="mt-1 text-sm text-gray-500">Choose a report to review operational performance and inventory movement.</p>
                </div>

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {reportCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <Link
                                key={card.href}
                                href={card.href}
                                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-900 hover:shadow-md"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                    <Icon className="h-6 w-6" />
                                </div>
                                <h2 className="mt-4 text-lg font-semibold text-gray-900">{card.title}</h2>
                                <p className="mt-2 text-sm leading-6 text-gray-500">{card.description}</p>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

