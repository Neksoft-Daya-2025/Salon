
"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Calendar, User, MoreVertical, ChevronLeft, ChevronRight, FileText, CheckCircle, Clock } from "lucide-react";
import Modal from "@/components/dashboard/Modal";
import TreatmentPlanForm from "@/components/dashboard/TreatmentPlanForm";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";
import Link from "next/link";

interface TreatmentPlan {
    _id: string;
    name: string;
    customer: {
        _id: string;
        name: string;
        phone: string;
    };
    sessions: {
        date: string;
        price: number;
        status: string;
        staff?: { _id: string; name: string }[];
    }[];
    totalPrice: number;
    status: string;
    invoice?: {
        _id: string;
        invoiceNumber: string;
    };
    createdAt: string;
}

export default function TreatmentPlansPage() {
    const { settings } = useSettings();
    const [plans, setPlans] = useState<TreatmentPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<TreatmentPlan | null>(null);
    const [search, setSearch] = useState("");
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    useEffect(() => {
        fetchPlans();
    }, []);

    const fetchPlans = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/treatment-plans");
            const data = await res.json();
            if (data.success) {
                setPlans(data.data);
            }
        } catch (error) {
            console.error("Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingPlan(null);
    };

    const openModal = (plan?: TreatmentPlan) => {
        if (plan) {
            setEditingPlan(plan);
        } else {
            setEditingPlan(null);
        }
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this treatment plan?")) return;
        const res = await fetch(`/api/treatment-plans/${id}`, { method: "DELETE" });
        if ((await res.json()).success) fetchPlans();
    };

    const filteredPlans = plans.filter(plan => 
        plan.name.toLowerCase().includes(search.toLowerCase()) ||
        plan.customer.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Treatment Plans</h1>
                        <p className="text-sm text-gray-500">Manage multi-session treatments and billing</p>
                    </div>
                    <PermissionGate resource="treatmentPlans" action="create">
                        <button
                            onClick={() => openModal()}
                            className="px-4 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-800 transition-all flex items-center gap-2 shadow-sm font-semibold text-sm"
                        >
                            <Plus className="w-4 h-4" />
                            Create Plan
                        </button>
                    </PermissionGate>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-gray-200 flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-50/50">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search by plan or customer name..."
                                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all text-sm text-black"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Plan Details</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Sessions</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {loading ? (
                                    Array.from({ length: 3 }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td colSpan={6} className="px-6 py-4"><div className="h-4 bg-gray-100 rounded"></div></td>
                                        </tr>
                                    ))
                                ) : filteredPlans.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                            <p>No treatment plans found</p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPlans.map((plan: TreatmentPlan) => (
                                        <tr key={plan._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <Link href={`/treatment-plans/${plan._id}`} className="group block">
                                                    <div className="text-sm font-bold text-gray-900 group-hover:text-blue-900 transition-colors">{plan.name}</div>
                                                    <div className="text-[10px] text-gray-400 font-medium">Created {new Date(plan.createdAt).toLocaleDateString()}</div>
                                                </Link>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 bg-blue-50 rounded-full flex items-center justify-center">
                                                        <User className="w-3.5 h-3.5 text-blue-600" />
                                                    </div>
                                                    <div className="text-sm text-gray-700 font-medium">{plan.customer?.name}</div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="text-sm font-semibold text-gray-900">{plan.sessions.length} Sessions</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-1 max-w-[200px]">
                                                    {Array.from(new Set(plan.sessions.flatMap((s: any) => s.staff?.map((st: any) => st.name) || []))).map((staffName: any, i: number) => (
                                                        <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-medium border border-gray-200">
                                                            {staffName}
                                                        </span>
                                                    ))}
                                                    {plan.sessions.every(s => !s.staff || s.staff.length === 0) && (
                                                        <span className="text-xs text-gray-400 italic">Unassigned</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-bold text-blue-900">{settings.symbol}{plan.totalPrice.toFixed(2)}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {plan.invoice ? (
                                                    <Link 
                                                        href={`/invoices/${plan.invoice._id}`}
                                                        className="inline-flex items-center gap-1.5 px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-[10px] font-bold hover:bg-green-100 transition-colors"
                                                    >
                                                        <FileText className="w-3 h-3" />
                                                        {plan.invoice.invoiceNumber}
                                                    </Link>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">No invoice</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="relative flex justify-end">
                                                    <button
                                                        onClick={() => setActiveDropdown(activeDropdown === plan._id ? null : plan._id)}
                                                        className="p-2 text-gray-400 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-all"
                                                    >
                                                        <MoreVertical className="w-5 h-5" />
                                                    </button>
                                                    {activeDropdown === plan._id && (
                                                        <div className="absolute right-0 mt-10 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 text-left">
                                                            <Link
                                                                href={`/treatment-plans/${plan._id}`}
                                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 transition-colors"
                                                            >
                                                                <FileText className="w-4 h-4 text-purple-600" /> View Details
                                                            </Link>
                                                            <button
                                                                onClick={() => { openModal(plan); setActiveDropdown(null); }}
                                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 transition-colors"
                                                            >
                                                                <Edit className="w-4 h-4 text-blue-600" /> Edit Plan
                                                            </button>
                                                            <button
                                                                onClick={() => { handleDelete(plan._id); setActiveDropdown(null); }}
                                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                                            >
                                                                <Trash2 className="w-4 h-4" /> Delete Plan
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingPlan ? "Edit Treatment Plan" : "Create New Treatment Plan"} size="xl">
                <TreatmentPlanForm
                    initialData={editingPlan}
                    onSuccess={() => {
                        fetchPlans();
                        closeModal();
                    }}
                    onCancel={closeModal}
                />
            </Modal>
        </div>
    );
}
