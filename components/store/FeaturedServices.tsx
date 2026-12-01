'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Clock, Calendar, Sparkles, ChevronRight } from 'lucide-react';
import { useSettings } from '@/components/providers/SettingsProvider';

export interface PublicServiceItem {
    _id: string;
    name: string;
    category?: { name: string } | string;
    description?: string;
    duration: number;
    price: number;
    gender?: 'male' | 'female' | 'unisex';
    image?: string;
}

interface FeaturedServicesProps {
    services?: PublicServiceItem[];
    settings?: {
        servicesTitle?: string;
        servicesSubtitle?: string;
        symbol?: string;
    };
}

const DEFAULT_SERVICES: PublicServiceItem[] = [
    {
        _id: 's1',
        name: 'Signature Balayage & Hair Styling',
        category: 'Hair Styling',
        description: 'Custom hand-painted highlighting, luxury toner wash, deep conditioning treat, and precision blow-dry.',
        duration: 90,
        price: 180,
        gender: 'unisex',
        image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 's2',
        name: '24K Gold Glowing Facial Treatment',
        category: 'Skincare',
        description: 'Exfoliation, ultrasonic pore deep cleansing, 24K gold foil infusion, and lymphatic face massage.',
        duration: 60,
        price: 140,
        gender: 'female',
        image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 's3',
        name: 'Aromatherapy Full Body Massage',
        category: 'Massage & Spa',
        description: 'Stress-melting deep tissue massage with heated lavender essential oils and tension release therapy.',
        duration: 75,
        price: 120,
        gender: 'unisex',
        image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 's4',
        name: 'Luxury Gel Pedicure & Foot Spa',
        category: 'Nail Care',
        description: 'Warm botanical soak, callus treatment, organic scrub, nail shaping, gel polish, and leg massage.',
        duration: 45,
        price: 65,
        gender: 'unisex',
        image: 'https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=600&q=80',
    },
];

export default function FeaturedServices({ services, settings }: FeaturedServicesProps) {
    const displayServices = services && services.length > 0 ? services : DEFAULT_SERVICES;
    let globalSymbol = '$';
    try {
        const { settings: globalSettings } = useSettings();
        if (globalSettings?.symbol) globalSymbol = globalSettings.symbol;
    } catch {
        // fallback
    }
    const symbol = settings?.symbol || globalSymbol;

    return (
        <section className="py-20 bg-slate-50 text-slate-900 relative border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-8">
                
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
                    <div>
                        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-extrabold text-indigo-900 mb-3">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Salon Treatments</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                            {settings?.servicesTitle || 'Popular Salon & Spa Services'}
                        </h2>
                        <p className="text-slate-600 mt-2 max-w-xl text-sm font-medium">
                            {settings?.servicesSubtitle || 'Tailored pampering crafted by industry experts using medical-grade organic products.'}
                        </p>
                    </div>

                    <Link
                        href="/store/services"
                        className="mt-4 md:mt-0 inline-flex items-center space-x-1 text-sm font-extrabold text-indigo-900 hover:text-indigo-800 transition-colors"
                    >
                        <span>View All Services</span>
                        <ChevronRight className="w-4 h-4" />
                    </Link>
                </div>

                {/* Services Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {displayServices.map((service) => {
                        const categoryName = typeof service.category === 'object' ? service.category?.name : service.category || 'Treatment';
                        
                        return (
                            <div
                                key={service._id}
                                className="group bg-white border border-slate-200 hover:border-indigo-900/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                            >
                                <div>
                                    {/* Image Container */}
                                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                                        {service.image ? (
                                            <img
                                                src={service.image}
                                                alt={service.name}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-4xl bg-indigo-50">
                                                ✨
                                            </div>
                                        )}
                                        
                                        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase text-indigo-900 border border-slate-200 shadow-xs">
                                            {categoryName}
                                        </div>

                                        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-900 flex items-center space-x-1 shadow-xs">
                                            <Clock className="w-3 h-3 text-indigo-900" />
                                            <span>{service.duration} mins</span>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="p-5 space-y-3">
                                        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-900 transition-colors line-clamp-1">
                                            {service.name}
                                        </h3>
                                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                            {service.description || 'Enjoy our luxury salon experience designed to give you the glow you deserve.'}
                                        </p>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 mt-4">
                                    <div>
                                        <span className="text-xs text-slate-500 block font-medium">Starting at</span>
                                        <span className="text-lg font-extrabold text-indigo-900">{symbol}{service.price}</span>
                                    </div>

                                    <Link
                                        href={`/store/book?serviceId=${service._id}`}
                                        className="px-4 py-2 bg-indigo-900 hover:bg-indigo-800 text-white font-bold rounded-xl text-xs flex items-center space-x-1 transition-all shadow-xs"
                                    >
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>Book Now</span>
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
