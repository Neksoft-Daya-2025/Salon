
"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search, Scissors, Tag, Clock, DollarSign, ChevronLeft, ChevronRight, MoreVertical, Filter, FileText, X } from "lucide-react";
import Modal from "@/components/dashboard/Modal";
import FormInput, { FormSelect, FormButton, FormFile } from "@/components/dashboard/FormInput";
import SearchableSelect from "@/components/dashboard/SearchableSelect";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";

interface Category {
    _id: string;
    name: string;
    status: string;
}

interface Service {
    _id: string;
    name: string;
    category: Category;
    duration: number;
    price: number;
    gender: string;
    status: string;
    image?: string;
    createdAt: string;
}

export default function ServicesPage() {
    const { settings } = useSettings();
    const [services, setServices] = useState<Service[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    // Service Modal State
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [serviceFormData, setServiceFormData] = useState({
        name: "",
        category: "",
        duration: 30,
        price: 0,
        gender: "unisex",
        status: "active",
        commissionType: "percentage",
        commissionValue: 0,
        image: ""
    });

    // Category Modal State
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [categoryName, setCategoryName] = useState("");
    const [activeTab, setActiveTab] = useState<"services" | "categories">("services");

    const [submitting, setSubmitting] = useState(false);
    const [categorySubmitting, setCategorySubmitting] = useState(false);

    // Filters & Pagination
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<any>({ total: 0, page: 1, limit: 10, pages: 0 });
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (activeDropdown && !(event.target as Element).closest('.dropdown-trigger')) {
                setActiveDropdown(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [activeDropdown]);

    useEffect(() => {
        fetchCategories();
    }, []);

    useEffect(() => {
        fetchServices();
    }, [selectedCategory, page]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setPage(1);
            fetchServices();
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const fetchCategories = async () => {
        const res = await fetch("/api/service-categories");
        const data = await res.json();
        if (data.success) setCategories(data.data);
    };

    const fetchServices = async () => {
        setLoading(true);
        try {
            const query = new URLSearchParams();
            query.append("page", page.toString());
            query.append("limit", "10");
            if (search) query.append("search", search);
            if (selectedCategory) query.append("category", selectedCategory);

            const res = await fetch(`/api/services?${query.toString()}`);
            const data = await res.json();
            if (data.success) {
                setServices(data.data);
                if (data.pagination) setPagination(data.pagination);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleServiceSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const url = editingService ? `/api/services/${editingService._id}` : "/api/services";
            const res = await fetch(url, {
                method: editingService ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(serviceFormData),
            });
            const data = await res.json();
            if (data.success) {
                fetchServices();
                closeServiceModal();
            } else {
                alert(data.error || "Something went wrong");
            }
        } catch (error) {
            console.error(error);
            alert("An error occurred");
        } finally {
            setSubmitting(false);
        }
    };

    const handleCategorySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setCategorySubmitting(true);
        try {
            const url = editingCategory ? `/api/service-categories/${editingCategory._id}` : "/api/service-categories";
            const res = await fetch(url, {
                method: editingCategory ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: categoryName, slug: categoryName.toLowerCase().replace(/\s+/g, '-') }),
            });
            const data = await res.json();
            if (data.success) {
                fetchCategories();
                setCategoryName("");
                setIsCategoryModalOpen(false);
            } else {
                alert(data.error || "Failed to save category");
            }
        } catch (error) {
            console.error(error);
            alert("An error occurred");
        } finally {
            setCategorySubmitting(false);
        }
    };

    const handleCategoryDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this category? Services belonging to it may no longer be listed under it.")) return;
        const res = await fetch(`/api/service-categories/${id}`, { method: "DELETE" });
        if ((await res.json()).success) fetchCategories();
    };

    const openCategoryModal = (cat?: Category) => {
        if (cat) {
            setEditingCategory(cat);
            setCategoryName(cat.name);
        } else {
            setEditingCategory(null);
            setCategoryName("");
        }
        setIsCategoryModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this service?")) return;
        const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
        if ((await res.json()).success) fetchServices();
    };

    const openServiceModal = (service?: Service) => {
        if (service) {
            setEditingService(service);
            setServiceFormData({
                name: service.name,
                category: service.category._id,
                duration: service.duration,
                price: service.price,
                gender: service.gender,
                status: service.status,
                commissionType: "percentage",
                commissionValue: 0,
                image: service.image || ""
            });
        } else {
            setEditingService(null);
            setServiceFormData({
                name: "",
                category: categories[0]?._id || "",
                duration: 30,
                price: 0,
                gender: "unisex",
                status: "active",
                commissionType: "percentage",
                commissionValue: 0,
                image: ""
            });
        }
        setIsServiceModalOpen(true);
    };

    const closeServiceModal = () => {
        setIsServiceModalOpen(false);
        setEditingService(null);
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header Section */}
                <div className="flex flex-col mb-4 gap-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Services & Categories</h1>
                            <p className="text-sm text-gray-500">Manage your salon service catalog and categories</p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                            <PermissionGate resource="services" action="create">
                                <button
                                    onClick={() => openCategoryModal()}
                                    className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all flex justify-center items-center gap-2 shadow-sm font-semibold text-sm w-full sm:w-auto"
                                >
                                    <Tag className="w-4 h-4" />
                                    New Category
                                </button>
                                <button
                                    onClick={() => openServiceModal()}
                                    className="px-4 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-800 transition-all flex justify-center items-center gap-2 shadow-sm font-semibold text-sm w-full sm:w-auto"
                                >
                                    <Plus className="w-4 h-4" />
                                    New Service
                                </button>
                            </PermissionGate>
                        </div>
                    </div>
                    
                    {/* Tabs */}
                    <div className="flex space-x-6 border-b border-gray-200">
                        <button 
                            onClick={() => setActiveTab('services')} 
                            className={`pb-3 text-sm font-bold transition-colors border-b-2 ${activeTab === 'services' ? 'border-blue-900 text-blue-900' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        >
                            Services
                        </button>
                        <button 
                            onClick={() => setActiveTab('categories')} 
                            className={`pb-3 text-sm font-bold transition-colors border-b-2 ${activeTab === 'categories' ? 'border-blue-900 text-blue-900' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        >
                            Categories
                        </button>
                    </div>
                </div>

                {/* Main Card */}
                {activeTab === 'services' ? (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden text-black">
                    {/* Filters Bar */}
                    <div className="p-4 border-b border-gray-200 flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-50/50">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search by service name..."
                                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 transition-all text-sm"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 shadow-sm w-full sm:w-auto">
                                <Filter className="w-4 h-4 text-gray-400 shrink-0" />
                                <select
                                    className="bg-transparent border-none focus:ring-0 text-sm font-medium text-gray-700 w-full sm:w-auto text-center sm:text-left"
                                    value={selectedCategory}
                                    onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
                                >
                                    <option value="">All Categories</option>
                                    {categories.map(cat => (
                                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>
                            <button
                                onClick={() => { setSearch(""); setSelectedCategory(""); setPage(1); }}
                                className="text-gray-500 hover:text-gray-700 font-medium text-sm px-2 w-full sm:w-auto text-center"
                            >
                                Reset
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 hidden md:table">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Service</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Duration</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Gender</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {loading && services.length === 0 ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td colSpan={7} className="px-6 py-4"><div className="h-4 bg-gray-100 rounded"></div></td>
                                        </tr>
                                    ))
                                ) : services.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                                            <Scissors className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                            <p>No services found</p>
                                        </td>
                                    </tr>
                                ) : (
                                    services.map((service) => (
                                        <tr key={service._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-3">
                                                    {service.image ? (
                                                        <img src={service.image} alt={service.name} className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0" />
                                                    ) : (
                                                        <div className="p-2 bg-blue-50 rounded-lg shrink-0">
                                                            <Scissors className="w-4 h-4 text-blue-900" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span className="text-sm font-bold text-gray-900">{service.name}</span>
                                                        <div className="text-[10px] text-gray-400 font-medium uppercase">Internal ID: {service._id.slice(-6)}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-gray-50 text-gray-700 border border-gray-200">
                                                    {service.category?.name || 'Uncategorized'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                    {service.duration} min
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-bold text-gray-900">{settings.symbol}{service.price.toFixed(2)}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-xs text-gray-600 capitalize font-medium">{service.gender}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${service.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                    {service.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                <div className="relative flex justify-end dropdown-trigger">
                                                    <button
                                                        onClick={() => setActiveDropdown(activeDropdown === service._id ? null : service._id)}
                                                        className="p-2 text-gray-400 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-all"
                                                    >
                                                        <MoreVertical className="w-5 h-5" />
                                                    </button>

                                                    {activeDropdown === service._id && (
                                                        <div className="absolute right-0 mt-10 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 text-left">
                                                            <PermissionGate resource="services" action="edit">
                                                                <button
                                                                    onClick={() => {
                                                                        openServiceModal(service);
                                                                        setActiveDropdown(null);
                                                                    }}
                                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 transition-colors"
                                                                >
                                                                    <Edit className="w-4 h-4 text-blue-600" />
                                                                    Edit Details
                                                                </button>
                                                            </PermissionGate>
                                                            <div className="h-px bg-gray-100 my-1" />
                                                            <PermissionGate resource="services" action="delete">
                                                                <button
                                                                    onClick={() => {
                                                                        handleDelete(service._id);
                                                                        setActiveDropdown(null);
                                                                    }}
                                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                    Delete Service
                                                                </button>
                                                            </PermissionGate>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Mobile Card View (Services) */}
                        <div className="md:hidden flex flex-col divide-y divide-gray-100 border-t border-gray-100">
                            {loading && services.length === 0 ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <div key={i} className="p-4 animate-pulse space-y-3">
                                        <div className="h-4 bg-gray-100 rounded w-1/2"></div>
                                        <div className="h-4 bg-gray-100 rounded w-1/3"></div>
                                    </div>
                                ))
                            ) : services.length === 0 ? (
                                <div className="p-12 text-center text-gray-500">
                                    <Scissors className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                    <p>No services found</p>
                                </div>
                            ) : (
                                services.map((service) => (
                                    <div key={service._id} className="p-4 hover:bg-gray-50/50 transition-colors flex flex-col gap-3">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                                {service.image ? (
                                                    <img src={service.image} alt={service.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0" />
                                                ) : (
                                                    <div className="p-2 bg-blue-50 rounded-lg shrink-0">
                                                        <Scissors className="w-4 h-4 text-blue-900" />
                                                    </div>
                                                )}
                                                <div>
                                                    <h3 className="text-sm font-bold text-gray-900">{service.name}</h3>
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-gray-50 text-gray-700 border border-gray-200 mt-1">
                                                        {service.category?.name || 'Uncategorized'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="relative dropdown-trigger">
                                                <button onClick={() => setActiveDropdown(activeDropdown === service._id ? null : service._id)} className="p-2 -mr-2 text-gray-400 hover:text-blue-900 rounded-lg">
                                                    <MoreVertical className="w-5 h-5" />
                                                </button>
                                                {activeDropdown === service._id && (
                                                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 font-medium">
                                                        <PermissionGate resource="services" action="edit">
                                                            <button onClick={() => { openServiceModal(service); setActiveDropdown(null); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50">
                                                                <Edit className="w-4 h-4 text-blue-600" /> Edit Details
                                                            </button>
                                                        </PermissionGate>
                                                        <div className="h-px bg-gray-100 my-1" />
                                                        <PermissionGate resource="services" action="delete">
                                                            <button onClick={() => { handleDelete(service._id); setActiveDropdown(null); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                                                                <Trash2 className="w-4 h-4" /> Delete Service
                                                            </button>
                                                        </PermissionGate>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-sm pt-1 border-t border-gray-50 mt-1">
                                            <div>
                                                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">Duration</p>
                                                <p className="font-semibold text-gray-900 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-blue-400" /> {service.duration} min</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">Gender</p>
                                                <p className="font-semibold text-gray-900 capitalize">{service.gender}</p>
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-end pt-2 mt-1">
                                            <div>
                                                <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${service.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                    {service.status}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Price</p>
                                                <span className="text-lg font-black text-gray-900">{settings.symbol}{service.price.toFixed(2)}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Pagination */}
                    <div className="px-4 py-4 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="text-sm text-gray-500 font-medium text-center sm:text-left">
                            Showing <span className="text-gray-900">{services.length}</span> of <span className="text-gray-900">{pagination.total}</span> services
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => page > 1 && setPage(page - 1)}
                                disabled={page <= 1}
                                className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="flex items-center gap-1">
                                {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                                    let pageNum;
                                    if (pagination.pages <= 5) {
                                        pageNum = i + 1;
                                    } else if (pagination.page <= 3) {
                                        pageNum = i + 1;
                                    } else if (pagination.page >= pagination.pages - 2) {
                                        pageNum = pagination.pages - 4 + i;
                                    } else {
                                        pageNum = pagination.page - 2 + i;
                                    }
                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setPage(pageNum)}
                                            className={`w-8 h-8 rounded-lg text-sm font-semibold transition-all ${page === pageNum
                                                ? "bg-blue-900 text-white"
                                                : "text-gray-600 hover:bg-gray-100"
                                                }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                            </div>
                            <button
                                onClick={() => page < pagination.pages && setPage(page + 1)}
                                disabled={page >= pagination.pages}
                                className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
                ) : (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden text-black">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 hidden md:table">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category Name</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {categories.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                                            <Tag className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                            <p>No categories found</p>
                                        </td>
                                    </tr>
                                ) : (
                                    categories.map((cat) => (
                                        <tr key={cat._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-blue-50 rounded-lg text-blue-900">
                                                        <Tag className="w-4 h-4" />
                                                    </div>
                                                    <span className="text-sm font-bold text-gray-900">{cat.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${cat.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                    {cat.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                <div className="flex items-center justify-end gap-2">
                                                    <PermissionGate resource="services" action="edit">
                                                        <button 
                                                            onClick={() => openCategoryModal(cat)}
                                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </button>
                                                    </PermissionGate>
                                                    <PermissionGate resource="services" action="delete">
                                                        <button 
                                                            onClick={() => handleCategoryDelete(cat._id)}
                                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </PermissionGate>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Mobile Card View (Categories) */}
                        <div className="md:hidden flex flex-col divide-y divide-gray-100 border-t border-gray-100">
                            {categories.length === 0 ? (
                                <div className="p-12 text-center text-gray-500">
                                    <Tag className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                    <p>No categories found</p>
                                </div>
                            ) : (
                                categories.map((cat) => (
                                    <div key={cat._id} className="p-4 hover:bg-gray-50/50 transition-colors flex flex-col gap-3">
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-blue-50 rounded-lg">
                                                    <Tag className="w-4 h-4 text-blue-900" />
                                                </div>
                                                <h3 className="text-sm font-bold text-gray-900">{cat.name}</h3>
                                            </div>
                                            <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full border ${cat.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                {cat.status}
                                            </span>
                                        </div>

                                        <div className="flex justify-end gap-2 pt-3 border-t border-gray-50 mt-1">
                                            <PermissionGate resource="services" action="edit">
                                                <button onClick={() => openCategoryModal(cat)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-xs font-bold flex items-center gap-2 w-full sm:w-auto justify-center">
                                                    <Edit className="w-3.5 h-3.5" /> Edit
                                                </button>
                                            </PermissionGate>
                                            <PermissionGate resource="services" action="delete">
                                                <button onClick={() => handleCategoryDelete(cat._id)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors text-xs font-bold flex items-center gap-2 w-full sm:w-auto justify-center">
                                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                                </button>
                                            </PermissionGate>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
                )}
            </div>

            {/* Service Modal */}
            <Modal isOpen={isServiceModalOpen} onClose={closeServiceModal} title={editingService ? "Edit Service" : "Add New Service"}>
                <form onSubmit={handleServiceSubmit} className="space-y-4">
                    {/* Service Image Upload */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Service Image</label>
                        {serviceFormData.image ? (
                            <div className="relative w-28 h-28 rounded-lg border border-gray-200 overflow-hidden group">
                                <img src={serviceFormData.image} alt="Service preview" className="w-full h-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => setServiceFormData({ ...serviceFormData, image: "" })}
                                    className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 transition-opacity shadow-sm"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <FormFile
                                label=""
                                accept="image/*"
                                onFileSelect={(base64) => setServiceFormData({ ...serviceFormData, image: base64 })}
                            />
                        )}
                    </div>

                    <FormInput
                        label="Service Name"
                        required
                        value={serviceFormData.name}
                        onChange={(e) => setServiceFormData({ ...serviceFormData, name: e.target.value })}
                        placeholder="e.g. Hair Cut"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <SearchableSelect
                            label="Category"
                            required
                            value={serviceFormData.category}
                            onChange={(val) => setServiceFormData({ ...serviceFormData, category: val })}
                            placeholder="Select Category"
                            options={categories.map(cat => ({ value: cat._id, label: cat.name }))}
                        />
                        <FormInput
                            label={`Price (${settings.symbol})`}
                            type="number"
                            required
                            value={serviceFormData.price}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, price: parseFloat(e.target.value) })}
                            min="0"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormInput
                            label="Duration (min)"
                            type="number"
                            required
                            value={serviceFormData.duration}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, duration: parseInt(e.target.value) })}
                            min="0"
                        />
                        <FormSelect
                            label="Gender"
                            value={serviceFormData.gender}
                            onChange={(e: any) => setServiceFormData({ ...serviceFormData, gender: e.target.value })}
                            options={[
                                { value: "unisex", label: "Unisex" },
                                { value: "female", label: "Female" },
                                { value: "male", label: "Male" }
                            ]}
                        />
                    </div>

                    <FormSelect
                        label="Status"
                        value={serviceFormData.status}
                        onChange={(e: any) => setServiceFormData({ ...serviceFormData, status: e.target.value })}
                        options={[
                            { value: "active", label: "Active" },
                            { value: "inactive", label: "Inactive" }
                        ]}
                    />

                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6">
                        <button
                            type="button"
                            onClick={closeServiceModal}
                            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors text-center"
                        >
                            Cancel
                        </button>
                        <FormButton
                            type="submit"
                            loading={submitting}
                            className="w-full sm:w-auto"
                        >
                            {editingService ? "Update Service" : "Create Service"}
                        </FormButton>
                    </div>
                </form>
            </Modal>

            {/* Category Modal */}
            <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title={editingCategory ? "Edit Category" : "Add New Category"}>
                <form onSubmit={handleCategorySubmit}>
                    <FormInput
                        label="Category Name"
                        required
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        placeholder="e.g. Hair Treatment"
                    />
                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(false)}
                            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors text-center"
                        >
                            Cancel
                        </button>
                        <FormButton
                            type="submit"
                            loading={categorySubmitting}
                            className="w-full sm:w-auto"
                        >
                            {editingCategory ? "Update Category" : "Create Category"}
                        </FormButton>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
