"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
    Search,
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    CreditCard,
    User,
    Scissors as ScissorsIcon,
    Package as ProductIcon,
    Gift,
    Clock,
    Star,
    X,
    Coins,
    Banknote,
    Receipt,
    UserPlus,
    ArrowLeft,
    CheckCircle2,
    LayoutDashboard,
} from "lucide-react";
import { FormButton } from "@/components/dashboard/FormInput";
import SearchableSelect from "@/components/dashboard/SearchableSelect";
import Modal from "@/components/dashboard/Modal";
import CustomerForm from "@/components/dashboard/CustomerForm";
import { useSettings } from "@/components/providers/SettingsProvider";

interface PackageItemDetail {
    item: string;
    itemModel: "Service" | "Product";
    name: string;
    unitPrice: number;
    quantity: number;
}

interface Item {
    _id: string;
    name: string;
    price: number;
    type: "Service" | "Product" | "ServicePackage";
    duration?: number;
    stock?: number;
    regularPrice?: number;
    items?: PackageItemDetail[];
    validityDays?: number;
    code?: string;
    featured?: boolean;
    image?: string;
    commissionType?: "percentage" | "fixed";
    commissionValue?: number;
}

interface Staff {
    _id: string;
    name: string;
    commissionRate: number;
}

interface CartItem extends Item {
    quantity: number;
}

interface Customer {
    _id: string;
    name: string;
    phone?: string;
}

interface StaffAssignment {
    staffId: string;
    percentage: number;
}

export default function POSPage() {
    const router = useRouter();
    const { settings } = useSettings();
    const [activeTab, setActiveTab] = useState<"services" | "products" | "packages">("services");
    const [services, setServices] = useState<Item[]>([]);
    const [products, setProducts] = useState<Item[]>([]);
    const [packages, setPackages] = useState<Item[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [currentTime, setCurrentTime] = useState("");

    // Live clock formatted according to store settings timezone
    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            const tz = settings.timezone || "UTC";
            try {
                const formatted = new Intl.DateTimeFormat("en-US", {
                    timeZone: tz,
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                }).format(now);
                setCurrentTime(formatted);
            } catch (err) {
                console.error("Error formatting time for timezone:", tz, err);
                const fallback = new Intl.DateTimeFormat("en-US", {
                    timeZone: "UTC",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                }).format(now);
                setCurrentTime(fallback);
            }
        };
        updateClock();
        const interval = setInterval(updateClock, 1000);
        return () => clearInterval(interval);
    }, [settings.timezone]);

    // Cart & Checkout State
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState("walking-customer");
    const [serviceStaffAssignments, setServiceStaffAssignments] = useState<Record<string, StaffAssignment[]>>({});
    const [discount, setDiscount] = useState(0);
    const [discountType, setDiscountType] = useState<"fixed" | "percent">("fixed");
    const [discountPercentVal, setDiscountPercentVal] = useState(0);
    const [staffTips, setStaffTips] = useState<Record<string, number>>({});
    const [paymentMethod, setPaymentMethod] = useState("Cash");
    const [amountPaid, setAmountPaid] = useState<number | string>("");
    const [isCustomPaid, setIsCustomPaid] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
    const [mobileTab, setMobileTab] = useState<"catalog" | "cart">("catalog");

    useEffect(() => {
        fetchResources();
    }, []);

    const fetchResources = async () => {
        setLoading(true);
        try {
            const [serviceRes, productRes, packageRes, customerRes, staffRes] = await Promise.all([
                fetch("/api/services?limit=1000"),
                fetch("/api/products?limit=1000"),
                fetch("/api/service-packages?available=true&limit=1000"),
                fetch("/api/customers?limit=1000"),
                fetch("/api/staff?limit=1000"),
            ]);

            const sData = await serviceRes.json();
            const pData = await productRes.json();
            const pkgData = await packageRes.json();
            const cData = await customerRes.json();
            const stData = await staffRes.json();

            if (sData.success) {
                setServices(sData.data.map((s: any) => ({ ...s, type: "Service" as const })));
            }
            if (pData.success) {
                setProducts(pData.data.map((p: any) => ({ ...p, type: "Product" as const })));
            }
            if (pkgData.success) {
                setPackages(pkgData.data.map((pkg: any) => ({ ...pkg, type: "ServicePackage" as const })));
            }
            if (cData.success) {
                setCustomers(cData.data);
            }
            if (stData.success) {
                setStaffList(stData.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const currentCatalog = activeTab === "services"
        ? services
        : activeTab === "products"
        ? products
        : packages;

    const filteredItems = currentCatalog.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        (item.code && item.code.toLowerCase().includes(search.toLowerCase()))
    );

    const getCartItemKey = (itemId: string, type: string) => `${type}:${itemId}`;

    const addToCart = (item: Item) => {
        setCart(prev => {
            const existing = prev.find(i => i._id === item._id && i.type === item.type);
            if (existing) {
                return prev.map(i => (i._id === item._id && i.type === item.type ? { ...i, quantity: i.quantity + 1 } : i));
            }
            return [...prev, { ...item, quantity: 1 }];
        });
        if (item.type === "Service" || item.type === "ServicePackage") {
            const key = getCartItemKey(item._id, item.type);
            setServiceStaffAssignments(prev => (prev[key] ? prev : { ...prev, [key]: [] }));
        }
    };

    const removeFromCart = (itemId: string, type: string) => {
        setCart(prev => prev.filter(i => !(i._id === itemId && i.type === type)));
        if (type === "Service" || type === "ServicePackage") {
            const key = getCartItemKey(itemId, type);
            setServiceStaffAssignments(prev => {
                const { [key]: _ignored, ...rest } = prev;
                return rest;
            });
        }
    };

    const updateQuantity = (itemId: string, type: string, delta: number) => {
        setCart(prev =>
            prev.map(i => {
                if (i._id === itemId && i.type === type) {
                    const newQty = Math.max(1, i.quantity + delta);
                    return { ...i, quantity: newQty };
                }
                return i;
            })
        );
    };

    const addServiceStaffAssignment = (itemId: string, type: string, staffId: string) => {
        const key = getCartItemKey(itemId, type);
        const current = serviceStaffAssignments[key] || [];
        if (current.find(a => a.staffId === staffId)) return;
        const staff = staffList.find(s => s._id === staffId);
        setServiceStaffAssignments(prev => ({
            ...prev,
            [key]: [
                ...(prev[key] || []),
                {
                    staffId,
                    percentage: staff?.commissionRate || 0,
                },
            ],
        }));
    };

    const removeServiceStaffAssignment = (itemId: string, type: string, staffId: string) => {
        const key = getCartItemKey(itemId, type);
        setServiceStaffAssignments(prev => ({
            ...prev,
            [key]: (prev[key] || []).filter(a => a.staffId !== staffId),
        }));
    };

    // Calculate Bill Totals
    const calculation = useMemo(() => {
        const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

        let calculatedDiscount = discount;
        if (discountType === "percent") {
            calculatedDiscount = Math.round(((subtotal * discountPercentVal) / 100) * 100) / 100;
        }

        const taxableAmount = Math.max(0, subtotal - calculatedDiscount);
        const tax = Math.round(taxableAmount * (settings.taxRate / 100) * 100) / 100;
        const totalTips = Object.values(staffTips).reduce((sum, tip) => sum + (Number(tip) || 0), 0);
        const total = Math.round((taxableAmount + tax + totalTips) * 100) / 100;

        // Commission calculation
        let totalCommission = 0;
        const perStaff: Record<string, { staffId: string; commission: number; tip: number }> = {};
        const commissionBase = taxableAmount;

        const serviceNetBase = cart.reduce((sum, item) => {
            if (item.type !== "Service" && item.type !== "ServicePackage") return sum;
            const itemTotal = item.price * item.quantity;
            const serviceNet = subtotal > 0 ? commissionBase * (itemTotal / subtotal) : 0;
            return sum + serviceNet;
        }, 0);

        cart.forEach(item => {
            if (item.type !== "Service" && item.type !== "ServicePackage") return;
            const key = getCartItemKey(item._id, item.type);
            const itemTotal = item.price * item.quantity;
            const serviceNet = subtotal > 0 ? commissionBase * (itemTotal / subtotal) : 0;
            const serviceAssignments = serviceStaffAssignments[key] || [];

            serviceAssignments.forEach(assignment => {
                const percentage = Number(assignment.percentage) || 0;
                if (percentage > 0) {
                    const staffComm = (serviceNet * percentage) / 100;
                    totalCommission += staffComm;

                    if (!perStaff[assignment.staffId]) {
                        perStaff[assignment.staffId] = { staffId: assignment.staffId, commission: 0, tip: 0 };
                    }
                    perStaff[assignment.staffId].commission += staffComm;
                }
            });
        });

        Object.entries(staffTips).forEach(([staffId, tip]) => {
            if (tip > 0) {
                if (!perStaff[staffId]) {
                    perStaff[staffId] = { staffId, commission: 0, tip: 0 };
                }
                perStaff[staffId].tip = tip;
            }
        });

        const updatedAssignments = Object.values(perStaff).map(assignment => ({
            staffId: assignment.staffId,
            percentage: serviceNetBase > 0 ? (assignment.commission / serviceNetBase) * 100 : 0,
            commission: assignment.commission,
            tip: assignment.tip,
        }));

        return {
            subtotal,
            effectiveDiscount: calculatedDiscount,
            tax,
            total,
            tips: totalTips,
            commission: totalCommission,
            assignments: updatedAssignments,
        };
    }, [cart, discount, discountType, discountPercentVal, staffTips, serviceStaffAssignments, settings.taxRate, staffList]);

    const { subtotal, effectiveDiscount, tax, total, tips, commission, assignments } = calculation;

    // AUTO-FILL PAID AMOUNT: Automatically sync amountPaid with total unless user customized it
    useEffect(() => {
        if (!isCustomPaid) {
            setAmountPaid(total > 0 ? total.toFixed(2) : "");
        }
    }, [total, isCustomPaid]);

    const parsedPaid = amountPaid === "" ? total : parseFloat(amountPaid.toString()) || 0;
    const changeDue = Math.max(0, parsedPaid - total);
    const balanceDue = Math.max(0, total - parsedPaid);

    const handleExactPay = () => {
        setIsCustomPaid(false);
        setAmountPaid(total > 0 ? total.toFixed(2) : "");
    };

    const handleQuickCashTender = (addAmount: number) => {
        setIsCustomPaid(true);
        const current = typeof amountPaid === "number" ? amountPaid : parseFloat(amountPaid) || 0;
        const next = Math.round((current + addAmount) * 100) / 100;
        setAmountPaid(next.toFixed(2));
    };

    const handleClearCart = () => {
        if (cart.length === 0) return;
        if (confirm("Clear all items from current cart?")) {
            setCart([]);
            setDiscount(0);
            setDiscountPercentVal(0);
            setStaffTips({});
            setServiceStaffAssignments({});
            setIsCustomPaid(false);
            setAmountPaid("");
        }
    };

    const handleCheckout = async () => {
        if (!selectedCustomer) {
            alert("Please select a customer");
            return;
        }
        if (cart.length === 0) {
            alert("Cart is empty. Please add items to proceed.");
            return;
        }
        const assignedItems = cart.filter(item => item.type === "Service" || item.type === "ServicePackage");
        for (const item of assignedItems) {
            const key = getCartItemKey(item._id, item.type);
            const itemAssignments = serviceStaffAssignments[key] || [];
            const percentTotal = itemAssignments.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0);
            if (percentTotal > 100) {
                alert(`Staff percentage for "${item.name}" cannot exceed 100%`);
                return;
            }
        }

        setSubmitting(true);
        try {
            const paid = parsedPaid;
            const status = paid >= total ? "paid" : "partially_paid";
            const customerId = selectedCustomer === "walking-customer" ? undefined : selectedCustomer;

            const payload = {
                customer: customerId,
                items: cart.map(item => ({
                    item: item._id,
                    itemModel: item.type,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    total: item.price * item.quantity,
                })),
                subtotal,
                tax,
                discount: effectiveDiscount,
                tips,
                totalAmount: total,
                commission,
                staffAssignments: assignments.map(a => ({
                    staff: a.staffId,
                    percentage: a.percentage,
                    commission: a.commission,
                    tip: a.tip,
                })),
                staff: assignments[0]?.staffId || undefined,
                amountPaid: 0,
                paidAmount: paid,
                paymentMethod,
                status: status,
            };

            const res = await fetch("/api/invoices", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                if (paid > 0) {
                    await fetch("/api/deposits", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            invoice: data.data._id,
                            customer: customerId,
                            amount: paid,
                            paymentMethod,
                            notes: "POS Checkout Payment",
                        }),
                    });
                }

                setCart([]);
                setDiscount(0);
                setDiscountPercentVal(0);
                setStaffTips({});
                setSelectedCustomer("walking-customer");
                setServiceStaffAssignments({});
                setIsCustomPaid(false);
                setAmountPaid("");
                router.push(`/invoices/print/${data.data._id}`);
            } else {
                alert(data.error || "Failed to create invoice");
            }
        } catch (error) {
            console.error(error);
            alert("Error processing checkout");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="flex h-screen w-full bg-gray-50/60 text-gray-900 overflow-hidden flex-col md:flex-row font-sans select-none">
            {/* Left Column: Premium Light Catalog View */}
            <div className={`flex-1 flex flex-col min-w-0 bg-white border-r border-gray-200 ${mobileTab === "cart" ? "hidden md:flex" : "flex"}`}>
                {/* Modern Light Top Header Toolbar */}
                <header className="px-4 py-3 md:px-6 md:py-3.5 bg-white border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push("/dashboard")}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-900 rounded-[5px] text-xs font-bold transition-all flex items-center gap-1.5 border border-gray-200 shadow-xs"
                            title="Back to Dashboard"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Dashboard</span>
                        </button>

                        <div className="flex items-center gap-2">
                            <span className="p-1.5 bg-blue-50 text-blue-900 rounded-[5px] border border-blue-100">
                                <ShoppingCart className="w-4 h-4" />
                            </span>
                            <div>
                                <h1 className="text-sm md:text-base font-black text-gray-900 tracking-tight leading-tight flex items-center gap-2">
                                    POS TERMINAL
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-[5px] text-[9px] font-bold bg-green-50 text-green-700 border border-green-200">
                                        <span className="w-1.5 h-1.5 rounded-[5px] bg-green-500 animate-pulse" /> Live
                                    </span>
                                </h1>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Live Clock */}
                        <div
                            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-gray-50 border border-gray-200 text-xs font-mono text-gray-600"
                            title={`Store Timezone: ${settings.timezone || 'UTC'}`}
                        >
                            <Clock className="w-3.5 h-3.5 text-blue-900" />
                            <span>{currentTime || "00:00:00"}</span>
                            {settings.timezone && (
                                <span className="text-[10px] font-sans font-medium text-gray-400 border-l border-gray-200 pl-1.5 hidden xl:inline">
                                    {settings.timezone}
                                </span>
                            )}
                        </div>

                        {/* Search Bar */}
                        <div className="relative w-44 sm:w-64">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                            <input
                                type="text"
                                placeholder="Search items, SKU..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-[5px] text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-900 focus:border-blue-900 focus:bg-white transition-all"
                            />
                            {search && (
                                <button
                                    onClick={() => setSearch("")}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                {/* Category Navigation Tabs */}
                <div className="px-4 py-2.5 md:px-6 bg-gray-50/70 border-b border-gray-200 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                        <button
                            onClick={() => setActiveTab("services")}
                            className={`px-3.5 py-1.5 rounded-[5px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                activeTab === "services"
                                    ? "bg-blue-900 text-white shadow-xs border border-blue-900"
                                    : "bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-gray-200"
                            }`}
                        >
                            <ScissorsIcon className="w-3.5 h-3.5 text-blue-200" />
                            <span>Services</span>
                            <span className={`px-1.5 py-0.2 rounded-[5px] text-[10px] ${activeTab === "services" ? "bg-blue-950 text-white" : "bg-gray-100 text-gray-600"}`}>
                                {services.length}
                            </span>
                        </button>

                        <button
                            onClick={() => setActiveTab("products")}
                            className={`px-3.5 py-1.5 rounded-[5px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                activeTab === "products"
                                    ? "bg-emerald-700 text-white shadow-xs border border-emerald-700"
                                    : "bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-gray-200"
                            }`}
                        >
                            <ProductIcon className="w-3.5 h-3.5 text-emerald-200" />
                            <span>Products</span>
                            <span className={`px-1.5 py-0.2 rounded-[5px] text-[10px] ${activeTab === "products" ? "bg-emerald-900 text-white" : "bg-gray-100 text-gray-600"}`}>
                                {products.length}
                            </span>
                        </button>

                        <button
                            onClick={() => setActiveTab("packages")}
                            id="pos-packages-tab"
                            className={`px-3.5 py-1.5 rounded-[5px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                activeTab === "packages"
                                    ? "bg-gradient-to-r from-purple-700 to-indigo-700 text-white shadow-xs border border-purple-700"
                                    : "bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200"
                            }`}
                        >
                            <Gift className="w-3.5 h-3.5 text-amber-300" />
                            <span>Packages</span>
                            <span className={`px-1.5 py-0.2 rounded-[5px] text-[10px] ${activeTab === "packages" ? "bg-purple-900 text-white" : "bg-purple-100 text-purple-900"}`}>
                                {packages.length}
                            </span>
                        </button>
                    </div>

                    <span className="text-[11px] font-medium text-gray-500 hidden sm:inline">
                        Showing <b className="text-gray-900">{filteredItems.length}</b> {activeTab}
                    </span>
                </div>

                {/* Catalog Grid Area */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-gray-50/50 pb-20 md:pb-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-400">
                            <div className="animate-spin rounded-[5px] h-8 w-8 border-2 border-blue-900 border-t-transparent" />
                            <p className="text-xs font-bold tracking-wider uppercase text-gray-500">Loading Catalog...</p>
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="text-center py-20 text-gray-400 space-y-2">
                            {activeTab === "packages" ? (
                                <>
                                    <Gift className="w-12 h-12 mx-auto text-purple-300" />
                                    <p className="text-sm font-bold text-gray-700">No service packages found</p>
                                    <p className="text-xs text-gray-400">Create packages from the Service Packages module.</p>
                                </>
                            ) : (
                                <>
                                    <Search className="w-10 h-10 mx-auto text-gray-300" />
                                    <p className="text-sm font-bold text-gray-700">No items match &quot;{search}&quot;</p>
                                    <p className="text-xs text-gray-400">Try searching for a different keyword or SKU.</p>
                                </>
                            )}
                        </div>
                    ) : activeTab === "packages" ? (
                        /* PACKAGES RICH GRID (LIGHT THEME) */
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                            {filteredItems.map(item => {
                                const savings = item.regularPrice && item.regularPrice > item.price ? item.regularPrice - item.price : 0;
                                const savingsPercent = item.regularPrice && item.regularPrice > 0 ? Math.round((savings / item.regularPrice) * 100) : 0;

                                return (
                                    <div
                                        key={item._id}
                                        onClick={() => addToCart(item)}
                                        className="bg-white hover:bg-purple-50/20 p-3.5 rounded-[5px] border border-purple-200/80 hover:border-purple-400 cursor-pointer shadow-xs hover:shadow-md transition-all flex flex-col justify-between group active:scale-[0.99] relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-purple-100 to-transparent pointer-events-none rounded-[5px]" />

                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div className="w-8 h-8 rounded-[5px] bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center text-white shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                                                    <Gift className="w-4 h-4 text-amber-300" />
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {item.featured && (
                                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[5px] text-[9px] font-black uppercase tracking-wider bg-amber-400 text-amber-950">
                                                            <Star className="w-2.5 h-2.5 fill-current" />
                                                            Featured
                                                        </span>
                                                    )}
                                                    {savingsPercent > 0 && (
                                                        <span className="px-1.5 py-0.5 rounded-[5px] text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                            Save {savingsPercent}%
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <h3 className="font-extrabold text-gray-900 text-xs sm:text-sm leading-snug line-clamp-2 mb-1 group-hover:text-purple-900 transition-colors">
                                                {item.name}
                                            </h3>

                                            {item.items && item.items.length > 0 && (
                                                <div className="my-2 space-y-1">
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                        {item.items.length} Bundled Items:
                                                    </p>
                                                    <div className="flex flex-wrap gap-1 max-h-12 overflow-hidden">
                                                        {item.items.slice(0, 3).map((sub, sidx) => (
                                                            <span
                                                                key={sidx}
                                                                className="inline-flex items-center gap-1 text-[9px] bg-purple-50 text-purple-900 font-semibold px-1.5 py-0.5 rounded-[5px] border border-purple-100 truncate max-w-full"
                                                            >
                                                                {sub.itemModel === "Service" ? (
                                                                    <ScissorsIcon className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                                                                ) : (
                                                                    <ProductIcon className="w-2.5 h-2.5 text-green-600 shrink-0" />
                                                                )}
                                                                <span className="truncate">{sub.name}</span>
                                                                {sub.quantity > 1 && <b className="text-purple-700">x{sub.quantity}</b>}
                                                            </span>
                                                        ))}
                                                        {item.items.length > 3 && (
                                                            <span className="text-[9px] text-purple-700 font-bold px-1 py-0.5">
                                                                +{item.items.length - 3} more
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="pt-2.5 border-t border-gray-100 flex items-baseline justify-between mt-1">
                                            <div>
                                                {savings > 0 && (
                                                    <span className="text-[10px] text-gray-400 line-through block font-semibold leading-none">
                                                        {settings.symbol}{item.regularPrice?.toFixed(2)}
                                                    </span>
                                                )}
                                                <span className="text-blue-900 font-black text-sm sm:text-base">
                                                    {settings.symbol}{item.price.toFixed(2)}
                                                </span>
                                            </div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-1 rounded-[5px] border border-purple-200 group-hover:bg-purple-700 group-hover:text-white transition-colors flex items-center gap-1">
                                                <Plus className="w-3 h-3" /> Add
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        /* SERVICES & PRODUCTS MODERN GRID (LIGHT THEME) */
                        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
                            {filteredItems.map(item => (
                                <div
                                    key={item._id}
                                    onClick={() => addToCart(item)}
                                    className="bg-white hover:bg-gray-50/80 p-3 rounded-[5px] border border-gray-200 hover:border-blue-300 cursor-pointer shadow-xs hover:shadow-md transition-all flex flex-col items-center text-center group min-h-[128px] active:scale-95 duration-75 relative"
                                >
                                    <div className="w-9 h-9 rounded-[5px] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform shrink-0">
                                        {item.type === "Service" ? (
                                            <div className="w-full h-full rounded-[5px] bg-purple-100 text-purple-700 flex items-center justify-center">
                                                <ScissorsIcon className="w-4 h-4" />
                                            </div>
                                        ) : (
                                            <div className="w-full h-full rounded-[5px] bg-green-100 text-green-700 flex items-center justify-center">
                                                <ProductIcon className="w-4 h-4" />
                                            </div>
                                        )}
                                    </div>

                                    <h3 className="font-bold text-gray-800 text-[11px] leading-tight line-clamp-2 mb-1.5 h-7 flex items-center justify-center group-hover:text-blue-900 transition-colors">
                                        {item.name}
                                    </h3>

                                    <div className="w-full pt-1 border-t border-gray-100 flex items-center justify-between text-xs mt-auto">
                                        {item.type === "Service" && item.duration ? (
                                            <span className="text-[10px] text-gray-500 font-medium">{item.duration}m</span>
                                        ) : item.type === "Product" && item.stock !== undefined ? (
                                            <span className={`text-[10px] font-bold ${item.stock > 0 ? "text-gray-500" : "text-red-500"}`}>
                                                qty:{item.stock}
                                            </span>
                                        ) : (
                                            <span />
                                        )}
                                        <p className="text-blue-900 font-black text-xs sm:text-sm">
                                            {settings.symbol}{item.price.toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Column: Premium Light Checkout / Cart Pane */}
            <div className={`w-full md:w-88 lg:w-100 flex-1 md:flex-none flex flex-col bg-white border-l border-gray-200 ${mobileTab === "catalog" ? "hidden md:flex" : "flex"} h-full z-20`}>
                {/* Cart Customer Header */}
                <div className="p-3.5 bg-gray-50/80 border-b border-gray-200 shrink-0 space-y-2.5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-600">
                            <User className="w-3.5 h-3.5 text-blue-900" />
                            <span>Customer</span>
                        </div>
                        {cart.length > 0 && (
                            <button
                                onClick={handleClearCart}
                                className="text-[10px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1 hover:underline"
                            >
                                <Trash2 className="w-3 h-3" /> Clear Cart
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <SearchableSelect
                            placeholder="Select customer..."
                            value={selectedCustomer}
                            onChange={val => setSelectedCustomer(val)}
                            options={[
                                { value: "walking-customer", label: "🚶 Walk-in Customer" },
                                ...customers.map(c => ({
                                    value: c._id,
                                    label: `${c.name} ${c.phone ? `(${c.phone})` : ""}`,
                                })),
                            ]}
                            className="flex-1 rounded-[5px]"
                        />
                        <button
                            onClick={() => setIsCustomerModalOpen(true)}
                            className="p-2 bg-blue-900 hover:bg-blue-800 text-white rounded-[5px] transition-colors shadow-xs shrink-0"
                            title="Add New Customer"
                        >
                            <UserPlus className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Cart Items List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-white">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 py-12">
                            <div className="w-12 h-12 rounded-[5px] bg-gray-50 border border-gray-200 flex items-center justify-center mb-2">
                                <ShoppingCart className="w-6 h-6 text-gray-300" />
                            </div>
                            <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">Cart is Empty</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">Click any service, product or package to add</p>
                        </div>
                    ) : (
                        cart.map(item => (
                            <div
                                key={`${item.type}:${item._id}`}
                                className={`p-2.5 rounded-[5px] border transition-all space-y-2 ${
                                    item.type === "ServicePackage"
                                        ? "bg-purple-50/40 border-purple-200"
                                        : "bg-white border-gray-200 shadow-xs"
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <div className="w-6 h-6 rounded-[5px] flex items-center justify-center shrink-0">
                                            {item.type === "Service" ? (
                                                <div className="w-full h-full rounded-[5px] bg-purple-100 text-purple-700 flex items-center justify-center">
                                                    <ScissorsIcon className="w-3 h-3" />
                                                </div>
                                            ) : item.type === "ServicePackage" ? (
                                                <div className="w-full h-full rounded-[5px] bg-gradient-to-br from-purple-600 to-indigo-700 text-amber-300 flex items-center justify-center">
                                                    <Gift className="w-3 h-3" />
                                                </div>
                                            ) : (
                                                <div className="w-full h-full rounded-[5px] bg-green-100 text-green-700 flex items-center justify-center">
                                                    <ProductIcon className="w-3 h-3" />
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-xs font-bold text-gray-900 truncate">{item.name}</p>
                                                {item.type === "ServicePackage" && (
                                                    <span className="text-[8px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 px-1 py-0.2 rounded-[5px] border border-purple-200">
                                                        Pkg
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[10px] text-gray-500 font-semibold">
                                                {settings.symbol}{item.price.toFixed(2)} each
                                            </p>
                                        </div>
                                    </div>

                                    {/* Quantity & Actions */}
                                    <div className="flex items-center gap-1 shrink-0">
                                        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-[5px]">
                                            <button
                                                onClick={() => updateQuantity(item._id, item.type, -1)}
                                                className="p-1 hover:bg-gray-200 text-gray-600"
                                                aria-label="Decrease quantity"
                                            >
                                                <Minus className="w-3 h-3" />
                                            </button>
                                            <span className="text-xs font-bold w-5 text-center text-gray-900">{item.quantity}</span>
                                            <button
                                                onClick={() => updateQuantity(item._id, item.type, 1)}
                                                className="p-1 hover:bg-gray-200 text-gray-600"
                                                aria-label="Increase quantity"
                                            >
                                                <Plus className="w-3 h-3" />
                                            </button>
                                        </div>

                                        <span className="text-xs font-black text-gray-900 w-14 text-right">
                                            {settings.symbol}{(item.price * item.quantity).toFixed(2)}
                                        </span>

                                        <button
                                            onClick={() => removeFromCart(item._id, item.type)}
                                            className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                                            aria-label="Remove item"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Bundled items preview */}
                                {item.type === "ServicePackage" && item.items && item.items.length > 0 && (
                                    <div className="pl-8 text-[9px] text-gray-600 bg-white p-1.5 rounded-[5px] border border-purple-100">
                                        <span className="font-bold text-purple-900">Includes: </span>
                                        <span>
                                            {item.items.map(sub => `${sub.quantity > 1 ? `${sub.quantity}x ` : ""}${sub.name}`).join(", ")}
                                        </span>
                                    </div>
                                )}

                                {/* Staff assignment */}
                                {(item.type === "Service" || item.type === "ServicePackage") && (
                                    <div className="pl-8 space-y-1.5">
                                        <SearchableSelect
                                            placeholder={`Assign staff for ${item.type === "ServicePackage" ? "package" : "service"}...`}
                                            value=""
                                            onChange={val => addServiceStaffAssignment(item._id, item.type, val)}
                                            options={staffList.map(s => ({ value: s._id, label: s.name }))}
                                            className="w-full rounded-[5px]"
                                        />
                                        {(serviceStaffAssignments[getCartItemKey(item._id, item.type)] || []).length > 0 && (
                                            <div className="space-y-1">
                                                {(serviceStaffAssignments[getCartItemKey(item._id, item.type)] || []).map(assignment => {
                                                    const staff = staffList.find(s => s._id === assignment.staffId);
                                                    return (
                                                        <div
                                                            key={assignment.staffId}
                                                            className="flex items-center justify-between gap-1.5 bg-blue-50/70 px-2 py-1 rounded-[5px] border border-blue-100 text-[10px]"
                                                        >
                                                            <span className="font-bold text-gray-800 truncate">{staff?.name}</span>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[9px] font-bold text-blue-900 bg-blue-100 px-1 py-0.2 rounded-[5px]">
                                                                    {assignment.percentage}%
                                                                </span>
                                                                <button
                                                                    onClick={() => removeServiceStaffAssignment(item._id, item.type, assignment.staffId)}
                                                                    className="text-gray-400 hover:text-red-600"
                                                                >
                                                                    <X className="w-3 h-3" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Calculation, Discount, Tender & Checkout Footer (Light Theme) */}
                <div className="p-3.5 bg-gray-50/90 border-t border-gray-200 shrink-0 space-y-3 overflow-y-auto max-h-[50vh]">
                    {/* Bill Breakdown */}
                    <div className="space-y-1.5 text-xs text-gray-600">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-bold text-gray-900">{settings.symbol}{subtotal.toFixed(2)}</span>
                        </div>

                        {/* Discount Row */}
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                                <span>Discount</span>
                                <div className="inline-flex rounded-[5px] bg-white p-0.5 border border-gray-200 text-[10px]">
                                    <button
                                        type="button"
                                        onClick={() => setDiscountType("fixed")}
                                        className={`px-1.5 py-0.2 rounded-[4px] font-bold ${discountType === "fixed" ? "bg-blue-900 text-white" : "text-gray-600"}`}
                                    >
                                        {settings.symbol}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDiscountType("percent")}
                                        className={`px-1.5 py-0.2 rounded-[4px] font-bold ${discountType === "percent" ? "bg-blue-900 text-white" : "text-gray-600"}`}
                                    >
                                        %
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center gap-1">
                                {discountType === "fixed" ? (
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={discount || ""}
                                        placeholder="0.00"
                                        onChange={e => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                                        className="w-18 px-2 py-0.5 text-right bg-white border border-gray-300 rounded-[5px] text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                                    />
                                ) : (
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={discountPercentVal || ""}
                                        placeholder="0"
                                        onChange={e => setDiscountPercentVal(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                                        className="w-14 px-2 py-0.5 text-right bg-white border border-gray-300 rounded-[5px] text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                                    />
                                )}
                                {effectiveDiscount > 0 && (
                                    <span className="text-[11px] font-bold text-green-700">
                                        (-{settings.symbol}{effectiveDiscount.toFixed(2)})
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Tax Row */}
                        <div className="flex justify-between">
                            <span>Tax ({settings.taxRate}%)</span>
                            <span className="font-bold text-gray-900">{settings.symbol}{tax.toFixed(2)}</span>
                        </div>

                        {/* Tips if any */}
                        {tips > 0 && (
                            <div className="flex justify-between text-indigo-700 font-semibold">
                                <span>Staff Tips</span>
                                <span className="font-bold">{settings.symbol}{tips.toFixed(2)}</span>
                            </div>
                        )}
                    </div>

                    {/* High-Contrast Total & Paid Section (Light Mode) */}
                    <div className="p-3 bg-white rounded-[5px] border border-gray-200 space-y-2.5 shadow-xs">
                        <div className="flex items-baseline justify-between">
                            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Total Payable</span>
                            <span className="text-2xl font-black text-blue-900">
                                {settings.symbol}{total.toFixed(2)}
                            </span>
                        </div>

                        {/* Paid Amount Input Field (Auto-Filled) */}
                        <div className="pt-2 border-t border-gray-100 space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label htmlFor="pos-paid-amount" className="text-[11px] font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1">
                                    <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                                    Paid Amount
                                </label>
                                <button
                                    type="button"
                                    onClick={handleExactPay}
                                    className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-[5px] border border-blue-200 transition-colors"
                                >
                                    Exact Total
                                </button>
                            </div>

                            <div className="flex items-center bg-gray-50 border border-gray-300 rounded-[5px] px-2.5 focus-within:ring-1 focus-within:ring-blue-900 focus-within:border-blue-900 focus-within:bg-white">
                                <span className="text-sm font-bold text-gray-500">{settings.symbol}</span>
                                <input
                                    id="pos-paid-amount"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={amountPaid}
                                    onChange={e => {
                                        setIsCustomPaid(true);
                                        setAmountPaid(e.target.value);
                                    }}
                                    placeholder={total > 0 ? total.toFixed(2) : "0.00"}
                                    className="w-full bg-transparent py-1.5 px-2 text-base font-black text-gray-900 outline-none placeholder:text-gray-400 text-right"
                                />
                            </div>

                            {/* Quick Tender Cash Buttons */}
                            <div className="grid grid-cols-4 gap-1 pt-1">
                                {[10, 20, 50, 100].map(amt => (
                                    <button
                                        key={amt}
                                        type="button"
                                        onClick={() => handleQuickCashTender(amt)}
                                        className="py-1 text-[10px] font-bold text-gray-700 bg-white hover:bg-gray-100 border border-gray-200 rounded-[5px] transition-colors shadow-2xs"
                                    >
                                        +{settings.symbol}{amt}
                                    </button>
                                ))}
                            </div>

                            {/* Change / Due Feedback Pill */}
                            <div className="pt-1 flex items-center justify-between text-xs">
                                {changeDue > 0 ? (
                                    <div className="w-full flex items-center justify-between p-1.5 rounded-[5px] bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold">
                                        <span className="flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-emerald-600" /> Change to Return:</span>
                                        <span className="text-sm font-black">{settings.symbol}{changeDue.toFixed(2)}</span>
                                    </div>
                                ) : balanceDue > 0 ? (
                                    <div className="w-full flex items-center justify-between p-1.5 rounded-[5px] bg-rose-50 border border-rose-300 text-rose-900 font-bold">
                                        <span>Balance Due:</span>
                                        <span className="text-sm font-black">{settings.symbol}{balanceDue.toFixed(2)}</span>
                                    </div>
                                ) : (
                                    <div className="w-full flex items-center justify-between p-1 rounded-[5px] bg-gray-100 text-gray-600 text-[10px] font-semibold">
                                        <span>Payment Status:</span>
                                        <span className="text-green-700 font-bold flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" /> Paid in Full
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="grid grid-cols-3 gap-1.5">
                        {[
                            { key: "Cash", icon: <Banknote className="w-3.5 h-3.5" /> },
                            { key: "Card", icon: <CreditCard className="w-3.5 h-3.5" /> },
                            { key: "Wallet", icon: <CreditCard className="w-3.5 h-3.5" /> },
                        ].map(m => (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => setPaymentMethod(m.key)}
                                className={`py-2 text-[10px] uppercase tracking-wider font-bold rounded-[5px] border transition-all flex items-center justify-center gap-1.5 ${
                                    paymentMethod === m.key
                                        ? "bg-blue-900 text-white border-blue-900 shadow-xs"
                                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                {m.icon}
                                {m.key}
                            </button>
                        ))}
                    </div>

                    {/* Primary Checkout Button */}
                    <FormButton
                        onClick={handleCheckout}
                        loading={submitting}
                        disabled={cart.length === 0}
                        variant="success"
                        className="w-full py-3.5 text-xs font-black uppercase tracking-widest rounded-[5px] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 border-none text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        icon={<Receipt className="w-4 h-4" />}
                    >
                        Complete Order ({settings.symbol}{total.toFixed(2)})
                    </FormButton>
                </div>
            </div>

            {/* Mobile Bottom Navigation Bar */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around h-14 z-50 px-2 shadow-lg">
                <button
                    onClick={() => setMobileTab("catalog")}
                    className={`flex flex-col items-center justify-center w-24 h-full transition-all ${
                        mobileTab === "catalog" ? "text-blue-900 font-bold" : "text-gray-400 font-medium"
                    }`}
                >
                    <LayoutDashboard className="w-4 h-4 mb-0.5" />
                    <span className="text-[10px]">Catalog</span>
                </button>

                <div className="w-px h-6 bg-gray-200" />

                <button
                    onClick={() => setMobileTab("cart")}
                    className={`flex flex-col items-center justify-center w-24 h-full transition-all relative ${
                        mobileTab === "cart" ? "text-blue-900 font-bold" : "text-gray-400 font-medium"
                    }`}
                >
                    <div className="relative">
                        <ShoppingCart className="w-4 h-4 mb-0.5" />
                        {cart.length > 0 && (
                            <span className="absolute -top-1.5 -right-2.5 bg-red-600 text-white text-[8px] font-black w-4 h-4 rounded-[5px] flex items-center justify-center">
                                {cart.reduce((a, b) => a + b.quantity, 0)}
                            </span>
                        )}
                    </div>
                    <span className="text-[10px]">Cart ({settings.symbol}{total.toFixed(2)})</span>
                </button>
            </div>

            {/* Add Customer Modal */}
            <Modal
                isOpen={isCustomerModalOpen}
                onClose={() => setIsCustomerModalOpen(false)}
                title="Add New Customer"
            >
                <CustomerForm
                    onSuccess={newCustomer => {
                        setCustomers(prev => [newCustomer, ...prev]);
                        setSelectedCustomer(newCustomer._id);
                        setIsCustomerModalOpen(false);
                    }}
                    onCancel={() => setIsCustomerModalOpen(false)}
                />
            </Modal>
        </div>
    );
}
