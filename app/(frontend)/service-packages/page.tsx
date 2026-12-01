"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Gift,
    Plus,
    Search,
    Filter,
    MoreVertical,
    Edit,
    Trash2,
    Copy,
    Eye,
    Scissors,
    Package as PackageIcon,
    Star,
    TrendingUp,
    Clock,
    DollarSign,
    ShoppingBag,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    ChevronLeft,
    ChevronRight,
    Tag,
    Layers,
    RotateCcw,
} from "lucide-react";
import Modal from "@/components/dashboard/Modal";
import ServicePackageForm, {
    CatalogItem,
    ServicePackageData,
} from "@/components/dashboard/ServicePackageForm";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function ServicePackagesPage() {
    const router = useRouter();
    const { settings } = useSettings();

    // Data states
    const [packages, setPackages] = useState<ServicePackageData[]>([]);
    const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
    const [services, setServices] = useState<CatalogItem[]>([]);
    const [products, setProducts] = useState<CatalogItem[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        inactive: 0,
        featured: 0,
        totalSold: 0,
        totalRevenue: 0,
    });
    const [loading, setLoading] = useState(true);

    // Server-side Datatable Query States
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [sortBy, setSortBy] = useState("newest");
    const [sortField, setSortField] = useState<string>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });

    // Modal & Dropdown states
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState<ServicePackageData | null>(null);
    const [isDuplicate, setIsDuplicate] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (activeDropdown && !(event.target as Element).closest(".dropdown-trigger")) {
                setActiveDropdown(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [activeDropdown]);

    // Initial catalog loading for categories, services & products
    useEffect(() => {
        fetchCatalogs();
    }, []);

    // Server-side Datatable fetch whenever query params change
    useEffect(() => {
        fetchPackages();
    }, [page, limit, selectedCategory, selectedStatus, sortBy]);

    // Debounced search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setPage(1);
            fetchPackages();
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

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
            console.error("Error fetching catalogs:", err);
        }
    };

    const fetchPackages = async () => {
        setLoading(true);
        try {
            const query = new URLSearchParams();
            query.append("page", page.toString());
            query.append("limit", limit.toString());
            if (search.trim()) query.append("search", search.trim());
            if (selectedCategory) query.append("category", selectedCategory);
            if (selectedStatus !== "all") query.append("status", selectedStatus);
            if (sortBy) query.append("sort", sortBy);

            const res = await fetch(`/api/service-packages?${query.toString()}`);
            const data = await res.json();
            if (data.success) {
                setPackages(data.data || []);
                if (data.stats) setStats(data.stats);
                if (data.pagination) setPagination(data.pagination);
            }
        } catch (err) {
            console.error("Error fetching service packages:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSort = (field: string) => {
        let newOrder: "asc" | "desc" = "asc";
        if (sortField === field) {
            newOrder = sortOrder === "asc" ? "desc" : "asc";
        }
        setSortField(field);
        setSortOrder(newOrder);

        // Map column to server sort key
        if (field === "name") {
            setSortBy(newOrder === "asc" ? "name_asc" : "name_desc");
        } else if (field === "price") {
            setSortBy(newOrder === "asc" ? "price_asc" : "price_desc");
        } else if (field === "totalSold") {
            setSortBy(newOrder === "asc" ? "sold_asc" : "sold_desc");
        } else if (field === "createdAt") {
            setSortBy(newOrder === "asc" ? "oldest" : "newest");
        }
        setPage(1);
    };

    const handleResetFilters = () => {
        setSearch("");
        setSelectedCategory("");
        setSelectedStatus("all");
        setSortBy("newest");
        setSortField("createdAt");
        setSortOrder("desc");
        setPage(1);
    };

    const handleCreateNew = () => {
        setEditingPackage(null);
        setIsDuplicate(false);
        setIsFormModalOpen(true);
    };

    const handleEdit = (pkg: ServicePackageData) => {
        setEditingPackage(pkg);
        setIsDuplicate(false);
        setIsFormModalOpen(true);
        setActiveDropdown(null);
    };

    const handleDuplicate = (pkg: ServicePackageData) => {
        setEditingPackage(pkg);
        setIsDuplicate(true);
        setIsFormModalOpen(true);
        setActiveDropdown(null);
    };

    const handleDelete = async (pkg: ServicePackageData) => {
        setActiveDropdown(null);
        const confirmMsg = pkg.totalSold > 0
            ? `Package "${pkg.name}" has ${pkg.totalSold} sale(s) on record. It will be marked inactive and archived. Proceed?`
            : `Are you sure you want to delete package "${pkg.name}"?`;

        if (!confirm(confirmMsg)) return;

        try {
            const res = await fetch(`/api/service-packages/${pkg._id}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                fetchPackages();
            } else {
                alert(data.error || "Failed to delete package");
            }
        } catch (err) {
            console.error("Delete error:", err);
            alert("An error occurred");
        }
    };

    const handleQuickStatusToggle = async (pkg: ServicePackageData) => {
        const newStatus = pkg.status === "active" ? "inactive" : "active";
        try {
            const res = await fetch(`/api/service-packages/${pkg._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus }),
            });
            const data = await res.json();
            if (data.success) {
                setPackages(prev =>
                    prev.map(p => (p._id === pkg._id ? { ...p, status: newStatus } : p))
                );
                setStats(prev => ({
                    ...prev,
                    active: newStatus === "active" ? prev.active + 1 : prev.active - 1,
                    inactive: newStatus === "inactive" ? prev.inactive + 1 : prev.inactive - 1,
                }));
            }
        } catch (err) {
            console.error("Status toggle error:", err);
        }
    };

    // Calculate showing range for datatable footer
    const fromEntry = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
    const toEntry = Math.min(page * limit, pagination.total);

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 sm:p-6 lg:p-8 text-black">
            <div className="max-w-7xl mx-auto space-y-5">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="p-2 bg-blue-100 text-blue-900 rounded-[5px]">
                                <Gift className="w-5 h-5" />
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                                Service Packages
                            </h1>
                        </div>
                        <p className="text-sm text-gray-500">
                            Create and manage bundled service & product packages with custom discount pricing
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <PermissionGate resource="pos" action="view">
                            <button
                                onClick={() => router.push("/pos")}
                                className="px-3.5 py-2 bg-white border border-gray-200 text-gray-700 rounded-[5px] hover:bg-gray-50 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
                            >
                                <ShoppingBag className="w-4 h-4 text-blue-900" />
                                Open POS
                            </button>
                        </PermissionGate>

                        <PermissionGate resource="servicePackages" action="create">
                            <button
                                onClick={handleCreateNew}
                                id="create-package-btn"
                                className="px-4 py-2 bg-blue-900 text-white rounded-[5px] hover:bg-blue-800 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" />
                                Add Package
                            </button>
                        </PermissionGate>
                    </div>
                </div>

                {/* KPI Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[5px] bg-blue-50 flex items-center justify-center shrink-0">
                            <Gift className="w-5 h-5 text-blue-900" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Packages</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-xl font-black text-gray-900">{stats.total}</span>
                                <span className="text-[10px] font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded-[5px] border border-green-200">
                                    {stats.active} Active
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[5px] bg-amber-50 flex items-center justify-center shrink-0">
                            <Star className="w-5 h-5 text-amber-600" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Featured Packages</p>
                            <p className="text-xl font-black text-gray-900">{stats.featured}</p>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[5px] bg-emerald-50 flex items-center justify-center shrink-0">
                            <TrendingUp className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Packages Sold</p>
                            <p className="text-xl font-black text-gray-900">
                                {stats.totalSold} <span className="text-xs font-semibold text-gray-400">units</span>
                            </p>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[5px] bg-purple-50 flex items-center justify-center shrink-0">
                            <DollarSign className="w-5 h-5 text-purple-600" />
                        </div>
                        <div className="min-w-0 truncate">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Package Revenue</p>
                            <p className="text-xl font-black text-purple-900 truncate">
                                {settings.symbol}{stats.totalRevenue.toFixed(2)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main Datatable Container */}
                <div className="bg-white rounded-[5px] border border-gray-200 shadow-sm overflow-hidden text-black">
                    {/* Datatables Top Controls Toolbar */}
                    <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                        {/* Search & Length Controls */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                            {/* Entries per page select */}
                            <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                                <span>Show</span>
                                <select
                                    value={limit}
                                    onChange={(e) => {
                                        setLimit(Number(e.target.value));
                                        setPage(1);
                                    }}
                                    className="bg-white border border-gray-200 rounded-[5px] px-2.5 py-1.5 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                            </div>

                            {/* Search bar */}
                            <div className="relative flex-1 max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <input
                                    type="text"
                                    placeholder="Search by package name, SKU/code, or included item..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-9 pr-4 py-1.5 bg-white border border-gray-200 rounded-[5px] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all text-black placeholder:text-gray-400"
                                />
                            </div>
                        </div>

                        {/* Filters & Actions */}
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Category Filter */}
                            <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-[5px] px-2.5 py-1.5 shadow-xs">
                                <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
                                    className="bg-transparent border-none focus:ring-0 text-xs font-semibold text-gray-700 cursor-pointer pr-1"
                                >
                                    <option value="">All Categories</option>
                                    {categories.map((c) => (
                                        <option key={c._id} value={c._id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Status Filter */}
                            <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-[5px] px-2.5 py-1.5 shadow-xs">
                                <select
                                    value={selectedStatus}
                                    onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
                                    className="bg-transparent border-none focus:ring-0 text-xs font-semibold text-gray-700 cursor-pointer pr-1"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            {/* Reset Button */}
                            {(search || selectedCategory || selectedStatus !== "all" || sortBy !== "newest") && (
                                <button
                                    onClick={handleResetFilters}
                                    className="px-2.5 py-1.5 rounded-[5px] text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors flex items-center gap-1"
                                    title="Reset All Filters"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Table View (Desktop & Tablet) */}
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 hidden md:table">
                            <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-wider select-none">
                                <tr>
                                    {/* Package Name column (Sortable) */}
                                    <th
                                        onClick={() => handleSort("name")}
                                        className="px-5 py-3.5 cursor-pointer hover:bg-gray-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Package</span>
                                            {sortField === "name" ? (
                                                sortOrder === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-blue-900" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-900" />
                                            ) : (
                                                <ArrowUpDown className="w-3 h-3 text-gray-300" />
                                            )}
                                        </div>
                                    </th>

                                    <th className="px-5 py-3.5">Category</th>
                                    <th className="px-5 py-3.5">Included Items Breakdown</th>

                                    {/* Regular Price */}
                                    <th className="px-5 py-3.5">Regular</th>

                                    {/* Offer Price column (Sortable) */}
                                    <th
                                        onClick={() => handleSort("price")}
                                        className="px-5 py-3.5 cursor-pointer hover:bg-gray-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Offer Price</span>
                                            {sortField === "price" ? (
                                                sortOrder === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-blue-900" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-900" />
                                            ) : (
                                                <ArrowUpDown className="w-3 h-3 text-gray-300" />
                                            )}
                                        </div>
                                    </th>

                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="bg-white divide-y divide-gray-100 text-xs">
                                {loading && packages.length === 0 ? (
                                    Array.from({ length: limit }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td colSpan={7} className="px-5 py-4">
                                                <div className="h-4 bg-gray-100 rounded-[5px]" />
                                            </td>
                                        </tr>
                                    ))
                                ) : packages.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-14 text-center text-gray-500">
                                            <Gift className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                                            <p className="text-sm font-bold text-gray-700">No service packages found</p>
                                            <p className="text-xs text-gray-400 mt-0.5">
                                                {search || selectedCategory || selectedStatus !== "all"
                                                    ? "Try resetting your search query or filters."
                                                    : "Click 'Add Package' to create your first bundled package."}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    packages.map((pkg) => {
                                        const serviceCount = pkg.items.filter((i) => i.itemModel === "Service").length;
                                        const productCount = pkg.items.filter((i) => i.itemModel === "Product").length;

                                        return (
                                            <tr key={pkg._id} className="hover:bg-gray-50/70 transition-colors">
                                                {/* Package info */}
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-[5px] bg-blue-50 border border-blue-100 overflow-hidden flex items-center justify-center shrink-0">
                                                            {pkg.image ? (
                                                                <img src={pkg.image} alt={pkg.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <Gift className="w-4 h-4 text-blue-900" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <Link
                                                                    href={`/service-packages/${pkg._id}`}
                                                                    className="font-bold text-gray-900 hover:text-blue-900 hover:underline truncate max-w-[180px]"
                                                                    title={pkg.name}
                                                                >
                                                                    {pkg.name}
                                                                </Link>
                                                                {pkg.featured && (
                                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-[5px] text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200">
                                                                        <Star className="w-2.5 h-2.5 fill-current" />
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {pkg.code ? (
                                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{pkg.code}</p>
                                                            ) : (
                                                                <p className="text-[10px] text-gray-400 capitalize">{pkg.gender}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Category */}
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-200">
                                                        {pkg.category?.name || "General"}
                                                    </span>
                                                </td>

                                                {/* Included Items */}
                                                <td className="px-5 py-3.5">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-bold text-gray-800">
                                                                {pkg.items.length} items
                                                            </span>
                                                            <span className="text-[10px] text-gray-400">
                                                                ({serviceCount > 0 && `${serviceCount} svc`}{serviceCount > 0 && productCount > 0 && ", "}{productCount > 0 && `${productCount} prod`})
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-wrap gap-1 max-w-[260px]">
                                                            {pkg.items.slice(0, 2).map((item, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] text-[10px] bg-gray-50 border border-gray-200 text-gray-700 font-medium truncate max-w-[125px]"
                                                                    title={item.name}
                                                                >
                                                                    {item.itemModel === "Service" ? (
                                                                        <Scissors className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                                                                    ) : (
                                                                        <PackageIcon className="w-2.5 h-2.5 text-green-600 shrink-0" />
                                                                    )}
                                                                    <span className="truncate">{item.name}</span>
                                                                    {item.quantity > 1 && <b className="text-gray-900 font-bold">x{item.quantity}</b>}
                                                                </span>
                                                            ))}
                                                            {pkg.items.length > 2 && (
                                                                <span className="text-[10px] text-blue-900 font-bold px-1 py-0.5">
                                                                    +{pkg.items.length - 2} more
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Regular Price */}
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className="text-gray-400 font-medium line-through">
                                                        {settings.symbol}{pkg.regularPrice.toFixed(2)}
                                                    </span>
                                                </td>

                                                {/* Offer Price */}
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className="text-sm font-black text-blue-900">
                                                        {settings.symbol}{pkg.price.toFixed(2)}
                                                    </span>
                                                </td>

                                                {/* Status (Quick Toggle) */}
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <PermissionGate resource="servicePackages" action="edit" fallback={
                                                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-[5px] border ${
                                                            pkg.status === "active" ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600 border-gray-200"
                                                        }`}>
                                                            {pkg.status}
                                                        </span>
                                                    }>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleQuickStatusToggle(pkg)}
                                                            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-[5px] border transition-all cursor-pointer ${
                                                                pkg.status === "active"
                                                                    ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                                                    : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                                                            }`}
                                                            title="Click to toggle status"
                                                        >
                                                            {pkg.status}
                                                        </button>
                                                    </PermissionGate>
                                                </td>

                                                {/* Actions */}
                                                <td className="px-5 py-3.5 whitespace-nowrap text-right">
                                                    <div className="relative inline-flex items-center justify-end dropdown-trigger">
                                                        <button
                                                            type="button"
                                                            onClick={() => setActiveDropdown(activeDropdown === pkg._id ? null : pkg._id)}
                                                            className="p-1.5 text-gray-400 hover:text-blue-900 hover:bg-gray-100 rounded-[5px] transition-colors"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>

                                                        {activeDropdown === pkg._id && (
                                                            <div className="absolute right-0 mt-8 w-44 bg-white border border-gray-200 rounded-[5px] shadow-lg z-30 py-1 overflow-hidden text-left animate-in fade-in duration-150">
                                                                <Link
                                                                    href={`/service-packages/${pkg._id}`}
                                                                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 transition-colors"
                                                                >
                                                                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                                                                    View Details
                                                                </Link>

                                                                <PermissionGate resource="servicePackages" action="edit">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleEdit(pkg)}
                                                                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 transition-colors"
                                                                    >
                                                                        <Edit className="w-3.5 h-3.5 text-indigo-600" />
                                                                        Edit Package
                                                                    </button>
                                                                </PermissionGate>

                                                                <PermissionGate resource="servicePackages" action="create">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDuplicate(pkg)}
                                                                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 transition-colors"
                                                                    >
                                                                        <Copy className="w-3.5 h-3.5 text-amber-600" />
                                                                        Duplicate
                                                                    </button>
                                                                </PermissionGate>

                                                                <div className="h-px bg-gray-100 my-1" />

                                                                <PermissionGate resource="servicePackages" action="delete">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDelete(pkg)}
                                                                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                        {pkg.totalSold > 0 ? "Archive" : "Delete"}
                                                                    </button>
                                                                </PermissionGate>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>

                        {/* Mobile Card Datatable View */}
                        <div className="md:hidden divide-y divide-gray-100">
                            {loading && packages.length === 0 ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="p-4 animate-pulse space-y-2">
                                        <div className="h-4 bg-gray-100 rounded-[5px] w-3/4" />
                                        <div className="h-4 bg-gray-100 rounded-[5px] w-1/2" />
                                    </div>
                                ))
                            ) : packages.length === 0 ? (
                                <div className="p-8 text-center text-gray-400">
                                    <p className="text-sm font-bold">No packages found</p>
                                </div>
                            ) : (
                                packages.map((pkg) => {
                                    const savings = Math.max(0, (pkg.regularPrice || 0) - (pkg.price || 0));
                                    const savingsPercent = pkg.regularPrice > 0 ? Math.round((savings / pkg.regularPrice) * 100) : 0;

                                    return (
                                        <div key={pkg._id} className="p-4 space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-9 h-9 rounded-[5px] bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                                                        <Gift className="w-4 h-4 text-blue-900" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={`/service-packages/${pkg._id}`}
                                                            className="font-bold text-gray-900 text-sm hover:underline truncate block"
                                                        >
                                                            {pkg.name}
                                                        </Link>
                                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{pkg.code || pkg.gender}</p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickStatusToggle(pkg)}
                                                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-[5px] border ${
                                                        pkg.status === "active" ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600 border-gray-200"
                                                    }`}
                                                >
                                                    {pkg.status}
                                                </button>
                                            </div>

                                            {/* Details & Pricing */}
                                            <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 p-2.5 rounded-[5px] border border-gray-100">
                                                <div>
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase">Offer Price</p>
                                                    <p className="text-sm font-black text-blue-900">
                                                        {settings.symbol}{pkg.price.toFixed(2)}
                                                    </p>
                                                    {savings > 0 && (
                                                        <span className="text-[10px] text-emerald-700 font-bold">
                                                            Save {savingsPercent}%
                                                        </span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase">Bundled</p>
                                                    <p className="font-bold text-gray-800">{pkg.items.length} items</p>
                                                    <p className="text-[10px] text-gray-500">{pkg.totalSold} sold</p>
                                                </div>
                                            </div>

                                            {/* Mobile Actions */}
                                            <div className="flex items-center justify-end gap-2 pt-1">
                                                <Link
                                                    href={`/service-packages/${pkg._id}`}
                                                    className="px-2.5 py-1 text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-[5px]"
                                                >
                                                    View
                                                </Link>
                                                <PermissionGate resource="servicePackages" action="edit">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(pkg)}
                                                        className="px-2.5 py-1 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-[5px]"
                                                    >
                                                        Edit
                                                    </button>
                                                </PermissionGate>
                                                <PermissionGate resource="servicePackages" action="delete">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(pkg)}
                                                        className="px-2.5 py-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-[5px]"
                                                    >
                                                        {pkg.totalSold > 0 ? "Archive" : "Delete"}
                                                    </button>
                                                </PermissionGate>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Server-side Pagination Footer */}
                    <div className="px-4 py-3.5 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                        <div className="text-gray-500 font-medium text-center sm:text-left">
                            Showing <span className="font-bold text-gray-900">{fromEntry}</span> to{" "}
                            <span className="font-bold text-gray-900">{toEntry}</span> of{" "}
                            <span className="font-bold text-gray-900">{pagination.total}</span> entries
                        </div>

                        {/* Pagination Buttons */}
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="px-3 py-1.5 rounded-[5px] border border-gray-200 bg-white text-gray-700 font-bold hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 shadow-xs"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" /> Prev
                            </button>

                            <div className="flex items-center gap-1">
                                {Array.from({ length: Math.min(5, pagination.pages || 1) }, (_, i) => {
                                    let pageNum: number;
                                    const totalPages = pagination.pages || 1;
                                    if (totalPages <= 5) {
                                        pageNum = i + 1;
                                    } else if (page <= 3) {
                                        pageNum = i + 1;
                                    } else if (page >= totalPages - 2) {
                                        pageNum = totalPages - 4 + i;
                                    } else {
                                        pageNum = page - 2 + i;
                                    }

                                    return (
                                        <button
                                            key={pageNum}
                                            type="button"
                                            onClick={() => setPage(pageNum)}
                                            className={`w-8 h-8 rounded-[5px] text-xs font-bold transition-all ${
                                                page === pageNum
                                                    ? "bg-blue-900 text-white shadow-xs"
                                                    : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                disabled={page >= (pagination.pages || 1)}
                                onClick={() => setPage((p) => Math.min(pagination.pages || 1, p + 1))}
                                className="px-3 py-1.5 rounded-[5px] border border-gray-200 bg-white text-gray-700 font-bold hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 shadow-xs"
                            >
                                Next <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Create / Edit / Duplicate Modal */}
            <Modal
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                title={
                    editingPackage
                        ? isDuplicate
                            ? `Duplicate Package: ${editingPackage.name}`
                            : `Edit Package: ${editingPackage.name}`
                        : "Create Service Package"
                }
                size="xl"
            >
                <ServicePackageForm
                    initialData={editingPackage}
                    duplicate={isDuplicate}
                    services={services}
                    products={products}
                    categories={categories}
                    onSuccess={() => {
                        setIsFormModalOpen(false);
                        fetchPackages();
                    }}
                    onCancel={() => setIsFormModalOpen(false)}
                />
            </Modal>
        </div>
    );
}
