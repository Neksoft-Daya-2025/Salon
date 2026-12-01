"use client";

import Link from "next/link";
import {
    Receipt,
    CalendarPlus,
    DollarSign,
    UserPlus,
    FileSpreadsheet,
    PackagePlus,
    Clock,
    Sparkles
} from "lucide-react";

export default function DashboardQuickActions() {
    const actions = [
        {
            label: "Open POS Register",
            description: "New walk-in sale & invoice",
            href: "/pos",
            icon: Receipt,
            primary: true,
            badge: "Fast Sale"
        },
        {
            label: "Book Appointment",
            description: "Schedule client slot",
            href: "/appointments",
            icon: CalendarPlus,
            color: "text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200"
        },
        {
            label: "Record Expense",
            description: "Log daily salon cost",
            href: "/expenses",
            icon: DollarSign,
            color: "text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200"
        },
        {
            label: "Add Customer",
            description: "Register new client profile",
            href: "/customers",
            icon: UserPlus,
            color: "text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200"
        },
        {
            label: "Daily Closing Sheet",
            description: "End of day audit & reconciliation",
            href: "/reports/daily-closing-sheet",
            icon: FileSpreadsheet,
            color: "text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
        },
        {
            label: "Add Product",
            description: "New retail or consumable item",
            href: "/products",
            icon: PackagePlus,
            color: "text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200"
        },
    ];

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {actions.map((act) => {
                const Icon = act.icon;
                if (act.primary) {
                    return (
                        <Link
                            key={act.label}
                            href={act.href}
                            className="bg-blue-900 hover:bg-blue-800 text-white rounded-[5px] p-3 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between group border border-blue-950 relative overflow-hidden"
                        >
                            <div className="flex items-center justify-between">
                                <span className="p-1.5 bg-white/15 text-white rounded-[4px]">
                                    <Icon className="w-4 h-4" />
                                </span>
                                {act.badge && (
                                    <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-400 text-emerald-950 px-1.5 py-0.2 rounded-[3px]">
                                        {act.badge}
                                    </span>
                                )}
                            </div>
                            <div className="mt-2.5">
                                <p className="text-xs font-black leading-snug">{act.label}</p>
                                <p className="text-[10px] text-blue-200 truncate mt-0.5">{act.description}</p>
                            </div>
                        </Link>
                    );
                }

                return (
                    <Link
                        key={act.label}
                        href={act.href}
                        className={`rounded-[5px] p-3 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between group border bg-white hover:bg-gray-50/90 ${act.color || "border-gray-200 text-gray-800"}`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="p-1.5 rounded-[4px] bg-gray-100/80 text-gray-800 group-hover:scale-105 transition-transform">
                                <Icon className="w-4 h-4" />
                            </span>
                        </div>
                        <div className="mt-2.5">
                            <p className="text-xs font-black text-gray-900 leading-snug">{act.label}</p>
                            <p className="text-[10px] text-gray-500 truncate mt-0.5">{act.description}</p>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
}
