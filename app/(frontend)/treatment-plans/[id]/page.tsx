"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
    ChevronLeft, 
    Calendar, 
    User, 
    FileText, 
    CheckCircle2, 
    Clock, 
    Users, 
    DollarSign,
    Printer,
    Edit,
    AlertCircle,
    ArrowRight
} from "lucide-react";
import Link from "next/link";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDate } from "@/lib/dateUtils";

interface Session {
    _id: string;
    date: string;
    price: number;
    status: 'scheduled' | 'completed' | 'cancelled';
    staff: {
        _id: string;
        name: string;
    }[];
}

interface TreatmentPlan {
    _id: string;
    name: string;
    description?: string;
    customer: {
        _id: string;
        name: string;
        phone: string;
    };
    totalPrice: number;
    status: 'active' | 'completed' | 'cancelled';
    date: string;
    sessions: Session[];
    invoice?: {
        _id: string;
        invoiceNumber: string;
        status: string;
        amountPaid: number;
    };
}

export default function TreatmentPlanDetails() {
    const params = useParams();
    const router = useRouter();
    const { settings } = useSettings();
    const [plan, setPlan] = useState<TreatmentPlan | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const fetchPlan = useCallback(async () => {
        try {
            const res = await fetch(`/api/treatment-plans/${params.id}`);
            const data = await res.json();
            if (data.success) {
                setPlan(data.data);
            } else {
                console.error("Failed to fetch treatment plan");
            }
        } catch (error) {
            console.error("Error fetching treatment plan:", error);
        } finally {
            setLoading(false);
        }
    }, [params.id]);

    useEffect(() => {
        fetchPlan();
    }, [fetchPlan]);

    const updateSessionStatus = async (sessionId: string, newStatus: string) => {
        if (!plan) return;
        setUpdating(true);
        try {
            const updatedSessions = plan.sessions.map((s: Session) => 
                s._id === sessionId ? { ...s, status: newStatus } : s
            );
            
            // Check if all sessions are completed to auto-complete the plan
            const allCompleted = updatedSessions.every(s => s.status === 'completed');
            const newPlanStatus = allCompleted ? 'completed' : 'active';

            const res = await fetch(`/api/treatment-plans/${plan._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    sessions: updatedSessions,
                    status: newPlanStatus
                }),
            });
            const data = await res.json();
            if (data.success) {
                setPlan(data.data);
            }
        } catch (error) {
            console.error("Error updating session status:", error);
        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-900"></div>
            </div>
        );
    }

    if (!plan) {
        return (
            <div className="p-8 text-center">
                <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900">Plan Not Found</h1>
                <Link href="/treatment-plans" className="mt-4 inline-block text-blue-900 hover:underline font-medium">
                    Back to Treatment Plans
                </Link>
            </div>
        );
    }

    const completedSessions = plan.sessions.filter((s: Session) => s.status === 'completed').length;
    const progress = (completedSessions / plan.sessions.length) * 100;

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => router.back()}
                        className="p-2 hover:bg-white rounded-full transition-colors shadow-sm bg-gray-100"
                    >
                        <ChevronLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">{plan.name}</h1>
                        <p className="text-gray-500 flex items-center gap-2 mt-1 font-medium">
                            <Calendar className="w-4 h-4" />
                            Created on {formatDate(plan.date, settings.timezone)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {plan.invoice && (
                        <Link
                            href={`/invoices/print/${plan.invoice._id}`}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all shadow-sm font-semibold text-sm"
                        >
                            <Printer className="w-4 h-4" />
                            Print Invoice
                        </Link>
                    )}
                    <button
                        onClick={() => {/* Edit Logic */}}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-900 text-white rounded-xl hover:bg-blue-800 transition-all shadow-md font-semibold text-sm"
                    >
                        <Edit className="w-4 h-4" />
                        Edit Plan
                    </button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-50 rounded-xl">
                        <User className="w-6 h-6 text-blue-900" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Customer</p>
                        <p className="font-extrabold text-gray-900 truncate max-w-[150px]">{plan.customer.name}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 rounded-xl">
                        <DollarSign className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Value</p>
                        <p className="font-extrabold text-gray-900">{settings.symbol}{plan.totalPrice.toFixed(2)}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-purple-50 rounded-xl">
                        <Clock className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Progress</p>
                        <p className="font-extrabold text-gray-900">{completedSessions} / {plan.sessions.length} Sessions</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-orange-50 rounded-xl">
                        <AlertCircle className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status</p>
                        <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${
                            plan.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                            plan.status === 'active' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            'bg-gray-50 text-gray-700 border-gray-200'
                        }`}>
                            {plan.status}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Session Timeline */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
                            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-blue-900" />
                                Sessions Schedule
                            </h2>
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-32 bg-gray-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-blue-900 transition-all duration-1000" 
                                        style={{ width: `${progress}%` }}
                                    ></div>
                                </div>
                                <span className="text-xs font-black text-blue-900">{Math.round(progress)}%</span>
                            </div>
                        </div>
                        <div className="divide-y divide-gray-50">
                            {plan.sessions.map((session: Session, index: number) => (
                                <div key={session._id} className="p-6 hover:bg-gray-50/50 transition-colors group">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex gap-4">
                                            <div className="flex flex-col items-center pt-1">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                                                    session.status === 'completed' 
                                                        ? 'bg-green-500 border-green-500 text-white' 
                                                        : 'border-gray-200 text-gray-400 group-hover:border-blue-900 group-hover:text-blue-900'
                                                } transition-all`}>
                                                    {session.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : <span className="text-xs font-black">{index + 1}</span>}
                                                </div>
                                                {index !== plan.sessions.length - 1 && (
                                                    <div className="w-0.5 h-full bg-gray-100 mt-2"></div>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-lg font-black text-gray-900">{formatDate(session.date, settings.timezone)}</span>
                                                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${
                                                        session.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                                        session.status === 'scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                        'bg-gray-50 text-gray-700 border-gray-200'
                                                    }`}>
                                                        {session.status}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-4">
                                                    <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                                                        <DollarSign className="w-4 h-4 text-emerald-500" />
                                                        {settings.symbol}{session.price.toFixed(2)}
                                                    </div>
                                                    {session.staff && session.staff.length > 0 && (
                                                        <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                                                            <Users className="w-4 h-4 text-purple-500" />
                                                            {session.staff.map(s => s.name).join(', ')}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {session.status !== 'completed' ? (
                                                <button
                                                    onClick={() => updateSessionStatus(session._id, 'completed')}
                                                    disabled={updating}
                                                    className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-green-500 hover:text-white hover:border-green-500 transition-all font-bold text-xs flex items-center gap-2 shadow-sm"
                                                >
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    Mark Completed
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => updateSessionStatus(session._id, 'scheduled')}
                                                    disabled={updating}
                                                    className="px-4 py-2 bg-gray-50 text-gray-400 rounded-xl transition-all font-bold text-xs opacity-0 group-hover:opacity-100"
                                                >
                                                    Revert to Scheduled
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sidebar Details */}
                <div className="space-y-6">
                    {/* Description Card */}
                    {plan.description && (
                        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                                <FileText className="w-4 h-4 text-blue-900" />
                                Description
                            </h3>
                            <p className="text-gray-600 text-sm leading-relaxed font-medium">
                                {plan.description}
                            </p>
                        </div>
                    )}

                    {/* Invoice Status Card */}
                    {plan.invoice && (
                        <div className="bg-gradient-to-br from-gray-900 to-blue-950 p-6 rounded-3xl shadow-xl text-white space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-black uppercase tracking-widest text-blue-200">Payment Status</h3>
                                <div className="p-2 bg-white/10 rounded-lg">
                                    <DollarSign className="w-5 h-5 text-blue-300" />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <p className="text-3xl font-black">{plan.invoice.invoiceNumber}</p>
                                <div className="flex items-center gap-2">
                                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border border-white/20 ${
                                        plan.invoice.status === 'paid' ? 'bg-green-500/20 text-green-300' : 'bg-orange-500/20 text-orange-300'
                                    }`}>
                                        {plan.invoice.status}
                                    </span>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <p className="text-[10px] font-black text-blue-200/60 uppercase">Amount Paid</p>
                                    <p className="text-xl font-black">{settings.symbol}{(plan.invoice.amountPaid || 0).toFixed(2)}</p>
                                </div>
                                <Link 
                                    href={`/invoices/print/${plan.invoice._id}`}
                                    className="p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all group"
                                >
                                    <ArrowRight className="w-5 h-5 text-white group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
