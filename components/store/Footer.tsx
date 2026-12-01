'use client';

import React from 'react';
import Link from 'next/link';
import { Scissors, Instagram, Facebook, Twitter, ArrowRight } from 'lucide-react';

import { useSettings } from '@/components/providers/SettingsProvider';

interface FooterProps {
    settings?: {
        footerMessage?: string;
        footerCopyrightText?: string;
        storeName?: string;
        businessHours?: string;
    };
}

export default function Footer({ settings: propsSettings }: FooterProps) {
    let settings = propsSettings;
    try {
        const { settings: globalSettings } = useSettings();
        if (!settings) settings = globalSettings as any;
    } catch (e) {
        // Fallback if not inside SettingsProvider
    }

    const rawHours = settings?.businessHours?.trim();
    const openingHours = rawHours
        ? rawHours
            .split(/\r?\n|\|/)
            .map((entry) => entry.trim())
            .filter(Boolean)
        : [
            'Mon - Fri: 9:00 AM - 8:00 PM',
            'Saturday: 10:00 AM - 6:00 PM',
            'Sunday: By Appointment',
        ];

    return (
        <footer className="bg-indigo-950 text-indigo-100 pt-16 pb-8 border-t border-indigo-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-indigo-900/80">
                    {/* Brand column */}
                    <div className="lg:col-span-2 space-y-6">
                        <Link href="/" className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-900 border border-indigo-700 flex items-center justify-center text-white shadow-lg">
                                <Scissors className="w-5 h-5" />
                            </div>
                            <span className="text-2xl font-extrabold tracking-tight text-white">
                                {settings?.storeName ? settings.storeName.toUpperCase() : 'SALON'}<span className="text-indigo-400">NEXT</span>
                            </span>
                        </Link>
                        <p className="text-sm text-indigo-200/80 max-w-sm leading-relaxed">
                            {settings?.footerMessage || 'Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.'}
                        </p>
                        <div className="flex items-center space-x-4 pt-2">
                            <a href="#" className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 hover:text-white flex items-center justify-center text-indigo-200 transition-colors">
                                <Instagram className="w-5 h-5" />
                            </a>
                            <a href="#" className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 hover:text-white flex items-center justify-center text-indigo-200 transition-colors">
                                <Facebook className="w-5 h-5" />
                            </a>
                            <a href="#" className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 hover:text-white flex items-center justify-center text-indigo-200 transition-colors">
                                <Twitter className="w-5 h-5" />
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">Quick Navigation</h4>
                        <ul className="space-y-2.5 text-sm">
                            <li><Link href="/" className="hover:text-indigo-300 transition-colors">Home Landing</Link></li>
                            <li><Link href="/store/services" className="hover:text-indigo-300 transition-colors">All Services Catalog</Link></li>
                            <li><Link href="/store/products" className="hover:text-indigo-300 transition-colors">E-Commerce Shop</Link></li>
                            <li><Link href="/store/book" className="hover:text-indigo-300 transition-colors">Online Booking</Link></li>
                        </ul>
                    </div>

                    {/* Operating Hours */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">Opening Hours</h4>
                        <ul className="space-y-2.5 text-sm">
                            {openingHours.map((entry, index) => {
                                const separatorIndex = entry.indexOf(':');
                                const label = separatorIndex > -1 ? entry.slice(0, separatorIndex).trim() : 'Hours';
                                const value = separatorIndex > -1 ? entry.slice(separatorIndex + 1).trim() : entry;

                                return (
                                    <li key={`${label}-${index}`} className={`flex justify-between gap-3 ${index < openingHours.length - 1 ? 'border-b border-indigo-900 pb-1.5' : 'pb-1.5'}`}>
                                        <span className="text-indigo-200/80">{label}</span>
                                        <span className="text-white font-semibold text-right">{value}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* Contact & Newsletter */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">Stay Connected</h4>
                        <p className="text-xs text-indigo-200/80">Subscribe for exclusive salon offers and product discounts.</p>
                        <form onSubmit={(e) => e.preventDefault()} className="space-y-2">
                            <div className="relative">
                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    className="w-full bg-indigo-900/80 border border-indigo-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-indigo-300/60 focus:outline-none focus:border-indigo-400 pr-10"
                                />
                                <button type="submit" className="absolute right-1.5 top-1.5 p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors">
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Bottom Copyright */}
                <div className="pt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-indigo-300/70 space-y-4 sm:space-y-0">
                    <p>© {new Date().getFullYear()} {settings?.storeName || 'SalonNext'}. {settings?.footerCopyrightText || 'All rights reserved. Premium Salon Management & Storefront.'}</p>
                    <div className="flex space-x-6">
                        <a href="#" className="hover:text-white">Privacy Policy</a>
                        <a href="#" className="hover:text-white">Terms of Service</a>
                        <a href="#" className="hover:text-white">Refund Policy</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
