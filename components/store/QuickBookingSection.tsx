'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar, UserCheck, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useSettings } from '@/components/providers/SettingsProvider';

interface QuickBookingSectionProps {
    settings?: {
        bookingTitle?: string;
        bookingSubtitle?: string;
        bookingSectionImage?: string;
        symbol?: string;
    };
}

export default function QuickBookingSection({ settings }: QuickBookingSectionProps) {
    const [selectedService, setSelectedService] = useState('Hair Care & Styling');
    const [selectedDate, setSelectedDate] = useState('Tomorrow, 10:00 AM');
    const [selectedStylist, setSelectedStylist] = useState('Any Available Master Specialist');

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
                <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden">
                    
                    {/* Background Light Glow */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-900/5 rounded-full blur-[100px] pointer-events-none" />

                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        {/* Info Left */}
                        <div className="lg:col-span-5 space-y-4">
                            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-extrabold text-indigo-900">
                                <Sparkles className="w-3.5 h-3.5 text-indigo-900" />
                                <span>Instant Online Reservation</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                                {settings?.bookingTitle || 'Book Your Salon Appointment in 30 Seconds'}
                            </h2>
                            <p className="text-sm text-slate-600 leading-relaxed font-medium">
                                {settings?.bookingSubtitle || 'Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.'}
                            </p>

                            <div className="space-y-3 pt-2">
                                {[
                                    'No waiting in queue — guaranteed slot',
                                    'Free reschedule up to 2 hours before',
                                    'Complimentary organic tea & spa beverage',
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-center space-x-3 text-xs text-slate-700 font-medium">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                                        <span>{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Interactive Preview Card Right */}
                        <div className="lg:col-span-7">
                            {settings?.bookingSectionImage ? (
                                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
                                    <img
                                        src={settings.bookingSectionImage}
                                        alt="Instant online reservation"
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-xs font-extrabold text-indigo-900 uppercase tracking-wider flex items-center space-x-1.5">
                                                <Sparkles className="w-3.5 h-3.5 text-indigo-900" />
                                                <span>1. Service</span>
                                            </label>
                                            <select
                                                value={selectedService}
                                                onChange={(e) => setSelectedService(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-900"
                                            >
                                                <option>Hair Care & Styling ({symbol}90+)</option>
                                                <option>Hydra-Glow Facial ({symbol}120+)</option>
                                                <option>Full Body Spa Massage ({symbol}110+)</option>
                                                <option>Gel Mani & Pedi ({symbol}75+)</option>
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-extrabold text-indigo-900 uppercase tracking-wider flex items-center space-x-1.5">
                                                <UserCheck className="w-3.5 h-3.5 text-indigo-900" />
                                                <span>2. Specialist</span>
                                            </label>
                                            <select
                                                value={selectedStylist}
                                                onChange={(e) => setSelectedStylist(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-900"
                                            >
                                                <option>Any Available Specialist</option>
                                                <option>Elena Rostova (Master Hairdresser)</option>
                                                <option>Marcus Vance (Skin & Facial Specialist)</option>
                                                <option>Sophia Chen (Spa Therapist)</option>
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-extrabold text-indigo-900 uppercase tracking-wider flex items-center space-x-1.5">
                                                <Calendar className="w-3.5 h-3.5 text-indigo-900" />
                                                <span>3. Date & Time</span>
                                            </label>
                                            <select
                                                value={selectedDate}
                                                onChange={(e) => setSelectedDate(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-900"
                                            >
                                                <option>Today, 4:30 PM</option>
                                                <option>Tomorrow, 10:00 AM</option>
                                                <option>Tomorrow, 2:00 PM</option>
                                                <option>Select Custom Slot...</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
                                        <div className="text-xs text-slate-500 font-medium text-center sm:text-left">
                                            Ready to confirm? You can modify options anytime in checkout.
                                        </div>

                                        <Link
                                            href={`/store/book?service=${encodeURIComponent(selectedService)}`}
                                            className="w-full sm:w-auto px-8 py-3.5 bg-indigo-900 hover:bg-indigo-800 text-white font-extrabold rounded-xl text-sm flex items-center justify-center space-x-2 transition-all shadow-md shadow-indigo-900/20"
                                        >
                                            <span>Proceed to Book Slot</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
