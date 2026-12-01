"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, CheckCircle2, XCircle, RefreshCw, ArrowRight } from "lucide-react";
import Link from "next/link";
import { FormButton } from "@/components/dashboard/FormInput";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDate } from "@/lib/dateUtils";

interface ReturnItem {
    product: { _id: string; name?: string };
    quantity: number;
    unitPrice: number;
    total: number;
    reason?: string;
}

interface ReturnDetails {
    _id: string;
    returnNumber: string;
    invoice?: { _id: string; invoiceNumber: string };
    customer?: { _id: string; name?: string; phone?: string };
    refundAmount: number;
    taxAmount: number;
    refundMethod: string;
    status: string;
    notes?: string;
    date: string;
    createdAt: string;
    stockAdjusted: boolean;
    products: ReturnItem[];
}

export default function ReturnDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const { settings } = useSettings();
    const [returnData, setReturnData] = useState<ReturnDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState("pending");
    const [refundMethod, setRefundMethod] = useState("Cash");
    const [notes, setNotes] = useState("");

    const normalizeReturnDetails = (returnItem: any) => {
        if (typeof returnItem.taxAmount === 'number') {
            return returnItem;
        }

        const invoiceTax = returnItem.invoice?.tax ?? 0;
        const invoiceBase = Math.max(0, (returnItem.invoice?.subtotal ?? 0) - (returnItem.invoice?.discount ?? 0));
        const subtotal = returnItem.products?.reduce((sum: number, item: any) => sum + (item?.total ?? 0), 0) ?? 0;

        return {
            ...returnItem,
            taxAmount: invoiceBase > 0 && invoiceTax > 0 ? (subtotal / invoiceBase) * invoiceTax : 0,
        };
    };

    const fetchReturn = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/returns/${params.id}`);
            const data = await res.json();
            if (data.success) {
                const normalized = normalizeReturnDetails(data.data);
                setReturnData(normalized);
                setStatus(normalized.status);
                setRefundMethod(normalized.refundMethod || "Cash");
                setNotes(normalized.notes || "");
            } else {
                router.push('/returns');
            }
        } catch (error) {
            console.error("Error fetching return details:", error);
            router.push('/returns');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (params.id) {
            fetchReturn();
        }
    }, [params.id]);

    const handleSave = async () => {
        if (!returnData) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/returns/${returnData._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, refundMethod, notes })
            });
            const data = await res.json();
            if (data.success) {
                setReturnData(data.data);
                setStatus(data.data.status);
                setRefundMethod(data.data.refundMethod || "Cash");
                setNotes(data.data.notes || "");
                alert('Return updated successfully');
            } else {
                alert(data.error || 'Failed to update return');
            }
        } catch (error) {
            console.error('Error updating return:', error);
            alert('An error occurred while updating the return.');
        } finally {
            setSaving(false);
        }
    };

    const handleQuickStatus = async (newStatus: string) => {
        setStatus(newStatus);
        await new Promise((resolve) => setTimeout(resolve, 10));
        handleSave();
    };

    if (loading) {
        return (
            <div className="p-6 min-h-screen bg-gray-50 text-black">
                <div className="h-10 bg-gray-200 rounded w-1/4 mb-6"></div>
                <div className="space-y-4">
                    <div className="h-28 bg-white rounded-2xl border border-gray-200 shadow-sm animate-pulse"></div>
                    <div className="h-72 bg-white rounded-2xl border border-gray-200 shadow-sm animate-pulse"></div>
                </div>
            </div>
        );
    }

    if (!returnData) {
        return (
            <div className="p-6 min-h-screen bg-gray-50 text-black">
                <div className="text-center py-20">
                    <FileText className="mx-auto mb-4 w-12 h-12 text-gray-300" />
                    <p className="text-gray-500">Return not found.</p>
                    <Link href="/returns" className="inline-flex items-center mt-4 px-4 py-2 bg-blue-900 text-white rounded-xl hover:bg-blue-800">
                        Back to Returns
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 min-h-screen bg-gray-50 text-black">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <Link href="/returns" className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Return {returnData.returnNumber}</h1>
                        <p className="text-sm text-gray-500">Detailed view, approval workflow, and stock adjustment status.</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold uppercase tracking-wide ${returnData.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : returnData.status === 'completed' ? 'bg-sky-50 text-sky-700' : returnData.status === 'declined' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                        {returnData.status}
                    </span>
                    <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold uppercase tracking-wide ${returnData.stockAdjusted ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'}`}>
                        <RefreshCw className="w-4 h-4" /> {returnData.stockAdjusted ? 'Stock Adjusted' : 'Stock Pending'}
                    </span>
                </div>
            </div>

            <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6 mb-6">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                    <div className="grid sm:grid-cols-2 gap-5 mb-6">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Invoice</p>
                            <p className="text-sm font-bold text-gray-900">{returnData.invoice?.invoiceNumber || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Customer</p>
                            <p className="text-sm font-bold text-gray-900">{returnData.customer?.name || 'Guest'}</p>
                            {returnData.customer?.phone && <p className="text-sm text-gray-500">{returnData.customer.phone}</p>}
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Refund</p>
                            <p className="text-xl font-bold text-gray-900">{settings.symbol}{returnData.refundAmount.toFixed(2)}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Tax</p>
                            <p className="text-xl font-bold text-gray-900">{settings.symbol}{(returnData.taxAmount ?? 0).toFixed(2)}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Created</p>
                            <p className="text-sm font-bold text-gray-900">{formatDate(returnData.date, settings.timezone)}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                                >
                                    <option value="pending">Pending</option>
                                    <option value="approved">Approved</option>
                                    <option value="completed">Completed</option>
                                    <option value="declined">Declined</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Refund Method</label>
                                <select
                                    value={refundMethod}
                                    onChange={(e) => setRefundMethod(e.target.value)}
                                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                                >
                                    <option value="Cash">Cash</option>
                                    <option value="Card">Card</option>
                                    <option value="Store Credit">Store Credit</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                            <textarea
                                rows={4}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full rounded-3xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                            />
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3">
                            <FormButton loading={saving} onClick={handleSave} className="w-full sm:w-auto">
                                Save Changes
                            </FormButton>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">Return Summary</h2>
                            <p className="text-sm text-gray-500">Review the returned items and refund details.</p>
                        </div>
                    </div>
                    <div className="space-y-4 text-sm text-gray-700">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Return Number</p>
                                <p className="font-semibold text-gray-900">{returnData.returnNumber}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Invoice</p>
                                <Link href={`/invoices/${returnData.invoice?._id || ''}`} className="text-sm font-semibold text-blue-900 hover:underline">
                                    {returnData.invoice?.invoiceNumber || 'N/A'}
                                </Link>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Customer</p>
                                <p className="font-semibold text-gray-900">{returnData.customer?.name || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Stock Adjusted</p>
                                <p className={`font-semibold ${returnData.stockAdjusted ? 'text-emerald-700' : 'text-gray-700'}`}>{returnData.stockAdjusted ? 'Yes' : 'No'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900">Returned Items</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Item</th>
                                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Qty</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Unit Price</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Reason</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {returnData.products.map((item, index) => (
                                <tr key={index} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 text-sm text-gray-900">{item.product?.name || 'Unnamed Item'}</td>
                                    <td className="px-6 py-4 text-center text-sm text-gray-700">{item.quantity}</td>
                                    <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">{settings.symbol}{item.unitPrice.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-right text-sm font-semibold text-gray-900">{settings.symbol}{item.total.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-sm text-gray-700">{item.reason || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
