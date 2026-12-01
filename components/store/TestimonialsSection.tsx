'use client';

import React from 'react';
import { CalendarDays, Sparkles, ShieldCheck, Scissors } from 'lucide-react';

interface TestimonialsSectionProps {
    settings?: {
        testimonialsTitle?: string;
        testimonialsSubtitle?: string;
    };
}

export default function TestimonialsSection({ settings }: TestimonialsSectionProps) {
    const highlights = [
        {
            icon: CalendarDays,
            title: 'Easy Online Booking',
            description: 'Reserve your appointment anytime and receive instant confirmations in seconds.',
        },
        {
            icon: Scissors,
            title: 'Expert Care',
            description: 'Enjoy polished services from experienced stylists, estheticians, and beauty specialists.',
        },
        {
            icon: ShieldCheck,
            title: 'Premium Experience',
            description: 'From consultation to finish, every visit is designed to feel relaxing, personal, and elevated.',
        },
    ];

    return (
        <section className="py-20 bg-slate-50 text-slate-900 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-8">
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-extrabold text-indigo-900">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Why Choose Us</span>
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                        {settings?.testimonialsTitle || 'A salon experience built around your comfort'}
                    </h2>
                    <p className="text-sm text-slate-600 font-medium">
                        {settings?.testimonialsSubtitle || 'Everything you need for a polished visit, from flexible booking to expert care and luxury details.'}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {highlights.map((item, index) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={index}
                                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-start space-y-3 hover:border-indigo-900/40 transition-all shadow-xs hover:shadow-md"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
