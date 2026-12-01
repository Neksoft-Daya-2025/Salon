"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    Gift,
    ArrowLeft,
    Edit,
    Trash2,
    Copy,
    Scissors,
    Package as PackageIcon,
    Star,
    Calendar,
    Clock,
    DollarSign,
    TrendingUp,
    ShoppingBag,
    FileText,
    CheckCircle2,
    XCircle,
    User,
    Tag,
    Layers,
    Share2,
    Percent,
} from "lucide-react";
import Modal from "@/components/dashboard/Modal";
import ServicePackageForm, {
    CatalogItem,
    ServicePackageData,
} from "@/components/dashboard/ServicePackageForm";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";

interface PackageDetailResponse extends ServicePackageData {
    recentSales?: {
        _id: string;
        invoiceNumber: string;
        customer?: { _id: string; name: string; phone?: string };
        date: string;
        status: string;
        quantity: number;
        amount: number;
        validUntil?: string;
    }[];
}

export default function ServicePackageDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { settings } = useSettings();
    const id = params?.id as string;

    const [pkg, setPkg] = useState<PackageDetailResponse | null>(null);
    const [recentSales, setRecentSales] = useState<any[]>([]);
    const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
    const [services, setServices] = useState<CatalogItem[]>([]);
    const [products, setProducts] = useState<CatalogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    useEffect(() => {
        if (id) {
            fetchPackageDetails();
            fetchCatalogs();
        }
    }, [id]);

    const fetchCatalogs = async () => {
        try {
            const [catRes, sRes, pRes] = await Promise.all([
                fetch("/api/service-categories?limit=100"),
                fetch("/api/services?limit=1000"),
                fetch("/api/products?limit=1000"),
            ]);
            const [catData, sData, pData] = await Promise.all([
                catRes.json(),
                sRes.json(),
                pRes.json(),
            ]);
            if (catData.success) setCategories(catData.data || []);
            if (sData.success) setServices(sData.data || []);
            if (pData.success) setProducts(pData.data || []);
        } catch (err) {
            console.error("Catalog fetch error:", err);
        }
    };

    const fetchPackageDetails = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/service-packages/${id}`);
            const data = await res.json();
            if (data.success && data.data) {
                setPkg(data.data);
                if (data.recentSales) setRecentSales(data.recentSales);
            } else {
                alert(data.error || "Package not found");
                router.push("/service-packages");
            }
        } catch (err) {
            console.error("Details fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!pkg) return;
        const confirmMsg = pkg.totalSold > 0
            ? `This package has ${pkg.totalSold} sale(s) on record. It will be marked inactive and archived. Proceed?`
            : `Delete "${pkg.name}" permanently?`;

        if (!confirm(confirmMsg)) return;

        try {
            const res = await fetch(`/api/service-packages/${id}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                router.push("/service-packages");
            } else {
                alert(data.error || "Failed to delete");
            }
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-900 border-t-transparent" />
            </div>
        );
    }

    if (!pkg) return null;

    const savings = Math.max(0, (pkg.regularPrice || 0) - (pkg.price || 0));
    const savingsPercent = pkg.regularPrice > 0 ? Math.round((savings / pkg.regularPrice) * 100) : 0;
    const servicesIncluded = pkg.items.filter(i => i.itemModel === "Service");
    const productsIncluded = pkg.items.filter(i => i.itemModel === "Product");
    const totalDuration = servicesIncluded.reduce((sum, item) => {
        const found = services.find(s => s._id === (typeof item.item === "string" ? item.item : String(item.item)));
        return sum + (found?.duration || 0) * item.quantity;
    }, 0);

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 sm:p-6 lg:p-8 text-black">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Back Link & Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push("/service-packages")}
                            className="p-2.5 rounded-[5px] bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all shadow-sm"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                                    {pkg.name}
                                </h1>
                                {pkg.featured && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[5px] text-xs font-black uppercase tracking-wider bg-amber-400 text-amber-950">
                                        <Star className="w-3 h-3 fill-current" />
                                        Featured
                                    </span>
                                )}
                                <span className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-[5px] border ${
                                    pkg.status === "active"
                                        ? "bg-green-50 text-green-700 border-green-200"
                                        : "bg-gray-100 text-gray-600 border-gray-200"
                                }`}>
                                    {pkg.status}
                                </span>
                            </div>
                            {pkg.code && (
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                                    SKU / Code: {pkg.code}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <PermissionGate resource="pos" action="view">
                            <button
                                onClick={() => router.push("/pos")}
                                className="px-4 py-2.5 bg-blue-900 text-white rounded-[5px] hover:bg-blue-800 transition-all font-bold text-sm shadow-md flex items-center gap-2"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                Sell in POS
                            </button>
                        </PermissionGate>

                        <PermissionGate resource="servicePackages" action="edit">
                            <button
                                onClick={() => setIsEditModalOpen(true)}
                                className="px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-[5px] hover:bg-gray-50 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
                            >
                                <Edit className="w-4 h-4 text-blue-900" />
                                Edit
                            </button>
                        </PermissionGate>

                        <PermissionGate resource="servicePackages" action="delete">
                            <button
                                onClick={handleDelete}
                                className="p-2.5 bg-white border border-gray-200 text-red-600 rounded-[5px] hover:bg-red-50 hover:border-red-200 transition-all shadow-sm"
                                title="Delete"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </PermissionGate>
                    </div>
                </div>

                {/* Top Grid: Hero & Key Stats */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left 2 Cols: Package Banner and Info */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-[5px] border border-gray-200 p-6 shadow-sm overflow-hidden relative">
                            {pkg.image && (
                                <div className="mb-6 h-48 w-full rounded-[5px] overflow-hidden border border-gray-100">
                                    <img src={pkg.image} alt={pkg.name} className="w-full h-full object-cover" />
                                </div>
                            )}

                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Description</h3>
                                    <p className="text-sm text-gray-700 leading-relaxed">
                                        {pkg.description || "No description provided."}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
                                    <div>
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Category</p>
                                        <p className="text-sm font-bold text-gray-900">{pkg.category?.name || "General"}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Gender</p>
                                        <p className="text-sm font-bold text-gray-900 capitalize">{pkg.gender}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Validity</p>
                                        <p className="text-sm font-bold text-gray-900">
                                            {pkg.validityDays > 0 ? `${pkg.validityDays} Days` : "Lifetime"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Sell Window</p>
                                        <p className="text-sm font-bold text-gray-900">
                                            {pkg.availableFrom || pkg.availableUntil ? "Limited time" : "Always available"}
                                        </p>
                                    </div>
                                </div>

                                {pkg.terms && (
                                    <div className="pt-4 border-t border-gray-100">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Terms & Conditions</h3>
                                        <p className="text-xs text-gray-600 whitespace-pre-line leading-relaxed bg-gray-50 p-3 rounded-[5px] border border-gray-100">
                                            {pkg.terms}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Bundled Items Breakdown */}
                        <div className="bg-white rounded-[5px] border border-gray-200 p-6 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                                    <Layers className="w-5 h-5 text-blue-900" />
                                    Included Items Breakdown ({pkg.items.length})
                                </h3>
                                {totalDuration > 0 && (
                                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-[5px] flex items-center gap-1 border border-indigo-100">
                                        <Clock className="w-3.5 h-3.5" />
                                        {totalDuration} mins service time
                                    </span>
                                )}
                            </div>

                            <div className="divide-y divide-gray-100">
                                {pkg.items.map((item, idx) => (
                                    <div key={idx} className="py-3 flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`w-9 h-9 rounded-[5px] flex items-center justify-center shrink-0 ${
                                                item.itemModel === "Service" ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"
                                            }`}>
                                                {item.itemModel === "Service" ? (
                                                    <Scissors className="w-4 h-4" />
                                                ) : (
                                                    <PackageIcon className="w-4 h-4" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-gray-900 truncate">{item.name}</p>
                                                <p className="text-[11px] text-gray-500 font-medium">
                                                    {item.itemModel} · Standard Price: {settings.symbol}{item.unitPrice.toFixed(2)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <p className="text-sm font-black text-gray-900">
                                                {settings.symbol}{(item.unitPrice * item.quantity).toFixed(2)}
                                            </p>
                                            <p className="text-xs text-gray-500 font-bold">Qty: {item.quantity}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
                                <span className="font-bold text-gray-600">Total Regular Value</span>
                                <span className="text-base font-black text-gray-900">
                                    {settings.symbol}{pkg.regularPrice.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Pricing Summary & Performance Stats */}
                    <div className="space-y-6">
                        {/* Premium Pricing Card */}
                        <div className="bg-gradient-to-br from-blue-950 via-indigo-900 to-purple-900 text-white rounded-[5px] p-6 shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-full blur-2xl" />
                            <div className="relative space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-black uppercase tracking-wider text-white/70">Offer Price</span>
                                    {savingsPercent > 0 && (
                                        <span className="px-2.5 py-1 rounded-[5px] text-xs font-black bg-amber-400 text-amber-950">
                                            SAVE {savingsPercent}%
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <p className="text-3xl font-black text-white">
                                        {settings.symbol}{pkg.price.toFixed(2)}
                                    </p>
                                    {savings > 0 && (
                                        <p className="text-xs text-white/60 line-through font-semibold mt-0.5">
                                            Regular Value: {settings.symbol}{pkg.regularPrice.toFixed(2)}
                                        </p>
                                    )}
                                </div>

                                <div className="p-3.5 rounded-[5px] bg-white/10 backdrop-blur border border-white/10 space-y-1.5 text-xs">
                                    <div className="flex justify-between text-white/80">
                                        <span>Customer Savings:</span>
                                        <span className="font-black text-amber-300">
                                            {settings.symbol}{savings.toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-white/80">
                                        <span>Discount Rate:</span>
                                        <span className="font-black text-white">{savingsPercent}% OFF</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Performance Counters */}
                        <div className="bg-white rounded-[5px] border border-gray-200 p-6 shadow-sm space-y-4">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Sales Performance</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3.5 bg-gray-50 rounded-[5px] border border-gray-100">
                                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Sold</p>
                                    <p className="text-2xl font-black text-gray-900 mt-1">{pkg.totalSold}</p>
                                </div>
                                <div className="p-3.5 bg-gray-50 rounded-[5px] border border-gray-100">
                                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Revenue</p>
                                    <p className="text-xl font-black text-blue-900 mt-1 truncate">
                                        {settings.symbol}{pkg.totalRevenue.toFixed(2)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recent Sales Table */}
                <div className="bg-white rounded-[5px] border border-gray-200 shadow-sm p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-extrabold text-gray-900">Recent Package Invoices</h3>
                            <p className="text-xs text-gray-500">Customers who purchased this service package</p>
                        </div>
                    </div>

                    {recentSales.length === 0 ? (
                        <div className="py-10 text-center text-gray-400">
                            <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p className="text-sm font-medium">No sales recorded for this package yet.</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add this package during a POS checkout to see invoice records here.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-100 text-left text-xs">
                                <thead>
                                    <tr className="text-gray-400 font-bold uppercase tracking-wider">
                                        <th className="py-3 px-4">Invoice</th>
                                        <th className="py-3 px-4">Customer</th>
                                        <th className="py-3 px-4">Date</th>
                                        <th className="py-3 px-4">Quantity</th>
                                        <th className="py-3 px-4">Amount</th>
                                        <th className="py-3 px-4">Valid Until</th>
                                        <th className="py-3 px-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {recentSales.map(sale => (
                                        <tr key={sale._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="py-3.5 px-4 font-bold text-blue-900">
                                                <Link href={`/invoices`} className="hover:underline">
                                                    {sale.invoiceNumber}
                                                </Link>
                                            </td>
                                            <td className="py-3.5 px-4 font-semibold text-gray-800">
                                                {sale.customer?.name || "Walk-in Customer"}
                                            </td>
                                            <td className="py-3.5 px-4 text-gray-500">
                                                {new Date(sale.date).toLocaleDateString()}
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-gray-900">
                                                x{sale.quantity}
                                            </td>
                                            <td className="py-3.5 px-4 font-black text-gray-900">
                                                {settings.symbol}{sale.amount.toFixed(2)}
                                            </td>
                                            <td className="py-3.5 px-4 text-gray-500">
                                                {sale.validUntil
                                                    ? new Date(sale.validUntil).toLocaleDateString()
                                                    : "Lifetime"}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="px-2 py-0.5 rounded-[5px] text-[10px] font-black uppercase tracking-wider bg-green-50 text-green-700 border border-green-200">
                                                    {sale.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title={`Edit: ${pkg.name}`}
                size="xl"
            >
                <ServicePackageForm
                    initialData={pkg}
                    services={services}
                    products={products}
                    categories={categories}
                    onSuccess={updated => {
                        setIsEditModalOpen(false);
                        setPkg(prev => prev ? { ...prev, ...updated } : updated);
                        fetchPackageDetails();
                    }}
                    onCancel={() => setIsEditModalOpen(false)}
                />
            </Modal>
        </div>
    );
}

