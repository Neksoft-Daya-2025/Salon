'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, ShoppingBag, Star, Sparkles, ShieldCheck, Award, ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroSectionProps {
    settings?: {
        heroBadgeText?: string;
        heroTitle?: string;
        heroSubtitle?: string;
        heroPrimaryButtonText?: string;
        heroSecondaryButtonText?: string;
        heroImages?: string[];
    };
}

export default function HeroSection({ settings }: HeroSectionProps) {
    const heroImages = (settings?.heroImages && settings.heroImages.length > 0)
        ? settings.heroImages
        : ['/hero/hero-opt.jpg', '/hero/hero.jpg'];
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        if (heroImages.length <= 1) return;

        const interval = window.setInterval(() => {
            setActiveIndex((current) => (current + 1) % heroImages.length);
        }, 6000);

        return () => window.clearInterval(interval);
    }, [heroImages.length]);

    const goToPrevious = () => {
        setActiveIndex((current) => (current - 1 + heroImages.length) % heroImages.length);
    };

    const goToNext = () => {
        setActiveIndex((current) => (current + 1) % heroImages.length);
    };

    return (
        <section className="relative overflow-hidden min-h-[520px] lg:min-h-[580px] flex items-center">
            <div className="absolute inset-0 z-0">
                {heroImages.map((image, index) => (
                    <div
                        key={`${image}-${index}`}
                        className={`absolute inset-0 transition-opacity duration-700 ${index === activeIndex ? 'opacity-100' : 'opacity-0'}`}
                    >
                        <Image
                            src={image}
                            alt={`Luxury salon hero slide ${index + 1}`}
                            fill
                            priority={index === 0}
                            unoptimized
                            className="object-cover object-center"
                            sizes="100vw"
                        />
                    </div>
                ))}
                <div
                    className="absolute inset-0 z-10 pointer-events-none"
                    style={{
                        background: 'linear-gradient(to right, rgba(2, 6, 23, 0.8) 0%, rgba(2, 6, 23, 0.55) 50%, rgba(2, 6, 23, 0.2) 100%)'
                    }}
                />
            </div>

            {heroImages.length > 1 && (
                <div className="absolute inset-y-0 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
                    <button
                        type="button"
                        onClick={goToPrevious}
                        className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
                        aria-label="Previous hero slide"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        onClick={goToNext}
                        className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
                        aria-label="Next hero slide"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>
            )}

            <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center gap-2">
                {heroImages.map((image, index) => (
                    <button
                        key={`${image}-dot-${index}`}
                        type="button"
                        aria-label={`Go to hero slide ${index + 1}`}
                        onClick={() => setActiveIndex(index)}
                        className={`h-2.5 rounded-full transition-all ${index === activeIndex ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'}`}
                    />
                ))}
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 py-12 lg:py-16 w-full">
                <div className="max-w-3xl space-y-8 text-center lg:text-left">
                    {/* Rating Pill */}
                        <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-full text-xs font-semibold text-white/90 backdrop-blur-md">
                            <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                                ))}
                            </div>
                            <span className="text-white/30">|</span>
                            <span>{settings?.heroBadgeText || 'Rated 4.9/5 by 12,000+ happy clients'}</span>
                        </div>

                        {/* Title */}
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-white">
                            {settings?.heroTitle ? settings.heroTitle.split(' & ')[0] : 'Elevate Your Beauty &'} <br className="hidden sm:inline" />
                            <span className="bg-gradient-to-r from-indigo-300 via-indigo-400 to-indigo-300 bg-clip-text text-transparent">
                                {settings?.heroTitle ? (settings.heroTitle.includes(' & ') ? settings.heroTitle.split(' & ')[1] : settings.heroTitle) : 'Experience Pure Luxury'}
                            </span>
                        </h1>

                        {/* Description */}
                        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-medium">
                            {settings?.heroSubtitle || 'Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.'}
                        </p>

                        {/* CTAs */}
                        <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                            <Link
                                href="/store/book"
                                className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-2xl shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/40 transition-all flex items-center justify-center space-x-3 text-base transform hover:-translate-y-0.5"
                            >
                                <Calendar className="w-5 h-5" />
                                <span>{settings?.heroPrimaryButtonText || 'Book Appointment'}</span>
                            </Link>

                            <Link
                                href="/store/products"
                                className="w-full sm:w-auto px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 text-white font-bold rounded-2xl transition-all flex items-center justify-center space-x-3 text-base backdrop-blur-md"
                            >
                                <ShoppingBag className="w-5 h-5" />
                                <span>{settings?.heroSecondaryButtonText || 'Shop Products'}</span>
                            </Link>
                        </div>

                        {/* Key Features Badges */}
                        <div className="pt-6 border-t border-white/15 grid grid-cols-3 gap-4 text-center lg:text-left">
                            <div className="flex flex-col lg:flex-row items-center lg:items-start space-y-1 lg:space-y-0 lg:space-x-3">
                                <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/20">
                                    <Award className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-xl font-extrabold text-white">15+</div>
                                    <div className="text-xs text-slate-400 font-medium">Master Stylists</div>
                                </div>
                            </div>

                            <div className="flex flex-col lg:flex-row items-center lg:items-start space-y-1 lg:space-y-0 lg:space-x-3">
                                <div className="p-2 bg-emerald-500/20 text-emerald-300 rounded-xl border border-emerald-500/20">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-xl font-extrabold text-white">100%</div>
                                    <div className="text-xs text-slate-400 font-medium">Organic Line</div>
                                </div>
                            </div>

                            <div className="flex flex-col lg:flex-row items-center lg:items-start space-y-1 lg:space-y-0 lg:space-x-3">
                                <div className="p-2 bg-purple-500/20 text-purple-300 rounded-xl border border-purple-500/20">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-xl font-extrabold text-white">Instant</div>
                                    <div className="text-xs text-slate-400 font-medium">Online Booking</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
        </section>
    );
}
