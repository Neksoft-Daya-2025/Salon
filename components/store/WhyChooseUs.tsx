'use client';

import React from 'react';
import { Award, ShieldCheck, HeartHandshake, Sparkles, Truck } from 'lucide-react';

interface WhyChooseUsProps {
    settings?: {
        whyChooseTitle?: string;
        whyChooseSubtitle?: string;
    };
}

export default function WhyChooseUs({ settings }: WhyChooseUsProps) {
    const features = [
        {
            icon: Award,
            title: 'Master Certified Stylists',
            description: 'Our team comprises internationally certified hair colorists, estheticians, and therapists with 8+ years experience.',
            color: 'text-indigo-900 bg-indigo-50 border-indigo-100',
        },
        {
            icon: ShieldCheck,
            title: '100% Organic & Cruelty Free',
            description: 'We strictly formulate and sell products free from parabens, sulfates, and harsh artificial chemicals.',
            color: 'text-emerald-900 bg-emerald-50 border-emerald-100',
        },
        {
            icon: Truck,
            title: 'Express Product Delivery',
            description: 'Orders placed before 2 PM are dispatched same-day with door-to-door temperature controlled packaging.',
            color: 'text-blue-900 bg-blue-50 border-blue-100',
        },
        {
            icon: HeartHandshake,
            title: '100% Satisfaction Guarantee',
            description: 'If you are not completely satisfied with your hair design or skincare product, we offer hassle-free redos or refunds.',
            color: 'text-purple-900 bg-purple-50 border-purple-100',
        },
    ];

    return (
        <section className="py-20 bg-white text-slate-900 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-8">
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-extrabold text-indigo-900">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>The SalonNext Standard</span>
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                        {settings?.whyChooseTitle || 'Why Discerning Clients Choose Us'}
                    </h2>
                    <p className="text-sm text-slate-600 font-medium">
                        {settings?.whyChooseSubtitle || 'We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.'}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {features.map((f, i) => {
                        const Icon = f.icon;
                        return (
                            <div
                                key={i}
                                className="bg-slate-50 border border-slate-200 rounded-2xl p-6 hover:border-indigo-900/40 transition-all duration-300 space-y-4 hover:-translate-y-1 shadow-xs hover:shadow-md"
                            >
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${f.color}`}>
                                    <Icon className="w-6 h-6" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                                <p className="text-xs text-slate-600 leading-relaxed font-medium">{f.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
