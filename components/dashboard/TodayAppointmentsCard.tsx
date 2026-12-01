"use client";

import Link from "next/link";
import { Calendar, Clock, User, Scissors, ChevronRight, CheckCircle2, AlertCircle, Plus } from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

export interface AppointmentItem {
    id: string;
    customerName: string;
    customerPhone?: string;
    staffName: string;
    serviceNames: string;
    startTime: string;
    endTime: string;
    totalAmount: number;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
}

interface TodayAppointmentsCardProps {
    appointments: AppointmentItem[];
}

export default function TodayAppointmentsCard({ appointments = [] }: TodayAppointmentsCardProps) {
    const { settings } = useSettings();

    const statusStyles: Record<string, { bg: string; text: string; border: string; label: string }> = {
        completed: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", label: "Completed" },
        confirmed: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", label: "Confirmed" },
        pending: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", label: "Pending" },
        cancelled: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", label: "Cancelled" },
        "no-show": { bg: "bg-gray-100", text: "text-gray-600", border: "border-gray-200", label: "No Show" },
    };

    const completedCount = appointments.filter(a => a.status === 'completed').length;
    const upcomingCount = appointments.filter(a => a.status === 'pending' || a.status === 'confirmed').length;

    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-blue-100 text-blue-900 rounded-[4px]">
                        <Calendar className="w-4 h-4" />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">Today's Appointment Schedule</h3>
                        <p className="text-xs text-gray-500">Live booking timeline for today</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-[4px] bg-blue-50 text-blue-900 border border-blue-100">
                        {upcomingCount} Upcoming
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-[4px] bg-emerald-50 text-emerald-800 border border-emerald-100">
                        {completedCount} Done
                    </span>
                    <Link
                        href="/appointments"
                        className="text-xs font-bold text-blue-900 hover:text-blue-700 flex items-center gap-0.5 ml-1"
                    >
                        View All <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            <div className="mt-3 divide-y divide-gray-100 overflow-y-auto max-h-[310px] pr-1">
                {appointments.length === 0 ? (
                    <div className="py-10 text-center text-gray-400 text-xs">
                        <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="font-semibold text-gray-600">No appointments scheduled for today yet.</p>
                        <Link
                            href="/appointments"
                            className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-blue-900 text-white rounded-[5px] text-xs font-bold hover:bg-blue-800 transition-colors shadow-xs"
                        >
                            <Plus className="w-3.5 h-3.5" /> Book New Appointment
                        </Link>
                    </div>
                ) : (
                    appointments.map((appt) => {
                        const style = statusStyles[appt.status] || statusStyles.pending;
                        return (
                            <div key={appt.id} className="py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 rounded-[4px] px-2 transition-colors">
                                <div className="flex items-start gap-3 min-w-0">
                                    <div className="w-16 shrink-0 text-center py-1 px-1 bg-gray-50 border border-gray-200 rounded-[4px]">
                                        <span className="text-xs font-black text-gray-900 block leading-none">{appt.startTime || "--:--"}</span>
                                        <span className="text-[10px] text-gray-400 font-medium">{appt.endTime ? `to ${appt.endTime}` : "Today"}</span>
                                    </div>

                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-xs font-black text-gray-900 truncate">{appt.customerName}</p>
                                            {appt.customerPhone && (
                                                <span className="text-[11px] text-gray-400 font-mono">({appt.customerPhone})</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-600 truncate flex items-center gap-1 mt-0.5">
                                            <Scissors className="w-3 h-3 text-gray-400 shrink-0" />
                                            <span className="truncate">{appt.serviceNames || "Salon Service"}</span>
                                        </p>
                                        <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                                            <User className="w-3 h-3 text-blue-600 shrink-0" />
                                            <span>Expert: <strong className="text-gray-700 font-semibold">{appt.staffName || "Staff"}</strong></span>
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right shrink-0 flex flex-col items-end gap-1">
                                    <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold border uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}>
                                        {style.label}
                                    </span>
                                    <span className="text-xs font-black text-gray-900">
                                        {settings.symbol}{appt.totalAmount.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Total Booked Revenue Today: <strong className="text-gray-900">{settings.symbol}{appointments.reduce((s, a) => s + a.totalAmount, 0).toFixed(2)}</strong></span>
                <Link href="/pos" className="text-xs font-bold text-blue-900 hover:underline">
                    Go to POS →
                </Link>
            </div>
        </div>
    );
}
