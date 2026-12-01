'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useCart } from '@/context/CartContext';
import {
    Sparkles,
    ShoppingBag,
    Calendar,
    User,
    Menu,
    X,
    Phone,
    Clock,
    MapPin,
    Scissors,
    ChevronRight,
    LayoutDashboard
} from 'lucide-react';

import { usePathname } from 'next/navigation';
import { useSettings } from '@/components/providers/SettingsProvider';

interface NavbarProps {
    settings?: {
        headerNotice?: string;
        storeName?: string;
        phone?: string;
        businessHours?: string;
        address?: string;
        logoUrl?: string;
    };
}

export default function Navbar({ settings: propsSettings }: NavbarProps) {
    const pathname = usePathname();
    const { data: session } = useSession();
    const { totalItems, setIsCartOpen } = useCart();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    
    let settings = propsSettings;
    try {
        const { settings: globalSettings } = useSettings();
        if (!settings) settings = globalSettings as any;
    } catch (e) {
        // Fallback if not inside SettingsProvider
    }

    const headerPhone = settings?.phone || '+1 (800) 555-SALON';
    const headerHours = settings?.businessHours || 'Mon - Sat: 9:00 AM - 8:00 PM';
    const headerAddress = settings?.address || '742 Fifth Ave, New York';
    const headerLogo = settings?.logoUrl || '';

    const navItems = [
        { label: 'Home', href: '/' },
        { label: 'Services', href: '/store/services' },
        { label: 'Products Shop', href: '/store/products' },
        { label: 'Appointments', href: '/store/book' },
    ];

    return (
        <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900">
            {/* Top Bar */}
            <div className="bg-slate-50 border-b border-slate-200 py-1.5 px-4 sm:px-8 text-xs text-slate-600">
                <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
                    <div className="flex items-center space-x-6">
                        <span className="flex items-center space-x-1.5 hover:text-indigo-900 transition-colors">
                            <Phone className="w-3.5 h-3.5 text-indigo-900" />
                            <span>{headerPhone}</span>
                        </span>
                        <span className="hidden sm:flex items-center space-x-1.5 hover:text-indigo-900 transition-colors">
                            <Clock className="w-3.5 h-3.5 text-indigo-900" />
                            <span>{headerHours}</span>
                        </span>
                        <span className="hidden md:flex items-center space-x-1.5 hover:text-indigo-900 transition-colors">
                            <MapPin className="w-3.5 h-3.5 text-indigo-900" />
                            <span>{headerAddress}</span>
                        </span>
                    </div>

                    <div className="flex items-center space-x-4">
                        <span className="text-indigo-900 font-extrabold hidden lg:inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-indigo-900" /> {settings?.headerNotice || 'Special 20% Off First Online Appointment'}
                        </span>
                        {session ? (
                            <Link
                                href="/dashboard"
                                className="flex items-center space-x-1 text-xs font-extrabold text-indigo-900 hover:text-indigo-800 transition-colors"
                            >
                                <LayoutDashboard className="w-3.5 h-3.5" />
                                <span>Dashboard ({session.user?.name || 'Staff'})</span>
                            </Link>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Main Nav */}
            <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
                {/* Logo */}
                <Link href="/" className="flex items-center space-x-3 group">
                    {headerLogo ? (
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
                            <img src={headerLogo} alt="Store logo" className="h-full w-full object-contain" />
                        </div>
                    ) : (
                        <div className="w-10 h-10 rounded-xl bg-indigo-900 flex items-center justify-center text-white shadow-md shadow-indigo-900/20 group-hover:scale-105 transition-transform">
                            <Scissors className="w-5 h-5" />
                        </div>
                    )}

                    {!headerLogo ? (
                        <div>
                            <span className="text-xl font-extrabold tracking-tight text-slate-900">
                                {settings?.storeName ? settings.storeName.toUpperCase() : 'SALON'}<span className="text-indigo-900">NEXT</span>
                            </span>
                            <span className="block text-[10px] tracking-widest uppercase text-indigo-900 font-extrabold">
                                Luxury Spa & E-Shop
                            </span>
                        </div>
                    ) : null}
                </Link>

                {/* Desktop Navigation Links */}
                <nav className="hidden md:flex items-center space-x-8 text-sm font-bold">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`transition-colors py-1 relative ${
                                    isActive
                                        ? 'text-indigo-900 after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-indigo-900 after:rounded-full'
                                        : 'text-slate-700 hover:text-indigo-900'
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Actions */}
                <div className="flex items-center space-x-4">
                    {/* Cart Trigger */}
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="relative p-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-900/50 rounded-xl text-slate-800 hover:text-indigo-900 transition-all shadow-xs group"
                        aria-label="View Shopping Cart"
                    >
                        <ShoppingBag className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        {totalItems > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-indigo-900 text-white font-extrabold text-[11px] rounded-full flex items-center justify-center shadow-md animate-pulse">
                                {totalItems}
                            </span>
                        )}
                    </button>

                    {/* Book Now Primary Button */}
                    <Link
                        href="/store/book"
                        className="hidden sm:flex items-center space-x-2 px-5 py-2.5 bg-indigo-900 hover:bg-indigo-800 text-white font-bold rounded-xl shadow-md shadow-indigo-900/20 hover:shadow-indigo-900/35 transition-all text-sm transform hover:-translate-y-0.5"
                    >
                        <Calendar className="w-4 h-4" />
                        <span>Book Appointment</span>
                    </Link>

                    {/* Mobile Menu Toggle */}
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="md:hidden p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                    >
                        {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Drawer */}
            {mobileMenuOpen && (
                <div className="md:hidden bg-slate-50 border-t border-slate-200 px-6 py-6 space-y-4 animate-fadeIn">
                    <nav className="flex flex-col space-y-3">
                        <Link
                            href="/"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between p-3 rounded-lg bg-indigo-100 text-indigo-900 font-bold"
                        >
                            <span>Home</span>
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/store/services"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between p-3 rounded-lg hover:bg-indigo-100/50 text-slate-800"
                        >
                            <span>Services</span>
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/store/products"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between p-3 rounded-lg hover:bg-indigo-100/50 text-slate-800"
                        >
                            <span>Products Shop</span>
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/store/book"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between p-3 rounded-lg hover:bg-indigo-100/50 text-slate-800"
                        >
                            <span>Book Appointment</span>
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                    </nav>

                    <div className="pt-4 border-t border-slate-200 space-y-3">
                        <Link
                            href="/store/book"
                            onClick={() => setMobileMenuOpen(false)}
                            className="w-full flex items-center justify-center space-x-2 py-3 bg-indigo-900 text-white font-bold rounded-xl shadow-md"
                        >
                            <Calendar className="w-4 h-4" />
                            <span>Book Appointment Now</span>
                        </Link>

                        {session ? (
                            <Link
                                href="/dashboard"
                                onClick={() => setMobileMenuOpen(false)}
                                className="w-full flex items-center justify-center space-x-2 py-3 bg-white text-slate-800 border border-slate-200 font-bold rounded-xl"
                            >
                                <LayoutDashboard className="w-4 h-4" />
                                <span>Go to Dashboard</span>
                            </Link>
                        ) : null}
                    </div>
                </div>
            )}
        </header>
    );
}
