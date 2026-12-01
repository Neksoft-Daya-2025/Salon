'use client';
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Calendar, Clock, User, Scissors, Check, ChevronRight, ChevronLeft, Phone, Mail, MessageSquare, ArrowRight, CheckCircle2, AlertCircle, Loader2, Search, Sparkles, ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/store/Navbar';
import CategoryScroller from '@/components/store/CategoryScroller';
import Footer from '@/components/store/Footer';
import { CartProvider } from '@/context/CartContext';
import CartDrawer from '@/components/store/CartDrawer';
import Image from 'next/image';
import { useSettings } from '@/components/providers/SettingsProvider';

interface ServiceCategory { _id: string; name: string; }
interface Service { _id: string; name: string; price: number; duration: number; gender: string; image?: string; category?: { name: string }; }
interface StaffMember { _id: string; name: string; designation?: string; skills: string[]; }
interface TimeSlot { _id: string; startTime: string; endTime: string; isAvailable: boolean; slotDuration: number; }

const STEPS = [
    { id: 1, label: 'Services', icon: Scissors },
    { id: 2, label: 'Specialist', icon: User },
    { id: 3, label: 'Date & Time', icon: Calendar },
    { id: 4, label: 'Your Details', icon: Phone },
];

function formatTime(t: string) {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

function getDaysFromToday(count: number) {
    const days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    for (let i = 0; i < count; i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        days.push({ date: d.toISOString().split('T')[0], dayName: dayNames[d.getDay()], dayNum: d.getDate(), month: monthNames[d.getMonth()], isToday: i === 0 });
    }
    return days;
}

function BookingForm() {
    const searchParams = useSearchParams();
    const serviceIdParam = searchParams.get('serviceId');
    const { settings } = useSettings();
    const symbol = settings?.symbol || '$';

    const [step, setStep] = useState(1);
    const [services, setServices] = useState<Service[]>([]);
    const [categories, setCategories] = useState<ServiceCategory[]>([]);
    const [staffList, setStaffList] = useState<StaffMember[]>([]);
    const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
    const [selectedServices, setSelectedServices] = useState<Service[]>([]);
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
    const [activeCategory, setActiveCategory] = useState('all');
    const [serviceSearch, setServiceSearch] = useState('');
    const [details, setDetails] = useState({ name: '', phone: '', email: '', notes: '' });
    const [loadingServices, setLoadingServices] = useState(true);
    const [loadingStaff, setLoadingStaff] = useState(false);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState<any>(null);
    const [taxRate, setTaxRate] = useState(0);
    const days = getDaysFromToday(7);

    useEffect(() => {
        setLoadingServices(true);
        fetch('/api/public/services')
            .then(r => r.json())
            .then(d => {
                if (d.success) {
                    setServices(d.data);
                    setCategories(d.categories || []);

                    // Auto-select service if param is present
                    if (serviceIdParam && d.data.length > 0) {
                        const svcToSelect = d.data.find((s: Service) => s._id === serviceIdParam);
                        if (svcToSelect) {
                            setSelectedServices([svcToSelect]);
                        }
                    }
                }
            })
            .finally(() => setLoadingServices(false));

        // Fetch tax rate from settings
        fetch('/api/settings')
            .then(r => r.json())
            .then(d => { if (d.success && d.data?.taxRate) setTaxRate(d.data.taxRate); })
            .catch(() => {});
    }, [serviceIdParam]);

    useEffect(() => {
        if (step === 2) {
            setLoadingStaff(true);
            fetch('/api/public/staff').then(r => r.json()).then(d => { if (d.success) setStaffList(d.data); }).finally(() => setLoadingStaff(false));
        }
    }, [step]);

    useEffect(() => {
        if (step === 3 && selectedStaff && selectedDate) {
            setLoadingSlots(true); setTimeSlots([]); setSelectedSlot(null);
            fetch(`/api/public/slots?staffId=${selectedStaff._id}&date=${selectedDate}`).then(r => r.json()).then(d => { if (d.success) setTimeSlots(d.data); }).finally(() => setLoadingSlots(false));
        }
    }, [step, selectedStaff, selectedDate]);

    const pageTitle = settings.bookingPageTitle || 'Reserve Your Experience';
    const pageSubtitle = settings.bookingPageSubtitle || 'Select services, pick a specialist, and choose your time';

    const subtotal = selectedServices.reduce((s, v) => s + v.price, 0);
    const totalDuration = selectedServices.reduce((s, v) => s + v.duration, 0);
    const taxAmount = subtotal * (taxRate / 100);
    const totalPrice = subtotal + taxAmount;
    
    const toggleService = (svc: Service) => {
        setSelectedServices(prev => {
            const exists = prev.find(s => s._id === svc._id);
            if (exists) return prev.filter(s => s._id !== svc._id);
            return [...prev, svc];
        });
    };
    
    const filteredServices = services.filter(s => (activeCategory === 'all' || s.category?.name === activeCategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase()));
    
    const canGoNext = () => {
        if (step === 1) return selectedServices.length > 0;
        if (step === 2) return !!selectedStaff;
        if (step === 3) return !!selectedDate && !!selectedSlot;
        if (step === 4) return !!(details.name.trim() && details.phone.trim());
        return false;
    };
    
    const resetBooking = () => {
        setStep(1); setSelectedServices([]); setSelectedStaff(null); setSelectedDate(''); setSelectedSlot(null);
        setDetails({ name:'', phone:'', email:'', notes:'' }); setSuccess(null); setError('');
    };

    const handleSubmit = async () => {
        setSubmitting(true); setError('');
        try {
            const res = await fetch('/api/public/book', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerName: details.name,
                    customerPhone: details.phone,
                    customerEmail: details.email,
                    staffId: selectedStaff?._id,
                    serviceIds: selectedServices.map(s => s._id),
                    date: selectedDate,
                    startTime: selectedSlot?.startTime,
                    notes: details.notes
                })
            });
            const data = await res.json();
            if (data.success) {
                setSuccess(data); setStep(5);
            } else {
                setError(data.error || 'Failed to book');
            }
        } catch {
            setError('Something went wrong. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <div className="pt-14 pb-16 relative overflow-hidden bg-cover bg-center bg-no-repeat" style={{ backgroundImage: "url('/hero/hero-opt.jpg'), url('/hero/hero.jpg')" }}>
                <div className="absolute inset-0 z-0 bg-slate-900/60 backdrop-blur-[2px]" />
                <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
                    <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold mb-4">
                        <Link href="/" className="hover:text-white transition-colors">Home</Link>
                        <ChevronRight className="w-3.5 h-3.5" />
                        <span className="text-white">Book Appointment</span>
                    </div>
                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shrink-0 shadow-xl">
                            <Calendar className="w-7 h-7 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-md">{pageTitle}</h1>
                            <p className="text-indigo-100 text-sm font-medium mt-1">{pageSubtitle}</p>
                        </div>
                    </div>
                </div>
            </div>

            {step < 5 && (
                <div className="bg-white/90 backdrop-blur-xl border-b border-slate-200 sticky top-0 z-30 shadow-sm">
                    <div className="max-w-7xl mx-auto px-4 sm:px-8">
                        <div className="flex items-center">
                            {STEPS.map((s, idx) => {
                                const isActive = step === s.id;
                                const isDone = step > s.id;
                                return (
                                    <React.Fragment key={s.id}>
                                        <button onClick={() => { if (isDone) setStep(s.id); }} className={`flex items-center gap-2 py-4 text-xs font-bold transition-all shrink-0 ${isActive ? 'text-indigo-900' : isDone ? 'text-emerald-600 cursor-pointer hover:text-emerald-700' : 'text-slate-400 cursor-default'}`}>
                                            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-colors ${isActive ? 'bg-indigo-900 text-white shadow-md shadow-indigo-900/20' : isDone ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>
                                                {isDone ? <Check className="w-3.5 h-3.5" /> : s.id}
                                            </span>
                                            <span className="hidden sm:inline whitespace-nowrap">{s.label}</span>
                                        </button>
                                        {idx < STEPS.length - 1 && (
                                            <div className={`flex-1 h-0.5 mx-3 rounded-full ${step > s.id ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-8 py-10 space-y-8">
                {step === 1 && (
                    <div className="space-y-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-2xl font-extrabold text-slate-900">Choose Your Services</h2>
                                <p className="text-slate-500 text-sm mt-1">Select one or more services for your visit</p>
                            </div>
                            {selectedServices.length > 0 && (
                                <div className="text-right shrink-0">
                                    <div className="text-xs text-slate-500 font-medium">{selectedServices.length} selected</div>
                                    <div className="text-xl font-black text-indigo-600">{symbol}{totalPrice.toFixed(2)}</div>
                                </div>
                            )}
                        </div>

                        {/* Search Bar */}
                        <div className="relative max-w-xl">
                            <div className="relative flex items-center shadow-sm hover:shadow-md transition-shadow rounded-2xl overflow-hidden border border-slate-200 focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-600/20 bg-white">
                                <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                                <input
                                    type="text"
                                    value={serviceSearch}
                                    onChange={e => setServiceSearch(e.target.value)}
                                    placeholder="Search services for appointment..."
                                    className="w-full pl-3 pr-10 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                                />
                                {serviceSearch && (
                                    <button
                                        onClick={() => setServiceSearch('')}
                                        className="absolute right-3 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>

                        <CategoryScroller
                            categories={['all', ...categories.map(cat => cat.name)]}
                            selectedCategory={activeCategory}
                            onSelect={setActiveCategory}
                        />

                        {loadingServices ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {[...Array(6)].map((_, i) => <div key={i} className="h-52 rounded-2xl bg-slate-200 animate-pulse" />)}
                            </div>
                        ) : filteredServices.length === 0 ? (
                            <div className="text-center py-20 text-slate-400 bg-white rounded-3xl border border-slate-200 border-dashed">
                                <Scissors className="w-12 h-12 mx-auto mb-4 opacity-30" />
                                <p className="font-bold text-slate-500">No services found</p>
                                <p className="text-sm mt-1">Try adjusting your search or category filter</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {filteredServices.map(svc => {
                                    const isSel = !!selectedServices.find(s => s._id === svc._id);
                                    const categoryName = typeof svc.category === 'object' ? svc.category?.name : svc.category || 'Treatment';
                                    return (
                                        <button
                                            key={svc._id}
                                            onClick={() => toggleService(svc)}
                                            className={`text-left w-full rounded-2xl border transition-all duration-300 relative group overflow-hidden flex flex-col justify-between ${
                                                isSel
                                                    ? 'border-indigo-600 shadow-lg shadow-indigo-900/10 ring-2 ring-indigo-600/20'
                                                    : 'border-slate-200 bg-white hover:border-indigo-900/40 hover:shadow-xl'
                                            }`}
                                        >
                                            {/* Selected checkmark */}
                                            {isSel && (
                                                <span className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center shadow-md">
                                                    <Check className="w-3 h-3 text-white" />
                                                </span>
                                            )}

                                            {/* Image */}
                                            <div className="relative h-28 bg-slate-100 overflow-hidden shrink-0">
                                                {svc.image ? (
                                                    <img
                                                        src={svc.image}
                                                        alt={svc.name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-3xl bg-indigo-50">
                                                        ✨
                                                    </div>
                                                )}
                                                {/* Category badge */}
                                                <div className="absolute top-2 left-2 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase text-indigo-900 border border-slate-200 shadow-sm">
                                                    {categoryName}
                                                </div>
                                                {/* Duration badge */}
                                                <div className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] font-semibold text-slate-900 flex items-center gap-1 shadow-sm">
                                                    <Clock className="w-2.5 h-2.5 text-indigo-900" />
                                                    <span>{svc.duration}m</span>
                                                </div>
                                                {/* Selection overlay tint */}
                                                {isSel && <div className="absolute inset-0 bg-indigo-600/10" />}
                                            </div>

                                            {/* Body */}
                                            <div className="p-3">
                                                <h3 className={`text-xs font-bold leading-tight line-clamp-2 transition-colors ${
                                                    isSel ? 'text-indigo-900' : 'text-slate-900 group-hover:text-indigo-900'
                                                }`}>
                                                    {svc.name}
                                                </h3>
                                            </div>

                                            {/* Footer */}
                                            <div className={`px-3 pb-3 pt-0 flex items-center justify-between border-t mt-1 ${
                                                isSel ? 'border-indigo-200' : 'border-slate-100'
                                            }`}>
                                                <div>
                                                    <span className="text-[9px] text-slate-400 block font-medium">From</span>
                                                    <span className={`text-sm font-extrabold ${
                                                        isSel ? 'text-indigo-600' : 'text-indigo-900'
                                                    }`}>{symbol}{svc.price}</span>
                                                </div>
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                                                    isSel
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                                                }`}>
                                                    {isSel
                                                        ? <Check className="w-3 h-3" />
                                                        : <span className="text-[10px] font-black">+</span>
                                                    }
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {selectedServices.length > 0 && (
                            <div className="rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl border border-white/20 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)' }}>
                                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                                
                                <div className="relative z-10 w-full sm:w-auto flex-1">
                                    <div className="flex items-center gap-2 text-xs text-indigo-200 font-bold mb-1">
                                        <Sparkles className="w-3.5 h-3.5" /> Selected Services
                                    </div>
                                    <div className="text-base font-extrabold text-white line-clamp-1">
                                        {selectedServices.map(s => s.name).join(', ')}
                                    </div>
                                    <div className="text-sm text-indigo-200 mt-1.5 font-medium">
                                        {totalDuration} min <span className="mx-2 opacity-50">•</span> <span className="text-white font-bold">{symbol}{totalPrice.toFixed(2)}</span>
                                    </div>
                                </div>
                                
                                <button onClick={() => setStep(2)} className="relative z-10 w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-white text-indigo-900 font-extrabold rounded-xl text-sm hover:bg-indigo-50 transition-all shadow-lg hover:-translate-y-0.5 shrink-0">
                                    Select Specialist <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900">Choose Your Specialist</h2>
                            <p className="text-slate-500 text-sm mt-1">Pick the expert who will serve you</p>
                        </div>
                        {loadingStaff ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {[...Array(4)].map((_, i) => <div key={i} className="h-52 rounded-2xl bg-slate-200 animate-pulse" />)}
                            </div>
                        ) : staffList.length === 0 ? (
                            <div className="text-center py-20 text-slate-400 bg-white rounded-3xl border border-slate-200 border-dashed">
                                <User className="w-12 h-12 mx-auto mb-4 opacity-30" />
                                <p className="font-bold text-slate-500">No specialists available</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {staffList.map(staff => {
                                    const isSel = selectedStaff?._id === staff._id;
                                    return (
                                        <button
                                            key={staff._id}
                                            onClick={() => setSelectedStaff(staff)}
                                            className={`text-left w-full rounded-2xl border transition-all duration-300 relative group overflow-hidden flex flex-col justify-between ${
                                                isSel
                                                    ? 'border-indigo-600 shadow-lg shadow-indigo-900/10 ring-2 ring-indigo-600/20'
                                                    : 'border-slate-200 bg-white hover:border-indigo-900/40 hover:shadow-xl'
                                            }`}
                                        >
                                            {/* Selected checkmark */}
                                            {isSel && (
                                                <span className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center shadow-md">
                                                    <Check className="w-3 h-3 text-white" />
                                                </span>
                                            )}

                                            {/* Avatar image area */}
                                            <div className={`relative h-28 overflow-hidden shrink-0 flex items-center justify-center ${
                                                isSel ? 'bg-indigo-600' : 'bg-gradient-to-br from-slate-800 to-indigo-900'
                                            }`}>
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className="text-4xl font-black text-white/90 drop-shadow-md">
                                                        {staff.name.charAt(0)}
                                                    </span>
                                                    {staff.designation && (
                                                        <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/60 px-2 text-center">
                                                            {staff.designation}
                                                        </span>
                                                    )}
                                                </div>
                                                {/* Subtle pattern overlay */}
                                                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 30% 70%, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                                                {/* Role badge */}
                                                {staff.designation && (
                                                    <div className="absolute bottom-2 left-2 bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase text-white border border-white/20">
                                                        {staff.designation}
                                                    </div>
                                                )}
                                                {isSel && <div className="absolute inset-0 bg-indigo-600/10" />}
                                            </div>

                                            {/* Body */}
                                            <div className="p-3">
                                                <h3 className={`text-xs font-bold leading-tight line-clamp-1 transition-colors ${
                                                    isSel ? 'text-indigo-900' : 'text-slate-900 group-hover:text-indigo-900'
                                                }`}>
                                                    {staff.name}
                                                </h3>
                                                {staff.skills?.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-1.5">
                                                        {staff.skills.slice(0, 2).map((sk, i) => (
                                                            <span key={i} className="text-[8px] bg-slate-100 border border-slate-200 text-slate-500 font-bold uppercase tracking-wider rounded px-1 py-0.5">
                                                                {sk}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Footer */}
                                            <div className={`px-3 pb-3 pt-0 flex items-center justify-between border-t mt-1 ${
                                                isSel ? 'border-indigo-200' : 'border-slate-100'
                                            }`}>
                                                <span className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                                    isSel ? 'text-indigo-600' : 'text-slate-400'
                                                }`}>
                                                    {isSel ? 'Selected' : 'Select'}
                                                </span>
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                                                    isSel
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                                                }`}>
                                                    {isSel
                                                        ? <Check className="w-3 h-3" />
                                                        : <span className="text-[10px] font-black">+</span>
                                                    }
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900">Pick Date & Time</h2>
                            <p className="text-slate-500 text-sm mt-1">Choose when you would like to visit</p>
                        </div>
                        
                        <div>
                            <div className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <Calendar className="w-4 h-4" /> Select Date
                            </div>
                            <div className="grid grid-cols-7 gap-2">
                                {days.map(d => {
                                    const isSel = selectedDate === d.date;
                                    return (
                                        <button
                                            key={d.date}
                                            onClick={() => { setSelectedDate(d.date); setSelectedSlot(null); }}
                                            className={`flex flex-col items-center w-full py-3 rounded-xl border transition-all duration-300 ${isSel ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 -translate-y-0.5' : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:shadow-md'}`}
                                        >
                                            <span className={`text-[9px] font-bold uppercase tracking-wider ${isSel ? 'text-indigo-200' : 'text-slate-400'}`}>{d.dayName}</span>
                                            <span className="text-lg font-black leading-tight my-0.5">{d.dayNum}</span>
                                            <span className={`text-[9px] font-bold uppercase tracking-wider ${isSel ? 'text-indigo-200' : 'text-slate-400'}`}>{d.month}</span>
                                            {d.isToday && <span className={`text-[8px] font-black mt-1 px-1.5 py-0.5 rounded-full ${isSel ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600'}`}>TODAY</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {selectedDate && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <Clock className="w-4 h-4" /> Available Times
                                </div>
                                {loadingSlots ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                        {[...Array(10)].map((_, i) => <div key={i} className="h-12 rounded-xl bg-slate-200 animate-pulse" />)}
                                    </div>
                                ) : timeSlots.length === 0 ? (
                                    <div className="py-12 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 border-dashed">
                                        <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                        <p className="text-sm font-bold text-slate-500">No slots available for this date</p>
                                        <p className="text-xs mt-1">Please select another date</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                        {timeSlots.map(slot => {
                                            const isSel = selectedSlot?._id === slot._id;
                                            const booked = !slot.isAvailable;
                                            return (
                                                <button key={slot._id} disabled={booked} onClick={() => setSelectedSlot(slot)} className={`py-3.5 px-2 rounded-xl border text-xs font-bold text-center transition-all duration-200 ${booked ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed' : isSel ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:shadow-sm'}`}>
                                                    <div className={booked ? 'line-through opacity-70' : ''}>{formatTime(slot.startTime)}</div>
                                                    {booked && <div className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">Booked</div>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {step === 4 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900">Your Details</h2>
                            <p className="text-slate-500 text-sm mt-1">We will use this to confirm your appointment</p>
                        </div>

                        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                        Full Name <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative group">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                                        <input type="text" value={details.name} onChange={e => setDetails(d => ({ ...d, name: e.target.value }))} placeholder="Jane Doe" className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-sm" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                        Phone <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative group">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                                        <input type="tel" value={details.phone} onChange={e => setDetails(d => ({ ...d, phone: e.target.value }))} placeholder="+1 (555) 000-0000" className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-sm" />
                                    </div>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                    Email <span className="text-slate-400 font-medium normal-case">(optional)</span>
                                </label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                                    <input type="email" value={details.email} onChange={e => setDetails(d => ({ ...d, email: e.target.value }))} placeholder="jane@example.com" className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-sm" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                    Special Requests <span className="text-slate-400 font-medium normal-case">(optional)</span>
                                </label>
                                <div className="relative group">
                                    <MessageSquare className="absolute left-4 top-4 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                                    <textarea rows={3} value={details.notes} onChange={e => setDetails(d => ({ ...d, notes: e.target.value }))} placeholder="Any requests for your stylist..." className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all resize-none shadow-sm" />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-3xl p-6 sm:p-8 space-y-4 border border-indigo-100 bg-indigo-50/80 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-200/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                            <div className="text-[11px] font-black text-indigo-900 uppercase tracking-wider mb-3 flex items-center gap-2 relative z-10">
                                <ShieldCheck className="w-4 h-4" /> Booking Summary
                            </div>
                            
                            <div className="space-y-3.5 relative z-10">
                                <div className="flex justify-between text-sm gap-4">
                                    <span className="text-slate-500 font-medium shrink-0">Services</span>
                                    <span className="font-bold text-slate-900 text-right">{selectedServices.map(s => s.name).join(', ')}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Specialist</span>
                                    <span className="font-bold text-slate-900">{selectedStaff?.name}</span>
                                </div>
                                <div className="flex justify-between text-sm gap-4">
                                    <span className="text-slate-500 font-medium shrink-0">Date & Time</span>
                                    <span className="font-bold text-slate-900 text-right">
                                        {selectedDate && new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
                                        {selectedSlot && ` · ${formatTime(selectedSlot.startTime)}`}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Duration</span>
                                    <span className="font-bold text-slate-900">{totalDuration} min</span>
                                </div>
                                
                                <div className="pt-3 mt-2 border-t border-indigo-200/60 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500 font-medium">Subtotal</span>
                                        <span className="font-bold text-slate-900">{symbol}{subtotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500 font-medium">Tax {taxRate > 0 && <span className="text-slate-400">({taxRate}%)</span>}</span>
                                        <span className="font-bold text-slate-900">{symbol}{taxAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="pt-2 border-t border-indigo-200/40 flex justify-between items-center">
                                        <span className="font-black text-slate-900 uppercase tracking-wider text-xs">Total</span>
                                        <span className="font-black text-indigo-900 text-2xl">{symbol}{totalPrice.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 text-red-700 text-sm animate-in shake">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <span className="font-medium">{error}</span>
                            </div>
                        )}
                    </div>
                )}

                {step === 5 && success && (
                    <div className="text-center py-12 space-y-6 max-w-lg mx-auto animate-in zoom-in-95 duration-500">
                        <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center mx-auto shadow-inner border border-emerald-50">
                            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Appointment Booked!</h2>
                            <p className="text-slate-500 text-sm mt-3 leading-relaxed">
                                {success.message || 'Your appointment has been successfully requested. We will contact you shortly.'}
                            </p>
                        </div>
                        
                        <div className="bg-white border border-slate-200 rounded-3xl p-7 text-left shadow-xl shadow-slate-200/50 space-y-4">
                            <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 mb-2">
                                <Calendar className="w-4 h-4" /> Appointment Details
                            </div>
                            <div className="space-y-3.5">
                                <div className="flex justify-between text-sm gap-4">
                                    <span className="text-slate-500 font-medium shrink-0">Services</span>
                                    <span className="font-bold text-slate-900 text-right">{success.data?.services?.join(', ')}</span>
                                </div>
                                <div className="flex justify-between text-sm gap-4">
                                    <span className="text-slate-500 font-medium shrink-0">Date</span>
                                    <span className="font-bold text-slate-900 text-right">
                                        {success.data?.date && new Date(success.data.date+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Time</span>
                                    <span className="font-bold text-slate-900">
                                        {success.data?.startTime && formatTime(success.data.startTime)} – {success.data?.endTime && formatTime(success.data.endTime)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm items-center pt-2">
                                    <span className="text-slate-500 font-medium">Status</span>
                                    <span className="font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-full text-xs uppercase tracking-wider">Pending</span>
                                </div>
                                <div className="flex justify-between text-sm pt-4 mt-2 border-t border-slate-100 items-center">
                                    <span className="font-black text-slate-900 uppercase tracking-wider text-xs">Total</span>
                                    <span className="font-black text-indigo-900 text-xl">{symbol}{success.data?.totalAmount?.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                            <button onClick={resetBooking} className="w-full sm:w-auto px-8 py-3.5 border-2 border-slate-200 rounded-xl font-bold text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all">
                                Book Another
                            </button>
                            <Link href="/" className="w-full sm:w-auto px-8 py-3.5 bg-indigo-900 text-white rounded-xl font-bold text-sm hover:bg-indigo-800 transition-all shadow-lg hover:-translate-y-0.5 flex items-center justify-center gap-2">
                                Back to Home <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                )}

                {step < 5 && (
                    <div className="flex items-center justify-between pt-6 border-t border-slate-200 mt-8">
                        {step > 1 ? (
                            <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 px-6 py-3.5 border border-slate-200 bg-white rounded-xl font-bold text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm">
                                <ChevronLeft className="w-4 h-4" /> Back
                            </button>
                        ) : <div />}
                        
                        {step < 4 ? (
                            <button onClick={() => setStep(s => s + 1)} disabled={!canGoNext()} className="flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-600/30 hover:-translate-y-0.5 group">
                                Continue <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        ) : (
                            <button onClick={handleSubmit} disabled={!canGoNext() || submitting} className="flex items-center gap-2 px-8 py-3.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-600/30 hover:-translate-y-0.5">
                                {submitting ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" /> Confirming...</>
                                ) : (
                                    <><CheckCircle2 className="w-4 h-4" /> Confirm Booking</>
                                )}
                            </button>
                        )}
                    </div>
                )}
            </main>
        </>
    );
}

export default function BookPage() {
    return (
        <CartProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
                <Navbar />
                <CartDrawer />
                <Suspense fallback={
                    <div className="flex-grow flex items-center justify-center">
                        <div className="flex flex-col items-center gap-4">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                            <span className="text-sm font-bold text-slate-500 uppercase tracking-widest animate-pulse">Loading Booking...</span>
                        </div>
                    </div>
                }>
                    <BookingForm />
                </Suspense>
                <Footer />
            </div>
        </CartProvider>
    );
}
