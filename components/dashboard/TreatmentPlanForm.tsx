
"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Calendar, DollarSign, X } from "lucide-react";
import FormInput, { FormButton } from "./FormInput";
import SearchableSelect from "./SearchableSelect";
import MultiSearchableSelect from "./MultiSearchableSelect";
import { useSettings } from "../providers/SettingsProvider";

interface Session {
    date: string;
    price: number;
    staff: string[];
}

interface TreatmentPlanFormProps {
    initialData?: any;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function TreatmentPlanForm({ initialData, onSuccess, onCancel }: TreatmentPlanFormProps) {
    const { settings } = useSettings();
    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<{ value: string; label: string }[]>([]);
    const [staffList, setStaffList] = useState<{ value: string; label: string }[]>([]);
    
    const [formData, setFormData] = useState({
        customer: initialData?.customer?._id || "",
        name: initialData?.name || "",
        description: initialData?.description || "",
        sessions: initialData?.sessions?.map((s: any) => ({
            date: new Date(s.date).toISOString().split('T')[0],
            price: s.price,
            staff: s.staff || []
        })) || [{ date: new Date().toISOString().split('T')[0], price: 0, staff: [] }],
        totalPrice: initialData?.totalPrice || 0
    });

    useEffect(() => {
        fetchCustomers();
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const res = await fetch("/api/staff?limit=1000");
            const data = await res.json();
            if (data.success) {
                setStaffList(data.data.map((s: any) => ({
                    value: s._id,
                    label: s.name
                })));
            }
        } catch (error) {
            console.error("Failed to fetch staff:", error);
        }
    };

    const fetchCustomers = async () => {
        try {
            const res = await fetch("/api/customers?limit=1000");
            const data = await res.json();
            if (data.success) {
                setCustomers(data.data.map((c: any) => ({
                    value: c._id,
                    label: `${c.name} (${c.phone || 'No phone'})`
                })));
            }
        } catch (error) {
            console.error("Failed to fetch customers:", error);
        }
    };

    const handleAddSession = () => {
        setFormData({
            ...formData,
            sessions: [...formData.sessions, { date: new Date().toISOString().split('T')[0], price: 0, staff: [] }]
        });
    };

    const handleRemoveSession = (index: number) => {
        const newSessions = formData.sessions.filter((_: Session, i: number) => i !== index);
        setFormData({
            ...formData,
            sessions: newSessions,
            totalPrice: newSessions.reduce((sum: number, s: Session) => sum + Number(s.price), 0)
        });
    };

    const handleSessionChange = (index: number, field: keyof Session, value: any) => {
        const newSessions = [...formData.sessions];
        newSessions[index] = { ...newSessions[index], [field]: value };
        
        setFormData({
            ...formData,
            sessions: newSessions,
            totalPrice: newSessions.reduce((sum: number, s: Session) => sum + Number(s.price), 0)
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const url = initialData ? `/api/treatment-plans/${initialData._id}` : "/api/treatment-plans";
            const method = initialData ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (data.success) {
                onSuccess();
            } else {
                alert(data.error || "Something went wrong");
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Failed to save treatment plan");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SearchableSelect
                    label="Select Customer"
                    value={formData.customer}
                    onChange={(val) => setFormData({ ...formData, customer: val })}
                    options={customers}
                    required
                    placeholder="Search customer..."
                />
                <FormInput
                    label="Plan Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="e.g. Full Body Laser Treatment"
                />
            </div>

            <FormInput
                label="Description (Optional)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Details about the treatment..."
            />

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-700">Treatment Sessions</h3>
                    <button
                        type="button"
                        onClick={handleAddSession}
                        className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium"
                    >
                        <Plus className="w-3 h-3" /> Add Session
                    </button>
                </div>

                <div className="space-y-3">
                    {formData.sessions.map((session: Session, index: number) => (
                        <div key={index} className="flex flex-col xl:flex-row items-end gap-3 p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                            <div className="flex-1 w-full">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Session {index + 1} Date</label>
                                <div className="relative">
                                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input
                                        type="date"
                                        value={session.date}
                                        onChange={(e) => handleSessionChange(index, 'date', e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-black min-h-[42px]"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="w-full xl:w-40">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Price</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">{settings.symbol}</span>
                                    <input
                                        type="number"
                                        value={session.price}
                                        onChange={(e) => handleSessionChange(index, 'price', e.target.value)}
                                        className="w-full pl-8 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-black min-h-[42px]"
                                        placeholder="0.00"
                                        required
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 w-full min-w-[200px]">
                                <MultiSearchableSelect
                                    label={`Session ${index + 1} Staff`}
                                    value={session.staff}
                                    onChange={(val) => handleSessionChange(index, 'staff', val)}
                                    options={staffList}
                                    placeholder="Assign staff..."
                                    className="!mb-0"
                                />
                            </div>
                            {formData.sessions.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => handleRemoveSession(index)}
                                    className="p-2.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100 mb-[1px]"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex justify-between items-center">
                <div>
                    <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">Total Plan Price</p>
                    <p className="text-2xl font-black text-blue-900">{settings.symbol}{formData.totalPrice.toFixed(2)}</p>
                </div>
                {!initialData && (
                    <div className="text-right">
                        <p className="text-[10px] text-blue-500 font-medium italic">* An invoice will be generated automatically</p>
                    </div>
                )}
            </div>

            <div className="flex gap-3 pt-4">
                <FormButton
                    type="button"
                    variant="secondary"
                    onClick={onCancel}
                    className="flex-1"
                >
                    Cancel
                </FormButton>
                <FormButton
                    type="submit"
                    loading={loading}
                    className="flex-1 bg-blue-900 hover:bg-blue-800 text-white"
                >
                    {initialData ? "Update Plan" : "Create Treatment Plan"}
                </FormButton>
            </div>
        </form>
    );
}
