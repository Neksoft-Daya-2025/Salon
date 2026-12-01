"use client";

import Link from "next/link";
import { Users, Award, ChevronRight, TrendingUp } from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

export interface StaffPerformanceItem {
    id: string;
    name: string;
    designation: string;
    todayClients: number;
    todaySales: number;
    monthlySales: number;
    commissionRate?: number;
}

interface StaffLeaderboardCardProps {
    staffList: StaffPerformanceItem[];
    totalTodaySales: number;
}

export default function StaffLeaderboardCard({ staffList = [], totalTodaySales = 0 }: StaffLeaderboardCardProps) {
    const { settings } = useSettings();

    // Sort by todaySales descending, then monthlySales
    const sorted = [...staffList].sort((a, b) => (b.todaySales - a.todaySales) || (b.monthlySales - a.monthlySales));

    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-purple-100 text-purple-900 rounded-[4px]">
                        <Award className="w-4 h-4" />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">Staff Performance & Leaderboard</h3>
                        <p className="text-xs text-gray-500">Sales and client attribution per expert</p>
                    </div>
                </div>

                <Link
                    href="/reports/staff-performance"
                    className="text-xs font-bold text-purple-900 hover:text-purple-700 flex items-center gap-0.5"
                >
                    Full Report <ChevronRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            <div className="mt-3 divide-y divide-gray-100 overflow-y-auto max-h-[310px] pr-1">
                {sorted.length === 0 ? (
                    <div className="py-10 text-center text-gray-400 text-xs">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="font-semibold text-gray-600">No staff members registered yet.</p>
                        <Link
                            href="/staff"
                            className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-purple-900 text-white rounded-[5px] text-xs font-bold hover:bg-purple-800 transition-colors shadow-xs"
                        >
                            Add Staff Member
                        </Link>
                    </div>
                ) : (
                    sorted.map((staff, index) => {
                        const percentOfTotal = totalTodaySales > 0 ? Math.min(100, Math.round((staff.todaySales / totalTodaySales) * 100)) : 0;
                        const rankColors = ["bg-amber-400 text-amber-950", "bg-slate-300 text-slate-800", "bg-amber-700 text-white"];
                        const rankBadge = index < 3 ? rankColors[index] : "bg-gray-100 text-gray-600";

                        return (
                            <div key={staff.id || index} className="py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 rounded-[4px] px-2 transition-colors">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${rankBadge}`}>
                                        {index + 1}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-black text-gray-900 truncate">{staff.name}</p>
                                        <p className="text-[11px] text-gray-500 truncate">{staff.designation || "Stylist / Expert"}</p>
                                        
                                        {/* Contribution mini bar */}
                                        <div className="w-32 bg-gray-100 rounded-full h-1.5 mt-1 overflow-hidden">
                                            <div
                                                className="bg-purple-900 h-1.5 rounded-full transition-all duration-500"
                                                style={{ width: `${percentOfTotal}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right shrink-0">
                                    <p className="text-xs font-black text-gray-900">
                                        {settings.symbol}{staff.todaySales.toFixed(2)}
                                    </p>
                                    <p className="text-[11px] text-gray-500 font-medium">
                                        {staff.todayClients} {staff.todayClients === 1 ? "Client" : "Clients"}
                                    </p>
                                    <p className="text-[10px] text-purple-700 font-bold">
                                        Mo: {settings.symbol}{staff.monthlySales.toFixed(0)}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Active Experts: <strong className="text-gray-900">{staffList.length}</strong></span>
                <Link href="/payroll" className="text-xs font-bold text-purple-900 hover:underline">
                    Staff Payroll & Commission →
                </Link>
            </div>
        </div>
    );
}
