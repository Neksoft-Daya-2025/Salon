'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/components/providers/SettingsProvider';
import Navbar from '@/components/store/Navbar';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import { CartProvider } from '@/context/CartContext';
import {
    ShoppingBag,
    User,
    Phone,
    Mail,
    MapPin,
    MessageSquare,
    Truck,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ChevronRight,
    ArrowLeft,
    Banknote,
    Sparkles,
    Check
} from 'lucide-react';

function CheckoutContent() {
    const { cart, subtotal, clearCart } = useCart();
    const { settings } = useSettings();
    const symbol = settings?.symbol || '$';

    const [form, setForm] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        notes: ''
    });

    const [taxRate, setTaxRate] = useState(0);
    const [shippingFee, setShippingFee] = useState(15);
    const [lookupInProgress, setLookupInProgress] = useState(false);
    const [lookupMessage, setLookupMessage] = useState('');
    const [lastLookupPhone, setLastLookupPhone] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [orderSuccess, setOrderSuccess] = useState<any>(null);

    // Fetch tax rate on mount
    useEffect(() => {
        fetch('/api/settings')
            .then(r => r.json())
            .then(d => {
                if (d.success) {
                    if (typeof d.data?.taxRate === 'number') setTaxRate(d.data.taxRate);
                    setShippingFee(typeof d.data?.shippingFee === 'number' ? d.data.shippingFee : 15);
                }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        const phone = form.phone.trim();
        if (!phone) {
            setLookupMessage('');
            setLastLookupPhone('');
            return;
        }

        if (phone !== lastLookupPhone) {
            setForm(f => ({ ...f, name: '', email: '' }));
            setLookupMessage('');
        }

        const timer = setTimeout(async () => {
            if (phone === lastLookupPhone) return;

            setLookupInProgress(true);
            setLookupMessage('');

            try {
                const res = await fetch(`/api/public/customers?phone=${encodeURIComponent(phone)}`);
                const data = await res.json();

                if (data.success && data.data) {
                    setForm(f => ({
                        ...f,
                        name: data.data.name || '',
                        email: data.data.email || ''
                    }));
                    setLookupMessage('Existing customer found and info filled.');
                } else {
                    setLookupMessage('');
                }
                setLastLookupPhone(phone);
            } catch (err) {
                setLookupMessage('');
            } finally {
                setLookupInProgress(false);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [form.phone, lastLookupPhone]);

    const shippingFeeAmount = subtotal === 0 ? 0 : shippingFee;
    const taxAmount = subtotal * (taxRate / 100);
    const grandTotal = subtotal + taxAmount + shippingFeeAmount;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
            setError('Please fill in all required fields (Name, Phone, Delivery Address).');
            return;
        }

        if (cart.length === 0) {
            setError('Your cart is empty.');
            return;
        }

        setSubmitting(true);

        try {
            const res = await fetch('/api/public/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerName: form.name,
                    customerPhone: form.phone,
                    customerEmail: form.email,
                    shippingAddress: form.address,
                    notes: form.notes,
                    items: cart.map(i => ({
                        id: i.id,
                        type: i.type,
                        name: i.name,
                        price: i.price,
                        quantity: i.quantity
                    }))
                })
            });

            const data = await res.json();

            if (data.success) {
                setOrderSuccess(data);
                clearCart();
            } else {
                setError(data.error || 'Failed to place order. Please try again.');
            }
        } catch (err: any) {
            setError('Something went wrong while processing your checkout.');
        } finally {
            setSubmitting(false);
        }
    };

    if (orderSuccess) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6 animate-in zoom-in-95 duration-500">
                <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center mx-auto shadow-inner border border-emerald-50">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600" />
                </div>

                <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-extrabold text-emerald-700 mb-3">
                        <Sparkles className="w-3.5 h-3.5" /> Order Placed Successfully
                    </span>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        Thank You for Your Order!
                    </h1>
                    <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto leading-relaxed">
                        {orderSuccess.message}
                    </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-left shadow-xl shadow-slate-200/50 space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Invoice Number</span>
                            <span className="text-lg font-black text-indigo-900">{orderSuccess.data?.invoiceNumber}</span>
                        </div>
                        <div className="text-right">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Payment Method</span>
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                                <Banknote className="w-3.5 h-3.5" /> Cash on Delivery
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500 font-medium">Customer Name</span>
                            <span className="font-bold text-slate-900">{orderSuccess.data?.customerName}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 font-medium">Phone Number</span>
                            <span className="font-bold text-slate-900">{orderSuccess.data?.customerPhone}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 font-medium">Subtotal</span>
                            <span className="font-bold text-slate-900">{symbol}{orderSuccess.data?.subtotal?.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 font-medium">Tax</span>
                            <span className="font-bold text-slate-900">{symbol}{orderSuccess.data?.tax?.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 font-medium">Shipping</span>
                            <span className="font-bold text-slate-900">
                                {orderSuccess.data?.shippingFee === 0 ? <span className="text-emerald-600 font-black">FREE</span> : `${symbol}${orderSuccess.data?.shippingFee?.toFixed(2)}`}
                            </span>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                            <span className="font-black text-slate-900 uppercase tracking-wider text-xs">Total Amount Due</span>
                            <span className="font-black text-indigo-900 text-2xl">{symbol}{orderSuccess.data?.totalAmount?.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center">
                    <Link
                        href="/"
                        className="px-8 py-3.5 bg-indigo-900 text-white rounded-2xl font-bold text-sm hover:bg-indigo-800 transition-all shadow-lg hover:-translate-y-0.5"
                    >
                        Back to Home
                    </Link>
                </div>
            </div>
        );
    }

    if (cart.length === 0) {
        return (
            <div className="max-w-md mx-auto px-4 py-20 text-center space-y-5">
                <div className="w-20 h-20 bg-indigo-50 text-indigo-900 rounded-full flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">Your Cart is Empty</h2>
                <p className="text-slate-500 text-sm font-medium">
                    Add luxury salon products or treatments to your cart before proceeding to checkout.
                </p>
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-900 text-white font-extrabold rounded-xl text-sm hover:bg-indigo-800 transition-all shadow-md"
                >
                    <ArrowLeft className="w-4 h-4" /> Explore Shop
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-2">
                    <Link href="/" className="hover:text-indigo-900 transition-colors">Home</Link>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="text-slate-900">Checkout</span>
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Checkout & Order</h1>
                <p className="text-slate-500 text-sm mt-1">Complete your order details with Cash on Delivery</p>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left: Customer Info & Shipping */}
                <div className="lg:col-span-7 space-y-6">
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                            <div className="p-2.5 bg-indigo-50 text-indigo-900 rounded-xl">
                                <User className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Delivery Information</h2>
                                <p className="text-xs text-slate-500 font-medium">Enter recipient contact and address</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                    Phone Number <span className="text-red-500">*</span>
                                </label>
                                <div className="relative group">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-900 transition-colors" />
                                    <input
                                        type="tel"
                                        required
                                        value={form.phone}
                                        onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                                        placeholder="+1 (555) 000-0000"
                                        className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-xs"
                                    />
                                </div>
                                {lookupInProgress ? (
                                    <p className="text-xs text-slate-500 mt-2">Looking up customer information...</p>
                                ) : lookupMessage ? (
                                    <p className="text-xs text-emerald-600 mt-2">{lookupMessage}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                    Full Name <span className="text-red-500">*</span>
                                </label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-900 transition-colors" />
                                    <input
                                        type="text"
                                        required
                                        value={form.name}
                                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                        placeholder="Jane Doe"
                                        className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                Email Address <span className="text-slate-400 font-medium normal-case">(optional)</span>
                            </label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-900 transition-colors" />
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                    placeholder="jane@example.com"
                                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all shadow-xs"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                Shipping Address <span className="text-red-500">*</span>
                            </label>
                            <div className="relative group">
                                <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-400 group-focus-within:text-indigo-900 transition-colors" />
                                <textarea
                                    required
                                    rows={3}
                                    value={form.address}
                                    onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                                    placeholder="Street Address, City, State, ZIP Code"
                                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all resize-none shadow-xs"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                Delivery Notes <span className="text-slate-400 font-medium normal-case">(optional)</span>
                            </label>
                            <div className="relative group">
                                <MessageSquare className="absolute left-4 top-4 w-4 h-4 text-slate-400 group-focus-within:text-indigo-900 transition-colors" />
                                <textarea
                                    rows={2}
                                    value={form.notes}
                                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                                    placeholder="Gate code, special instructions for delivery courier..."
                                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900 font-medium bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition-all resize-none shadow-xs"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Payment Method Card */}
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
                                <Banknote className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Payment Method</h2>
                                <p className="text-xs text-slate-500 font-medium">Select your preferred payment option</p>
                            </div>
                        </div>

                        <div className="border-2 border-emerald-600 bg-emerald-50/40 rounded-2xl p-4 flex items-center justify-between shadow-xs">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                                    <Banknote className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                                        Cash on Delivery (COD)
                                        <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-black rounded-full uppercase">Active</span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">Pay in cash when your order is delivered to your address</p>
                                </div>
                            </div>
                            <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                        </div>
                    </div>
                </div>

                {/* Right: Order Summary */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm sticky top-24">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <ShoppingBag className="w-5 h-5 text-indigo-900" /> Order Summary
                            </h2>
                            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                                {cart.length} {cart.length === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        {/* Cart Items List */}
                        <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                            {cart.map(item => (
                                <div key={item.id} className="flex items-center gap-3">
                                    <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden shrink-0 border border-slate-200 relative flex items-center justify-center">
                                        {item.image ? (
                                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-lg">🧴</span>
                                        )}
                                        <span className="absolute bottom-0 right-0 bg-slate-900 text-white text-[9px] font-black px-1.5 py-0.5 rounded-tl-md">
                                            x{item.quantity}
                                        </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-bold text-slate-900 line-clamp-1">{item.name}</div>
                                        <div className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">{item.type}</div>
                                        <div className="text-xs font-black text-indigo-900 mt-1">{symbol}{(item.price * item.quantity).toFixed(2)}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Calculations */}
                        <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
                            <div className="flex justify-between text-slate-600 font-medium">
                                <span>Subtotal</span>
                                <span className="font-bold text-slate-900">{symbol}{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600 font-medium">
                                <span>Estimated Tax {taxRate > 0 && <span className="text-slate-400">({taxRate}%)</span>}</span>
                                <span className="font-bold text-slate-900">{symbol}{taxAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600 font-medium">
                                <span>Shipping Fee</span>
                                <span className="font-bold text-slate-900">
                                    {shippingFeeAmount === 0 ? <span className="text-emerald-700 font-black">FREE</span> : `${symbol}${shippingFeeAmount.toFixed(2)}`}
                                </span>
                            </div>
                            <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                                <span className="font-black text-slate-900 uppercase tracking-wider text-xs">Total Amount</span>
                                <span className="font-black text-indigo-900 text-2xl">{symbol}{grandTotal.toFixed(2)}</span>
                            </div>
                        </div>

                        {error && (
                            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3.5 text-red-700 text-xs font-medium animate-in shake">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-4 bg-indigo-900 hover:bg-indigo-800 disabled:opacity-50 text-white font-extrabold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 text-sm hover:-translate-y-0.5"
                        >
                            {submitting ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Processing Order...</>
                            ) : (
                                <><CheckCircle2 className="w-4 h-4" /> Place Order (Cash on Delivery)</>
                            )}
                        </button>

                        <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-semibold pt-1">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            <span>100% Safe & Guaranteed Delivery</span>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}

export default function CheckoutPage() {
    return (
        <CartProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
                <Navbar />
                <CartDrawer />
                <main className="flex-grow">
                    <Suspense fallback={
                        <div className="flex items-center justify-center py-24">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-900" />
                        </div>
                    }>
                        <CheckoutContent />
                    </Suspense>
                </main>
                <Footer />
            </div>
        </CartProvider>
    );
}
