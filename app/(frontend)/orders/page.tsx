"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Search,
    ShoppingBag,
    Trash2,
    Edit,
    Eye,
    FileText,
    DollarSign,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    CheckCircle2,
    Clock,
    Banknote,
    Truck,
    PackageCheck
} from "lucide-react";
import Link from "next/link";
import Modal from "@/components/dashboard/Modal";
import FormInput, { FormButton } from "@/components/dashboard/FormInput";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDate } from "@/lib/dateUtils";

interface OrderItem {
    _id: string;
    invoiceNumber: string;
    customer?: {
        _id: string;
        name: string;
        phone: string;
        email?: string;
        address?: string;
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
    totalAmount: number;
    amountPaid: number;
    paymentMethod: string;
    deliveryStatus?: 'pending' | 'shipped' | 'delivered' | 'returned' | 'cancelled';
    status: 'paid' | 'pending' | 'partially_paid' | 'cancelled';
    source?: string;
    date: string;
    notes?: string;
    createdAt: string;
}

interface PaginationData {
    total: number;
    page: number;
    limit: number;
    pages: number;
}

export default function OrdersPage() {
    const { settings } = useSettings();
    const [orders, setOrders] = useState<OrderItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [paymentMethodFilter, setPaymentMethodFilter] = useState("all");
    const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("all");
    const [pagination, setPagination] = useState<PaginationData>({
        total: 0,
        page: 1,
        limit: 10,
        pages: 0
    });

    // Edit Modal State
    const [editingOrder, setEditingOrder] = useState<OrderItem | null>(null);
    const [editFormData, setEditFormData] = useState({ status: "", deliveryStatus: "pending", notes: "" });
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    // Payment Modal State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [payingOrder, setPayingOrder] = useState<OrderItem | null>(null);
    const [paymentData, setPaymentData] = useState({ amount: "", method: "Cash", notes: "" });
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const fetchOrders = useCallback(async (page = 1, searchQuery = search, status = statusFilter, paymentMethod = paymentMethodFilter, deliveryStatus = deliveryStatusFilter) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: "10",
                search: searchQuery,
                status: status,
                paymentMethod,
                deliveryStatus
            });
            const res = await fetch(`/api/orders?${params.toString()}`);
            const data = await res.json();
            if (data.success) {
                setOrders(data.data);
                setPagination(data.pagination);
            }
        } catch (error) {
            console.error("Error fetching orders:", error);
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter, paymentMethodFilter, deliveryStatusFilter]);

    useEffect(() => {
        const delaySearch = setTimeout(() => {
            fetchOrders(1, search, statusFilter, paymentMethodFilter, deliveryStatusFilter);
        }, 500);
        return () => clearTimeout(delaySearch);
    }, [search, statusFilter, paymentMethodFilter, deliveryStatusFilter, fetchOrders]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (activeDropdown && !(event.target as Element).closest('.dropdown-trigger')) {
                setActiveDropdown(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [activeDropdown]);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= pagination.pages) {
            fetchOrders(newPage);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this order/invoice?")) return;
        try {
            const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                fetchOrders(pagination.page);
            }
        } catch (error) {
            console.error("Error deleting order:", error);
        }
    };

    const openEditModal = (ord: OrderItem) => {
        setEditingOrder(ord);
        setEditFormData({ status: ord.status, deliveryStatus: ord.deliveryStatus || 'pending', notes: ord.notes || "" });
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingOrder) return;

        setSubmitting(true);
        try {
            const res = await fetch(`/api/invoices/${editingOrder._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editFormData)
            });
            const data = await res.json();
            if (data.success) {
                setIsEditModalOpen(false);
                fetchOrders(pagination.page);
            }
        } catch (error) {
            console.error("Error updating order:", error);
        } finally {
            setSubmitting(false);
        }
    };

    const openPaymentModal = (ord: OrderItem) => {
        setPayingOrder(ord);
        const dueAmount = (ord.totalAmount || 0) - (ord.amountPaid || 0);
        setPaymentData({
            amount: dueAmount > 0 ? dueAmount.toString() : "0",
            method: ord.paymentMethod || "Cash",
            notes: ""
        });
        setIsPaymentModalOpen(true);
    };

    const handlePaymentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!payingOrder) return;

        const payNum = parseFloat(paymentData.amount);
        if (isNaN(payNum) || payNum <= 0) {
            alert("Please enter a valid payment amount");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch("/api/deposits", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    invoice: payingOrder._id,
                    customer: payingOrder.customer?._id,
                    customerEmail: payingOrder.customer?.email,
                    customerName: payingOrder.customer?.name,
                    amount: payNum,
                    paymentMethod: paymentData.method,
                    notes: paymentData.notes || "Order Payment",
                    date: new Date()
                })
            });
            const data = await res.json();
            if (data.success) {
                setIsPaymentModalOpen(false);
                fetchOrders(pagination.page);
            } else {
                alert(data.error || "Failed to record payment");
            }
        } catch (error) {
            console.error("Error recording payment:", error);
            alert("An error occurred while recording payment");
        } finally {
            setSubmitting(false);
        }
    };

    // Summary counters
    const totalOrdersCount = pagination.total;
    const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.amountPaid || 0), 0);

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingBag className="w-6 h-6 text-blue-900" /> Store Orders
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Manage e-commerce orders, COD checkout invoices, and product purchases</p>
                </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-50 text-blue-900 rounded-xl">
                        <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Orders</div>
                        <div className="text-2xl font-black text-gray-900">{totalOrdersCount}</div>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
                        <Clock className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Pending Orders</div>
                        <div className="text-2xl font-black text-amber-700">{pendingOrdersCount}</div>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
                        <DollarSign className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Payments Collected</div>
                        <div className="text-2xl font-black text-emerald-700">{settings.symbol}{totalRevenue.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            {/* Filters & Search */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by order #, customer name or phone..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 text-black"
                        />
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        <span className="text-xs font-bold text-gray-500 shrink-0">Payment Status:</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 text-black"
                        >
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="partially_paid">Partially Paid</option>
                            <option value="cancelled">Cancelled</option>
                        </select>

                        <span className="text-xs font-bold text-gray-500 shrink-0">Payment Method:</span>
                        <select
                            value={paymentMethodFilter}
                            onChange={(e) => setPaymentMethodFilter(e.target.value)}
                            className="px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 text-black"
                        >
                            <option value="all">All Methods</option>
                            <option value="Cash">Cash</option>
                            <option value="Card">Card</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                        </select>

                        <span className="text-xs font-bold text-gray-500 shrink-0">Delivery Status:</span>
                        <select
                            value={deliveryStatusFilter}
                            onChange={(e) => setDeliveryStatusFilter(e.target.value)}
                            className="px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/20 text-black"
                        >
                            <option value="all">All Delivery</option>
                            <option value="pending">Pending</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="returned">Returned</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden text-black">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 hidden md:table">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Order # / Date</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer Info</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Items Ordered</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Payment Method</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Delivery</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan={8} className="px-6 py-4"><div className="h-4 bg-gray-100 rounded"></div></td>
                                    </tr>
                                ))
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                        <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                        <p className="font-bold">No orders found</p>
                                    </td>
                                </tr>
                            ) : (
                                orders.map((ord) => (
                                    <tr key={ord._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-blue-50 text-blue-900 rounded-lg">
                                                    <FileText className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <span className="text-sm font-bold text-gray-900">{ord.invoiceNumber}</span>
                                                    <div className="text-[10px] text-gray-400 font-medium uppercase">{formatDate(ord.date, settings.timezone)}</div>
                                                    <span className={`inline-block text-[9px] uppercase font-black px-2 py-0.5 rounded border mt-1 ${
                                                        ord.source === 'web' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    }`}>
                                                        {ord.source === 'web' ? 'Web Order' : 'POS Product'}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="text-xs font-bold text-gray-900">{ord.customer?.name || "Guest Customer"}</div>
                                            {ord.customer?.phone && <div className="text-[11px] text-gray-500 font-medium">{ord.customer.phone}</div>}
                                            {ord.customer?.address && <div className="text-[10px] text-gray-400 line-clamp-1 max-w-xs">{ord.customer.address}</div>}
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="space-y-0.5 max-w-xs">
                                                {ord.items?.map((item, idx) => (
                                                    <div key={idx} className="text-xs text-gray-700 font-medium line-clamp-1">
                                                        • {item.name} <span className="text-gray-400 font-bold">x{item.quantity}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>

                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-black text-gray-900">{settings.symbol}{(ord.totalAmount || 0).toFixed(2)}</span>
                                            {ord.amountPaid > 0 && (
                                                <div className="text-[10px] text-emerald-600 font-bold">Paid: {settings.symbol}{ord.amountPaid.toFixed(2)}</div>
                                            )}
                                        </td>

                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                                                <Banknote className="w-3.5 h-3.5 text-gray-500" />
                                                {ord.paymentMethod || 'Cash'}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${
                                                ord.status === 'paid' ? 'bg-green-50 text-green-700 border-green-200' :
                                                ord.status === 'partially_paid' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                ord.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                                'bg-red-50 text-red-700 border-red-200'
                                            }`}>
                                                {ord.status?.replace('_', ' ') || 'pending'}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${
                                                ord.deliveryStatus === 'delivered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                ord.deliveryStatus === 'shipped' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                ord.deliveryStatus === 'returned' ? 'bg-red-50 text-red-700 border-red-200' :
                                                ord.deliveryStatus === 'cancelled' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                                'bg-amber-50 text-amber-700 border-amber-200'
                                            }`}>
                                                {(ord.deliveryStatus || 'pending').replace('_', ' ')}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="relative inline-block text-left dropdown-trigger">
                                                <button
                                                    onClick={() => setActiveDropdown(activeDropdown === ord._id ? null : ord._id)}
                                                    className="p-2 text-gray-400 hover:text-blue-900 rounded-lg hover:bg-gray-100 transition-colors"
                                                >
                                                    <MoreVertical className="w-5 h-5" />
                                                </button>

                                                {activeDropdown === ord._id && (
                                                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 text-left">
                                                        {((ord.totalAmount || 0) - (ord.amountPaid || 0)) > 0 && (
                                                            <button
                                                                onClick={() => { openPaymentModal(ord); setActiveDropdown(null); }}
                                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-green-600 hover:bg-green-50 transition-colors"
                                                            >
                                                                <DollarSign className="w-4 h-4" /> Record Payment
                                                            </button>
                                                        )}
                                                        <Link
                                                            href={`/invoices/print/${ord._id}`}
                                                            onClick={() => setActiveDropdown(null)}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 transition-colors"
                                                        >
                                                            <Eye className="w-4 h-4 text-blue-600" /> View / Print Receipt
                                                        </Link>
                                                        <button
                                                            onClick={() => { openEditModal(ord); setActiveDropdown(null); }}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                                                        >
                                                            <Edit className="w-4 h-4 text-amber-600" /> Edit Order Status
                                                        </button>
                                                        <div className="h-px bg-gray-100 my-1" />
                                                        <button
                                                            onClick={() => { handleDelete(ord._id); setActiveDropdown(null); }}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" /> Delete Order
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

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 font-medium">
                        <div>
                            Showing page {pagination.page} of {pagination.pages} ({pagination.total} orders)
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => handlePageChange(pagination.page - 1)}
                                disabled={pagination.page === 1}
                                className="p-2 rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => handlePageChange(pagination.page + 1)}
                                disabled={pagination.page === pagination.pages}
                                className="p-2 rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Edit Order Modal */}
            <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Update Order Status">
                <form onSubmit={handleEditSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                        <select
                            value={editFormData.status}
                            onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                            className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="partially_paid">Partially Paid</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Delivery Status</label>
                        <select
                            value={editFormData.deliveryStatus}
                            onChange={(e) => setEditFormData({ ...editFormData, deliveryStatus: e.target.value })}
                            className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        >
                            <option value="pending">Pending</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="returned">Returned</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Order Notes</label>
                        <textarea
                            rows={3}
                            value={editFormData.notes}
                            onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                            placeholder="Add internal notes for courier, shipping, or customer..."
                            className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => setIsEditModalOpen(false)}
                            className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <FormButton loading={submitting}>Update Order</FormButton>
                    </div>
                </form>
            </Modal>

            {/* Record Payment Modal */}
            <Modal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} title="Record Payment">
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                    <FormInput
                        label="Payment Amount ($)"
                        type="number"
                        step="0.01"
                        required
                        value={paymentData.amount}
                        onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                    />

                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Payment Method</label>
                        <select
                            value={paymentData.method}
                            onChange={(e) => setPaymentData({ ...paymentData, method: e.target.value })}
                            className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        >
                            <option value="Cash">Cash / Cash on Delivery</option>
                            <option value="Card">Credit/Debit Card</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                        </select>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => setIsPaymentModalOpen(false)}
                            className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <FormButton loading={submitting}>Submit Payment</FormButton>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
