'use client';

import React from 'react';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/components/providers/SettingsProvider';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function CartDrawer() {
    const { cart, isCartOpen, setIsCartOpen, removeFromCart, updateQuantity, subtotal, totalItems } = useCart();
    const { settings } = useSettings();

    if (!isCartOpen) return null;

    const symbol = settings.symbol || '$';
    const shippingFee = subtotal === 0 ? 0 : (settings.shippingFee ?? 15);
    const finalTotal = subtotal + shippingFee;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
                onClick={() => setIsCartOpen(false)}
            />

            <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200 text-slate-900">
                    {/* Header */}
                    <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <div className="flex items-center space-x-3">
                            <div className="p-2 bg-indigo-50 text-indigo-900 rounded-lg">
                                <ShoppingBag className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-extrabold text-slate-900">Shopping Cart</h2>
                                <p className="text-xs text-slate-500 font-medium">{totalItems} {totalItems === 1 ? 'item' : 'items'}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsCartOpen(false)}
                            className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Cart Items List */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 divide-y divide-slate-100">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center py-12">
                                <div className="w-16 h-16 bg-indigo-50 text-indigo-900 rounded-full flex items-center justify-center mb-4">
                                    <ShoppingBag className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900">Your cart is empty</h3>
                                <p className="text-sm text-slate-500 mt-1 max-w-xs font-medium">
                                    Explore our luxury products & treatments and add them to your cart!
                                </p>
                                <button
                                    onClick={() => setIsCartOpen(false)}
                                    className="mt-6 px-6 py-2.5 bg-indigo-900 hover:bg-indigo-800 text-white rounded-full text-sm font-bold transition-all shadow-md"
                                >
                                    Browse Shop
                                </button>
                            </div>
                        ) : (
                            cart.map((item) => (
                                <div key={item.id} className="pt-4 first:pt-0 flex space-x-4">
                                    <div className="w-20 h-20 bg-slate-50 rounded-xl overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center text-2xl shadow-xs">
                                        {item.image ? (
                                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{item.type === 'service' ? '✨' : '🧴'}</span>
                                        )}
                                    </div>

                                    <div className="flex-1 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase bg-indigo-50 text-indigo-900 rounded mb-1">
                                                        {item.type}
                                                    </span>
                                                    <h4 className="text-sm font-bold text-slate-900 line-clamp-1">
                                                        {item.name}
                                                    </h4>
                                                </div>
                                                <button
                                                    onClick={() => removeFromCart(item.id)}
                                                    className="text-slate-400 hover:text-red-600 transition-colors p-1"
                                                    title="Remove item"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <p className="text-xs text-indigo-900 font-extrabold mt-1">
                                                {symbol}{item.price.toFixed(2)}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between mt-3">
                                            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                                                <button
                                                    onClick={() => updateQuantity(item.id, -1)}
                                                    className="p-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
                                                >
                                                    <Minus className="w-3.5 h-3.5" />
                                                </button>
                                                <span className="px-3 text-xs font-bold text-slate-900">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    onClick={() => updateQuantity(item.id, 1)}
                                                    className="p-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                            <span className="text-xs font-extrabold text-slate-900">
                                                {symbol}{(item.price * item.quantity).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer / Summary */}
                    {cart.length > 0 && (
                        <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-4">
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between text-slate-600 font-medium">
                                    <span>Subtotal</span>
                                    <span className="font-bold text-slate-900">{symbol}{subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-slate-600 font-medium">
                                    <span>Estimated Shipping</span>
                                    <span className="font-bold text-slate-900">
                                        {shippingFee === 0 ? <span className="text-emerald-700 font-bold">FREE</span> : `${symbol}${shippingFee.toFixed(2)}`}
                                    </span>
                                </div>
                                <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-extrabold text-slate-900">
                                    <span>Total</span>
                                    <span className="text-indigo-900">{symbol}{finalTotal.toFixed(2)}</span>
                                </div>
                            </div>

                            <Link
                                href="/store/checkout"
                                onClick={() => setIsCartOpen(false)}
                                className="w-full flex items-center justify-center space-x-2 py-3.5 bg-indigo-900 hover:bg-indigo-800 text-white font-extrabold rounded-xl shadow-md transition-all"
                            >
                                <span>Proceed to Checkout</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>

                            <button
                                onClick={() => setIsCartOpen(false)}
                                className="w-full text-center text-xs text-slate-500 hover:text-slate-900 font-bold py-1 transition-colors"
                            >
                                Continue Shopping & Booking
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
