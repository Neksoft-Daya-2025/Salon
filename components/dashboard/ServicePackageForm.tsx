"use client";

import { useMemo, useState } from "react";
import {
    Scissors, Package, Plus, Minus, Trash2, Gift, Sparkles, Calendar, Clock, Percent, Image as ImageIcon, X, AlertTriangle, Star
} from "lucide-react";
import FormInput, { FormTextArea, FormButton } from "@/components/dashboard/FormInput";
import SearchableSelect from "@/components/dashboard/SearchableSelect";
import { useSettings } from "@/components/providers/SettingsProvider";

export interface CatalogItem {
    _id: string;
    name: string;
    price: number;
    duration?: number;
    stock?: number;
}

export interface PackageItemDraft {
    item: string;
    itemModel: "Service" | "Product";
    name: string;
    unitPrice: number;
    quantity: number;
}

export interface ServicePackageData {
    _id: string;
    name: string;
    code?: string;
    description?: string;
    image?: string;
    category?: { _id: string; name: string } | null;
    items: PackageItemDraft[];
    regularPrice: number;
    price: number;
    validityDays: number;
    availableFrom?: string | null;
    availableUntil?: string | null;
    gender: "male" | "female" | "unisex";
    featured: boolean;
    terms?: string;
    status: "active" | "inactive";
    totalSold: number;
    totalRevenue: number;
    savings?: number;
    savingsPercent?: number;
    createdAt: string;
}

interface Props {
    initialData?: ServicePackageData | null;
    /** When true, the form creates a new package pre-filled from initialData */
    duplicate?: boolean;
    services: CatalogItem[];
    products: CatalogItem[];
    categories: { _id: string; name: string }[];
    onSuccess: (pkg: ServicePackageData) => void;
    onCancel: () => void;
}

const pad = (n: number) => n.toString().padStart(2, "0");
const toInputDate = (value?: string | null) => {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25, 30];
const VALIDITY_PRESETS = [
    { label: "No expiry", days: 0 },
    { label: "30 days", days: 30 },
    { label: "90 days", days: 90 },
    { label: "6 months", days: 180 },
    { label: "1 year", days: 365 },
];

export default function ServicePackageForm({
    initialData, duplicate = false, services, products, categories, onSuccess, onCancel
}: Props) {
    const { settings } = useSettings();
    const isEdit = !!initialData && !duplicate;

    const [form, setForm] = useState({
        name: initialData ? (duplicate ? `${initialData.name} (Copy)` : initialData.name) : "",
        code: initialData && !duplicate ? initialData.code || "" : "",
        description: initialData?.description || "",
        image: initialData?.image || "",
        category: initialData?.category?._id || "",
        price: initialData?.price ?? 0,
        validityDays: initialData?.validityDays ?? 0,
        availableFrom: toInputDate(initialData?.availableFrom),
        availableUntil: toInputDate(initialData?.availableUntil),
        gender: initialData?.gender || "unisex",
        featured: initialData?.featured ?? false,
        terms: initialData?.terms || "",
        status: initialData?.status || "active",
    });

    const [items, setItems] = useState<PackageItemDraft[]>(
        (initialData?.items || []).map(i => ({
            item: typeof i.item === "string" ? i.item : (i.item as any)?._id || String(i.item),
            itemModel: i.itemModel,
            name: i.name,
            unitPrice: (i.itemModel === "Service" ? services : products)
                .find(c => c._id === (typeof i.item === "string" ? i.item : String(i.item)))?.price ?? i.unitPrice,
            quantity: i.quantity,
        }))
    );
    const [pickerType, setPickerType] = useState<"Service" | "Product">("Service");
    const [priceTouched, setPriceTouched] = useState(isEdit || duplicate);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const update = (field: keyof typeof form, value: any) => setForm(prev => ({ ...prev, [field]: value }));

    const regularPrice = useMemo(
        () => Math.round(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100,
        [items]
    );
    const price = Number(form.price) || 0;
    const savings = Math.max(0, regularPrice - price);
    const savingsPercent = regularPrice > 0 ? Math.round((savings / regularPrice) * 100) : 0;
    const totalDuration = items.reduce((sum, i) => {
        if (i.itemModel !== "Service") return sum;
        const svc = services.find(s => s._id === i.item);
        return sum + (svc?.duration || 0) * i.quantity;
    }, 0);

    const syncPrice = (nextItems: PackageItemDraft[]) => {
        if (priceTouched) return;
        const next = Math.round(nextItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0) * 100) / 100;
        setForm(prev => ({ ...prev, price: next }));
    };

    const addItem = (id: string) => {
        if (!id) return;
        const source = pickerType === "Service" ? services : products;
        const found = source.find(s => s._id === id);
        if (!found) return;
        setItems(prev => {
            const existing = prev.find(i => i.item === id && i.itemModel === pickerType);
            const next = existing
                ? prev.map(i => (i === existing ? { ...i, quantity: i.quantity + 1 } : i))
                : [...prev, { item: id, itemModel: pickerType, name: found.name, unitPrice: found.price, quantity: 1 }];
            syncPrice(next);
            return next;
        });
    };

    const changeQty = (index: number, delta: number) => {
        setItems(prev => {
            const next = prev.map((i, idx) => (idx === index ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
            syncPrice(next);
            return next;
        });
    };

    const removeItem = (index: number) => {
        setItems(prev => {
            const next = prev.filter((_, idx) => idx !== index);
            syncPrice(next);
            return next;
        });
    };

    const applyDiscount = (percent: number) => {
        setPriceTouched(true);
        update("price", Math.round(regularPrice * (1 - percent / 100) * 100) / 100);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!form.name.trim()) return setError("Package name is required");
        if (items.length === 0) return setError("Add at least one service or product to the package");
        if (price < 0) return setError("Price cannot be negative");
        if (form.availableFrom && form.availableUntil && form.availableFrom > form.availableUntil) {
            return setError("'Available from' must be before 'Available until'");
        }

        setSubmitting(true);
        try {
            const payload = {
                ...form,
                price,
                validityDays: Number(form.validityDays) || 0,
                items: items.map(i => ({ item: i.item, itemModel: i.itemModel, quantity: i.quantity })),
            };
            const res = await fetch(isEdit ? `/api/service-packages/${initialData!._id}` : "/api/service-packages", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) onSuccess(data.data);
            else setError(data.error || "Failed to save package");
        } catch (err) {
            console.error(err);
            setError("An unexpected error occurred");
        } finally {
            setSubmitting(false);
        }
    };

    const pickerOptions = (pickerType === "Service" ? services : products).map(s => ({
        value: s._id,
        label: `${s.name} — ${settings.symbol}${s.price}${pickerType === "Product" && s.stock !== undefined ? ` (stock: ${s.stock})` : ""}`,
    }));

    return (
        <form onSubmit={handleSubmit} className="text-black" id="service-package-form">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Left column */}
                <div className="lg:col-span-3 space-y-5">
                    <section>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Package Details</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4">
                            <div className="sm:col-span-2">
                                <FormInput
                                    id="package-name"
                                    label="Package Name"
                                    required
                                    placeholder="e.g. Bridal Glow Package"
                                    value={form.name}
                                    onChange={e => update("name", e.target.value)}
                                    className="rounded-[5px]"
                                />
                            </div>
                            <FormInput
                                id="package-code"
                                label="Code / SKU"
                                placeholder="BRIDAL-01"
                                value={form.code}
                                onChange={e => update("code", e.target.value.toUpperCase())}
                                className="rounded-[5px]"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                            <div className="mb-4">
                                <SearchableSelect
                                    label="Category"
                                    placeholder="No category"
                                    value={form.category}
                                    onChange={val => update("category", val)}
                                    options={[{ value: "", label: "No category" }, ...categories.map(c => ({ value: c._id, label: c.name }))]}
                                    className="rounded-[5px]"
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Target Gender</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {(["unisex", "female", "male"] as const).map(g => (
                                        <button
                                            key={g}
                                            type="button"
                                            id={`package-gender-${g}`}
                                            onClick={() => update("gender", g)}
                                            className={`py-2 rounded-[5px] text-xs font-semibold capitalize border transition-all ${form.gender === g ? "bg-blue-900 text-white border-blue-900 shadow-xs" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}
                                        >
                                            {g}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <FormTextArea
                            id="package-description"
                            label="Description"
                            rows={2}
                            placeholder="What makes this package special?"
                            value={form.description}
                            onChange={e => update("description", e.target.value)}
                            className="rounded-[5px]"
                        />
                    </section>

                    {/* Items builder */}
                    <section className="rounded-[5px] border border-gray-200 bg-gray-50/60 p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Included items <span className="text-red-500">*</span></h4>
                            <div className="inline-flex rounded-[5px] bg-white border border-gray-200 p-0.5">
                                {(["Service", "Product"] as const).map(t => (
                                    <button
                                        key={t}
                                        type="button"
                                        id={`package-picker-${t.toLowerCase()}`}
                                        onClick={() => setPickerType(t)}
                                        className={`px-3 py-1 text-xs font-semibold rounded-[5px] flex items-center gap-1.5 transition-all ${pickerType === t ? "bg-blue-900 text-white shadow-xs" : "text-gray-500 hover:text-gray-800"}`}
                                    >
                                        {t === "Service" ? <Scissors className="w-3 h-3" /> : <Package className="w-3 h-3" />}
                                        {t}s
                                    </button>
                                ))}
                            </div>
                        </div>
                        <SearchableSelect
                            placeholder={`Search & add a ${pickerType.toLowerCase()}...`}
                            value=""
                            onChange={addItem}
                            options={pickerOptions}
                            className="rounded-[5px]"
                        />

                        <div className="mt-3 space-y-2">
                            {items.length === 0 ? (
                                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-[5px] bg-white">
                                    <Gift className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                                    <p className="text-sm text-gray-500 font-semibold">No items added yet</p>
                                    <p className="text-xs text-gray-400">Select services and products above to build this bundle</p>
                                </div>
                            ) : (
                                items.map((i, idx) => (
                                    <div key={`${i.itemModel}:${i.item}`} className="flex items-center gap-3 bg-white border border-gray-200 rounded-[5px] p-2.5 shadow-xs">
                                        <div className={`w-8 h-8 rounded-[5px] flex items-center justify-center shrink-0 ${i.itemModel === "Service" ? "bg-purple-100" : "bg-green-100"}`}>
                                            {i.itemModel === "Service"
                                                ? <Scissors className="w-4 h-4 text-purple-600" />
                                                : <Package className="w-4 h-4 text-green-600" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-gray-900 truncate">{i.name}</p>
                                            <p className="text-[11px] text-gray-500">{settings.symbol}{i.unitPrice.toFixed(2)} each · {i.itemModel}</p>
                                        </div>
                                        <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-[5px]">
                                            <button type="button" onClick={() => changeQty(idx, -1)} className="p-1.5 text-gray-500 hover:text-gray-900" aria-label="Decrease quantity"><Minus className="w-3 h-3" /></button>
                                            <span className="text-xs font-bold w-5 text-center">{i.quantity}</span>
                                            <button type="button" onClick={() => changeQty(idx, 1)} className="p-1.5 text-gray-500 hover:text-gray-900" aria-label="Increase quantity"><Plus className="w-3 h-3" /></button>
                                        </div>
                                        <span className="text-sm font-bold text-gray-900 w-20 text-right">{settings.symbol}{(i.unitPrice * i.quantity).toFixed(2)}</span>
                                        <button type="button" onClick={() => removeItem(idx)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors" aria-label="Remove item">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                        {items.length > 0 && (
                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200 text-xs text-gray-500">
                                <span className="flex items-center gap-3">
                                    <span>{items.reduce((s, i) => s + i.quantity, 0)} units</span>
                                    {totalDuration > 0 && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{totalDuration} min total</span>}
                                </span>
                                <span>Regular value: <b className="text-gray-900">{settings.symbol}{regularPrice.toFixed(2)}</b></span>
                            </div>
                        )}
                    </section>

                    <FormTextArea
                        id="package-terms"
                        label="Terms & Conditions"
                        rows={2}
                        placeholder="e.g. Non-refundable. Sessions must be booked in advance."
                        value={form.terms}
                        onChange={e => update("terms", e.target.value)}
                        className="rounded-[5px]"
                    />
                </div>

                {/* Right column */}
                <div className="lg:col-span-2 space-y-5">
                    {/* Pricing card */}
                    <section className="rounded-[5px] bg-gradient-to-br from-blue-900 via-indigo-800 to-purple-800 text-white p-5 shadow-sm relative overflow-hidden">
                        <div className="relative">
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white/70">Pricing & Discount</h4>
                                {savingsPercent > 0 && (
                                    <span className="text-[11px] font-black bg-amber-400 text-amber-950 px-2 py-0.5 rounded-[5px]">SAVE {savingsPercent}%</span>
                                )}
                            </div>
                            <div className="flex justify-between text-sm text-white/70 mb-2">
                                <span>Regular value</span>
                                <span className={savings > 0 ? "line-through" : ""}>{settings.symbol}{regularPrice.toFixed(2)}</span>
                            </div>
                            <label htmlFor="package-price" className="block text-xs font-semibold text-white/80 mb-1.5">Package price <span className="text-amber-300">*</span></label>
                            <div className="flex items-center bg-white/10 border border-white/20 rounded-[5px] px-3 focus-within:ring-2 focus-within:ring-amber-300">
                                <span className="text-lg font-bold text-white/70">{settings.symbol}</span>
                                <input
                                    id="package-price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.price}
                                    onChange={e => { setPriceTouched(true); update("price", e.target.value); }}
                                    className="w-full bg-transparent py-2 px-2 text-2xl font-black text-white outline-none placeholder:text-white/40"
                                />
                            </div>
                            <div className="mt-3">
                                <p className="text-[11px] text-white/60 mb-1.5 flex items-center gap-1"><Percent className="w-3 h-3" /> Quick discount</p>
                                <div className="grid grid-cols-6 gap-1">
                                    {QUICK_DISCOUNTS.map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            disabled={regularPrice === 0}
                                            onClick={() => applyDiscount(p)}
                                            className={`py-1 text-[11px] font-bold rounded-[5px] border transition-all disabled:opacity-40 ${savingsPercent === p ? "bg-amber-400 text-amber-950 border-amber-400" : "bg-white/5 border-white/20 hover:bg-white/15"}`}
                                        >
                                            {p}%
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-white/15 flex justify-between items-center">
                                <span className="text-sm text-white/80">Customer saves</span>
                                <span className="text-lg font-black text-amber-300">{settings.symbol}{savings.toFixed(2)}</span>
                            </div>
                            {price > regularPrice && regularPrice > 0 && (
                                <p className="mt-2 text-[11px] flex items-center gap-1 text-amber-200">
                                    <AlertTriangle className="w-3 h-3" /> Price is higher than the items' regular value
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Validity & availability */}
                    <section className="rounded-[5px] border border-gray-200 p-4 bg-white shadow-xs">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Validity & availability</h4>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Validity after purchase</label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                            {VALIDITY_PRESETS.map(v => (
                                <button
                                    key={v.days}
                                    type="button"
                                    onClick={() => update("validityDays", v.days)}
                                    className={`px-2.5 py-1 rounded-[5px] text-[11px] font-semibold border transition-all ${Number(form.validityDays) === v.days ? "bg-blue-900 text-white border-blue-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}
                                >
                                    {v.label}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 mb-4">
                            <input
                                id="package-validity"
                                type="number"
                                min="0"
                                value={form.validityDays}
                                onChange={e => update("validityDays", e.target.value)}
                                className="w-24 px-3 py-1.5 border border-gray-300 rounded-[5px] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-500">days (0 = never expires)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="package-from" className="block text-xs font-medium text-gray-600 mb-1">Sell from</label>
                                <input id="package-from" type="date" value={form.availableFrom} onChange={e => update("availableFrom", e.target.value)}
                                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-[5px] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            <div>
                                <label htmlFor="package-until" className="block text-xs font-medium text-gray-600 mb-1">Sell until</label>
                                <input id="package-until" type="date" value={form.availableUntil} onChange={e => update("availableUntil", e.target.value)}
                                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-[5px] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-2">Leave blank to sell indefinitely.</p>
                    </section>

                    {/* Settings */}
                    <section className="rounded-[5px] border border-gray-200 p-4 space-y-3 bg-white shadow-xs">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Settings</h4>
                        <label className="flex items-center justify-between cursor-pointer">
                            <span className="flex items-center gap-2 text-sm text-gray-700"><Sparkles className="w-4 h-4 text-green-600" /> Active (sellable in POS)</span>
                            <input id="package-status" type="checkbox" className="sr-only peer" checked={form.status === "active"} onChange={e => update("status", e.target.checked ? "active" : "inactive")} />
                            <span className="w-10 h-5 bg-gray-200 rounded-[5px] relative transition-colors peer-checked:bg-green-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-[4px] after:shadow after:transition-transform peer-checked:after:translate-x-5" />
                        </label>
                        <label className="flex items-center justify-between cursor-pointer">
                            <span className="flex items-center gap-2 text-sm text-gray-700"><Star className="w-4 h-4 text-amber-500" /> Featured (highlighted)</span>
                            <input id="package-featured" type="checkbox" className="sr-only peer" checked={form.featured} onChange={e => update("featured", e.target.checked)} />
                            <span className="w-10 h-5 bg-gray-200 rounded-[5px] relative transition-colors peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-[4px] after:shadow after:transition-transform peer-checked:after:translate-x-5" />
                        </label>
                    </section>

                    {/* Image */}
                    <section className="rounded-[5px] border border-gray-200 p-4 bg-white shadow-xs">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> Cover Image</h4>
                        {form.image ? (
                            <div className="relative group">
                                <img src={form.image} alt="Package cover" className="w-full h-32 object-cover rounded-[5px] border border-gray-200" />
                                <button type="button" onClick={() => update("image", "")} className="absolute top-2 right-2 p-1 bg-white/90 rounded-[5px] shadow text-gray-600 hover:text-red-600" aria-label="Remove image">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <label htmlFor="package-image" className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-gray-200 rounded-[5px] cursor-pointer hover:border-blue-300 hover:bg-blue-50/40 transition-colors">
                                <ImageIcon className="w-6 h-6 text-gray-300 mb-1" />
                                <span className="text-xs text-gray-500">Click to upload cover image</span>
                                <input
                                    id="package-image"
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={e => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        if (file.size > 2 * 1024 * 1024) { setError("Image must be under 2MB"); return; }
                                        const reader = new FileReader();
                                        reader.onloadend = () => update("image", reader.result as string);
                                        reader.readAsDataURL(file);
                                    }}
                                />
                            </label>
                        )}
                    </section>
                </div>
            </div>

            {error && (
                <div className="mt-5 p-3 rounded-[5px] bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
                </div>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-gray-100">
                <FormButton type="button" variant="secondary" onClick={onCancel} className="rounded-[5px]">Cancel</FormButton>
                <FormButton type="submit" loading={submitting} icon={<Gift className="w-4 h-4" />} className="rounded-[5px]">
                    {isEdit ? "Save Changes" : "Create Package"}
                </FormButton>
            </div>
        </form>
    );
}
