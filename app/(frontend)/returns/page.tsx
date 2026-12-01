"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Search, Plus, Filter, FileText, ArrowRight, X, RefreshCw, Trash2 } from "lucide-react";
import Modal from "@/components/dashboard/Modal";
import FormInput, { FormSelect, FormButton } from "@/components/dashboard/FormInput";
import SearchableSelect from "@/components/dashboard/SearchableSelect";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDate } from "@/lib/dateUtils";

interface ReturnLineItem {
    product: string;
    name: string;
    available: number;
    quantity: number;
    unitPrice: number;
    total: number;
    reason: string;
}

interface ReturnRecord {
    _id: string;
    returnNumber: string;
    invoice?: {
        _id: string;
        invoiceNumber: string;
    };
    customer?: {
        _id: string;
        name: string;
    };
    refundAmount: number;
    taxAmount: number;
    refundMethod: string;
    status: string;
    notes?: string;
    date: string;
    createdAt: string;
    products: {
        product: { _id: string; name?: string };
        quantity: number;
        unitPrice: number;
        total: number;
        reason?: string;
    }[];
}

interface InvoiceDetail {
    _id: string;
    invoiceNumber: string;
    customer?: {
        _id: string;
        name: string;
    };
    items: {
        item: string;
        itemModel: string;
        name: string;
        price: number;
        quantity: number;
        total: number;
    }[];
    subtotal: number;
    tax: number;
    discount: number;
    totalAmount: number;
}

interface PaginationData {
    total: number;
    page: number;
    limit: number;
    pages: number;
}

export default function ReturnsPage() {
    const { settings } = useSettings();
    const [returns, setReturns] = useState<ReturnRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [pagination, setPagination] = useState<PaginationData>({ total: 0, page: 1, limit: 10, pages: 0 });

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [invoices, setInvoices] = useState<InvoiceDetail[]>([]);
    const [selectedInvoice, setSelectedInvoice] = useState("");
    const [selectedInvoiceData, setSelectedInvoiceData] = useState<InvoiceDetail | null>(null);
    const [returnItems, setReturnItems] = useState<ReturnLineItem[]>([]);
    const [refundMethod, setRefundMethod] = useState("Cash");
    const [returnStatus, setReturnStatus] = useState("pending");
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const normalizeReturnRecord = (returnItem: any) => {
        if (typeof returnItem.taxAmount === 'number') {
            return returnItem;
        }

        const invoiceTax = returnItem.invoice?.tax ?? 0;
        const invoiceBase = Math.max(0, (returnItem.invoice?.subtotal ?? 0) - (returnItem.invoice?.discount ?? 0));
        const subtotal = returnItem.products?.reduce((sum: number, product: any) => sum + (product?.total ?? 0), 0) ?? 0;

        return {
            ...returnItem,
            taxAmount: invoiceBase > 0 && invoiceTax > 0 ? (subtotal / invoiceBase) * invoiceTax : 0,
        };
    };

    const fetchReturns = useCallback(async (page = 1, searchQuery = search, status = statusFilter) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: "10",
                search: searchQuery,
                status,
            });
            const res = await fetch(`/api/returns?${params.toString()}`);
            const data = await res.json();
            if (data.success) {
                setReturns(data.data.map((item: any) => normalizeReturnRecord(item)));
                setPagination(data.pagination);
            }
        } catch (error) {
            console.error("Error fetching returns:", error);
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    const fetchInvoices = async () => {
        try {
            const query = new URLSearchParams();
            query.append("page", "1");
            query.append("limit", "100");
            const res = await fetch(`/api/invoices?${query.toString()}`);
            const data = await res.json();
            if (data.success) {
                setInvoices(data.data);
            }
        } catch (error) {
            console.error("Error fetching invoices:", error);
        }
    };

    const fetchInvoiceDetails = async (invoiceId: string) => {
        if (!invoiceId) {
            setReturnItems([]);
            setSelectedInvoiceData(null);
            return;
        }

        try {
            const res = await fetch(`/api/invoices/${invoiceId}`);
            const data = await res.json();
            if (data.success) {
                const invoice: InvoiceDetail = data.data;
                setSelectedInvoiceData(invoice);
                const items = invoice.items.map((item) => ({
                    product: item.item,
                    name: item.name,
                    available: item.quantity,
                    quantity: 0,
                    unitPrice: item.price,
                    total: 0,
                    reason: "",
                }));
                setReturnItems(items);
            }
        } catch (error) {
            console.error("Error fetching invoice details:", error);
        }
    };

    const handleDeleteReturn = async (id: string) => {
        if (!confirm("Delete this return?")) return;

        try {
            const res = await fetch(`/api/returns/${id}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                fetchReturns(pagination.page);
            } else {
                alert(data.error || "Failed to delete return");
            }
        } catch (error) {
            console.error("Error deleting return:", error);
            alert("Failed to delete return");
        }
    };

    useEffect(() => {
        fetchReturns(1);
    }, [fetchReturns]);

    useEffect(() => {
        if (isCreateOpen) {
            fetchInvoices();
        }
    }, [isCreateOpen]);

    useEffect(() => {
        if (selectedInvoice) {
            fetchInvoiceDetails(selectedInvoice);
        } else {
            setReturnItems([]);
        }
    }, [selectedInvoice]);

    const calculateRefundSubtotal = () => {
        return returnItems.reduce((sum, item) => sum + item.total, 0);
    };

    const calculateTaxAmount = () => {
        if (!selectedInvoiceData) return 0;
        const base = Math.max(0, selectedInvoiceData.subtotal - selectedInvoiceData.discount);
        if (base <= 0 || selectedInvoiceData.tax <= 0) return 0;
        const subtotal = calculateRefundSubtotal();
        return (subtotal / base) * selectedInvoiceData.tax;
    };

    const calculateRefundTotal = () => {
        return calculateRefundSubtotal() + calculateTaxAmount();
    };

    const handleReturnItemChange = (index: number, field: string, value: string | number) => {
        const items = [...returnItems];
        const item = { ...items[index] };

        if (field === "quantity") {
            const qty = Number(value);
            item.quantity = Number.isNaN(qty) ? 0 : Math.min(Math.max(qty, 0), item.available);
            item.total = item.quantity * item.unitPrice;
        } else if (field === "unitPrice") {
            const price = Number(value);
            item.unitPrice = Number.isNaN(price) ? 0 : price;
            item.total = item.quantity * item.unitPrice;
        } else if (field === "reason") {
            item.reason = String(value);
        }

        items[index] = item;
        setReturnItems(items);
    };

    const handleCreateReturn = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!selectedInvoice) {
            return alert("Please select an invoice to return items from.");
        }

        const products = returnItems
            .filter((item) => item.quantity > 0)
            .map((item) => ({
                product: item.product,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                total: item.total,
                reason: item.reason,
            }));

        if (products.length === 0) {
            return alert("Select at least one item quantity to return.");
        }

        const taxAmount = calculateTaxAmount();
        const refundAmount = calculateRefundTotal();

        setSubmitting(true);
        try {
            const res = await fetch("/api/returns", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    invoice: selectedInvoice,
                    products,
                    refundMethod,
                    status: returnStatus,
                    notes,
                    taxAmount,
                    refundAmount,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setIsCreateOpen(false);
                setSelectedInvoice("");
                setReturnItems([]);
                setRefundMethod("Cash");
                setReturnStatus("pending");
                setNotes("");
                fetchReturns(1);
            } else {
                alert(data.error || "Failed to create return");
            }
        } catch (error) {
            console.error("Error creating return:", error);
            alert("An error occurred while creating return");
        } finally {
            setSubmitting(false);
        }
    };

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= pagination.pages) {
            fetchReturns(page);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ArrowRight className="w-6 h-6 text-blue-900" /> Product Returns
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Track customer returns, refunds and stock adjustments</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsCreateOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 text-white rounded-xl shadow-sm hover:bg-blue-800 transition-colors"
                    >
                        <Plus className="w-4 h-4" /> Create Return
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4 bg-gray-50">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search returns by number, invoice or customer..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-transparent"
                        />
                    </div>
                    <div className="flex items-center gap-3 w-full md:w-auto">
                        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
                            <Filter className="w-4 h-4 text-gray-400" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent border-none text-sm text-gray-700 focus:outline-none"
                            >
                                <option value="all">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="completed">Completed</option>
                                <option value="declined">Declined</option>
                            </select>
                        </div>
                        <button
                            onClick={() => { setSearch(""); setStatusFilter("all"); }}
                            className="px-3 py-2 text-sm text-gray-500 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
                        >
                            Reset
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto text-black">
                    <table className="min-w-full divide-y divide-gray-200 hidden md:table">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Return #</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Refund</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tax</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {loading && returns.length === 0 ? (
                                Array.from({ length: 5 }).map((_, index) => (
                                    <tr key={index} className="animate-pulse">
                                        <td colSpan={8} className="px-6 py-4"><div className="h-4 bg-gray-100 rounded"></div></td>
                                    </tr>
                                ))
                            ) : returns.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                        <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                        No returns found
                                    </td>
                                </tr>
                            ) : (
                                returns.map((item) => (
                                    <tr key={item._id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.returnNumber}</td>
                                        <td className="px-6 py-4 text-sm text-gray-700">{item.invoice?.invoiceNumber || "—"}</td>
                                        <td className="px-6 py-4 text-sm text-gray-700">{item.customer?.name || "Unknown"}</td>
                                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">{settings.symbol}{item.refundAmount.toFixed(2)}</td>
                                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">{settings.symbol}{(item.taxAmount ?? 0).toFixed(2)}</td>
                                        <td className="px-6 py-4 text-sm">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase ${
                                                item.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                                                item.status === 'completed' ? 'bg-sky-50 text-sky-700' :
                                                item.status === 'declined' ? 'bg-red-50 text-red-700' :
                                                'bg-amber-50 text-amber-700'
                                            }`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{formatDate(item.date, settings.timezone)}</td>
                                        <td className="px-6 py-4 text-right flex flex-wrap justify-end gap-2">
                                            <Link
                                                href={`/returns/${item._id}`}
                                                className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
                                            >
                                                View
                                            </Link>
                                            <PermissionGate resource="returns" action="delete">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteReturn(item._id)}
                                                    className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    Delete
                                                </button>
                                            </PermissionGate>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                    <div className="md:hidden divide-y divide-gray-200">
                        {returns.length === 0 && !loading ? (
                            <div className="p-8 text-center text-gray-500">
                                <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                No returns found
                            </div>
                        ) : (
                            returns.map((item) => (
                                <div key={item._id} className="p-4 bg-white border-b border-gray-200 last:border-b-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <div className="text-sm font-semibold text-gray-900">{item.returnNumber}</div>
                                            <div className="text-xs text-gray-500">Invoice {item.invoice?.invoiceNumber || '—'}</div>
                                        </div>
                                        <div className="text-right text-sm font-semibold text-gray-900">{settings.symbol}{item.refundAmount.toFixed(2)}</div>
                                    </div>
                                    <div className="mt-2 text-xs text-gray-500">
                                        Tax: {settings.symbol}{(item.taxAmount ?? 0).toFixed(2)}
                                    </div>
                                    <div className="mt-3 text-xs text-gray-500 space-y-1">
                                        <div>{item.customer?.name || 'Unknown Customer'}</div>
                                        <div>Status: {item.status}</div>
                                        <div>{formatDate(item.date, settings.timezone)}</div>
                                        <div>
                                            <Link
                                                href={`/returns/${item._id}`}
                                                className="inline-flex items-center gap-2 px-3 py-2 mt-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors text-xs"
                                            >
                                                View Return
                                            </Link>
                                        </div>
                                        <div>
                                            <PermissionGate resource="returns" action="delete">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteReturn(item._id)}
                                                    className="inline-flex items-center gap-2 px-3 py-2 mt-2 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors text-xs"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    Delete
                                                </button>
                                            </PermissionGate>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="px-4 py-3 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-600">
                    <div>{pagination.total} returns found</div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => handlePageChange(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 disabled:opacity-50"
                        >
                            Prev
                        </button>
                        <span>Page {pagination.page} of {pagination.pages || 1}</span>
                        <button
                            onClick={() => handlePageChange(pagination.page + 1)}
                            disabled={pagination.page >= pagination.pages}
                            className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} size="xl">
                <div className="space-y-6 p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-semibold text-gray-900">Create Return</h2>
                            <p className="text-sm text-gray-500">Select invoice items and submit the return request.</p>
                        </div>
                        <button onClick={() => setIsCreateOpen(false)} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <SearchableSelect
                            label="Invoice"
                            value={selectedInvoice}
                            onChange={setSelectedInvoice}
                            options={invoices.map((invoice) => ({
                                value: invoice._id,
                                label: `${invoice.invoiceNumber} - ${invoice.customer?.name || 'Unknown Customer'}`,
                            }))}
                            placeholder="Search invoice..."
                            required
                        />
                        <FormSelect
                            label="Refund Method"
                            value={refundMethod}
                            onChange={(e: any) => setRefundMethod(e.target.value)}
                            options={[
                                { value: "Cash", label: "Cash" },
                                { value: "Card", label: "Card" },
                                { value: "Store Credit", label: "Store Credit" },
                            ]}
                        />
                        <FormSelect
                            label="Return Status"
                            value={returnStatus}
                            onChange={(e: any) => setReturnStatus(e.target.value)}
                            options={[
                                { value: "pending", label: "Pending" },
                                { value: "approved", label: "Approved" },
                                { value: "completed", label: "Completed" },
                                { value: "declined", label: "Declined" },
                            ]}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Tax Amount</label>
                                <div className="px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 font-semibold">
                                    {settings.symbol}{calculateTaxAmount().toFixed(2)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Total Refund</label>
                                <div className="px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 font-semibold">
                                    {settings.symbol}{calculateRefundTotal().toFixed(2)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200 p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-sm font-semibold text-gray-900">Returned Items</h3>
                                <p className="text-xs text-gray-500">Enter quantities to return from the selected invoice.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReturnItems(returnItems.map((item) => ({
                                    ...item,
                                    quantity: item.available,
                                    total: item.available * item.unitPrice
                                })))}
                                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-sm hover:bg-blue-100"
                            >
                                <RefreshCw className="w-4 h-4" /> Fill all
                            </button>
                        </div>

                        {returnItems.length === 0 ? (
                            <div className="text-sm text-gray-500">Select an invoice to load returnable items.</div>
                        ) : (
                            <div className="grid gap-4">
                                {returnItems.map((item, index) => (
                                    <div key={item.product} className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-end">
                                        <div className="xl:col-span-4">
                                            <label className="block text-xs font-semibold text-gray-500 mb-1">Item</label>
                                            <div className="text-sm text-gray-900">{item.name}</div>
                                            <div className="text-xs text-gray-400">Available: {item.available}</div>
                                        </div>
                                        <div className="xl:col-span-2">
                                            <FormInput
                                                label="Quantity"
                                                type="number"
                                                min={0}
                                                max={item.available}
                                                value={item.quantity}
                                                onChange={(e) => handleReturnItemChange(index, "quantity", Number(e.target.value))}
                                            />
                                        </div>
                                        <div className="xl:col-span-2">
                                            <FormInput
                                                label="Unit Price"
                                                type="number"
                                                min={0}
                                                step="0.01"
                                                value={item.unitPrice}
                                                onChange={(e) => handleReturnItemChange(index, "unitPrice", Number(e.target.value))}
                                            />
                                        </div>
                                        <div className="xl:col-span-2">
                                            <label className="block text-xs font-semibold text-gray-500 mb-1">Total</label>
                                            <div className="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold text-gray-900">
                                                {settings.symbol}{item.total.toFixed(2)}
                                            </div>
                                        </div>
                                        <div className="xl:col-span-2">
                                            <label className="block text-xs font-semibold text-gray-500 mb-1">Reason</label>
                                            <input
                                                type="text"
                                                value={item.reason}
                                                onChange={(e) => handleReturnItemChange(index, "reason", e.target.value)}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                        <textarea
                            rows={4}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setIsCreateOpen(false)}
                            className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <FormButton loading={submitting} onClick={handleCreateReturn}>
                            Submit Return
                        </FormButton>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
