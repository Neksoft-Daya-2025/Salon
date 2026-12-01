
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Settings {
    storeName: string;
    title: string;
    phone: string;
    businessHours: string;
    address: string;
    currency: string;
    timezone: string;
    taxRate: number;
    shippingFee: number;
    productAlertQuantity: number;
    headerNotice: string;
    heroBadgeText: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryButtonText: string;
    heroSecondaryButtonText: string;
    heroImages: string[];
    servicesTitle: string;
    servicesSubtitle: string;
    servicesPageTitle: string;
    servicesPageSubtitle: string;
    productsTitle: string;
    productsSubtitle: string;
    productsPageTitle: string;
    productsPageSubtitle: string;
    bookingTitle: string;
    bookingSubtitle: string;
    bookingSectionImage: string;
    bookingPageTitle: string;
    bookingPageSubtitle: string;
    whyChooseTitle: string;
    whyChooseSubtitle: string;
    testimonialsTitle: string;
    testimonialsSubtitle: string;
    footerMessage: string;
    footerCopyrightText: string;
    logoUrl: string;
    symbol: string;
}

interface SettingsContextType {
    settings: Settings;
    loading: boolean;
    refreshSettings: () => Promise<void>;
    formatPrice: (amount: number) => string;
}

const defaultSettings: Settings = {
    storeName: 'SalonNext',
    title: 'SalonNext - Salon Management System',
    phone: '',
    businessHours: '',
    address: '',
    currency: 'USD',
    timezone: 'UTC',
    taxRate: 0,
    shippingFee: 15,
    productAlertQuantity: 5,
    headerNotice: 'Special 20% Off First Online Appointment',
    heroBadgeText: 'Rated 4.9/5 by 12,000+ happy clients',
    heroTitle: 'Elevate Your Beauty & Experience Pure Luxury',
    heroSubtitle: 'Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.',
    heroPrimaryButtonText: 'Book Appointment',
    heroSecondaryButtonText: 'Shop Products',
    heroImages: [],
    servicesTitle: 'Popular Salon & Spa Services',
    servicesSubtitle: 'Tailored pampering crafted by industry experts using medical-grade organic products.',
    servicesPageTitle: 'Luxury Salon & Spa Treatments',
    servicesPageSubtitle: 'Crafted by master stylists & skin therapists using medical-grade organic products.',
    productsTitle: 'Shop Professional Beauty Products',
    productsSubtitle: 'Same premium products used by our master stylists. Delivered right to your home.',
    productsPageTitle: 'Professional Beauty Products',
    productsPageSubtitle: 'Explore organic formulas, keratin treatments & styling tools used by our master stylists.',
    bookingTitle: 'Book Your Salon Appointment in 30 Seconds',
    bookingSubtitle: 'Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.',
    bookingSectionImage: '',
    bookingPageTitle: 'Reserve Your Experience',
    bookingPageSubtitle: 'Select services, pick a specialist, and choose your time',
    whyChooseTitle: 'Why Discerning Clients Choose Us',
    whyChooseSubtitle: 'We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.',
    testimonialsTitle: 'What Our Clients Say',
    testimonialsSubtitle: 'Read real stories from our community of over 12,000 satisfied guests and shoppers.',
    footerMessage: 'Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.',
    footerCopyrightText: 'All rights reserved. Premium Salon Management & Storefront.',
    logoUrl: '',
    symbol: '$'
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<Settings>(defaultSettings);
    const [loading, setLoading] = useState(true);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/settings');
            const data = await res.json();
            if (data.success) {
                // Get currency symbol from our utility
                const { getCurrencySymbol } = await import('@/lib/currency');
                const symbol = getCurrencySymbol(data.data.currency || 'USD');

                setSettings({
                    storeName: data.data.storeName || 'SalonNext',
                    title: data.data.title || data.data.storeName || 'SalonNext',
                    phone: data.data.phone || '',
                    businessHours: data.data.businessHours || '',
                    address: data.data.address || '',
                    currency: data.data.currency || 'USD',
                    timezone: data.data.timezone || 'UTC',
                    taxRate: data.data.taxRate || 0,
                    shippingFee: data.data.shippingFee || 15,
                    productAlertQuantity: data.data.productAlertQuantity ?? 5,
                    headerNotice: data.data.headerNotice || 'Special 20% Off First Online Appointment',
                    heroBadgeText: data.data.heroBadgeText || 'Rated 4.9/5 by 12,000+ happy clients',
                    heroTitle: data.data.heroTitle || 'Elevate Your Beauty & Experience Pure Luxury',
                    heroSubtitle: data.data.heroSubtitle || 'Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.',
                    heroPrimaryButtonText: data.data.heroPrimaryButtonText || 'Book Appointment',
                    heroSecondaryButtonText: data.data.heroSecondaryButtonText || 'Shop Products',
                    heroImages: Array.isArray(data.data.heroImages) ? data.data.heroImages : [],
                    servicesTitle: data.data.servicesTitle || 'Popular Salon & Spa Services',
                    servicesSubtitle: data.data.servicesSubtitle || 'Tailored pampering crafted by industry experts using medical-grade organic products.',
                    servicesPageTitle: data.data.servicesPageTitle || 'Luxury Salon & Spa Treatments',
                    servicesPageSubtitle: data.data.servicesPageSubtitle || 'Crafted by master stylists & skin therapists using medical-grade organic products.',
                    productsTitle: data.data.productsTitle || 'Shop Professional Beauty Products',
                    productsSubtitle: data.data.productsSubtitle || 'Same premium products used by our master stylists. Delivered right to your home.',
                    productsPageTitle: data.data.productsPageTitle || 'Professional Beauty Products',
                    productsPageSubtitle: data.data.productsPageSubtitle || 'Explore organic formulas, keratin treatments & styling tools used by our master stylists.',
                    bookingTitle: data.data.bookingTitle || 'Book Your Salon Appointment in 30 Seconds',
                    bookingSubtitle: data.data.bookingSubtitle || 'Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.',
                    bookingSectionImage: data.data.bookingSectionImage || '',
                    bookingPageTitle: data.data.bookingPageTitle || 'Reserve Your Experience',
                    bookingPageSubtitle: data.data.bookingPageSubtitle || 'Select services, pick a specialist, and choose your time',
                    whyChooseTitle: data.data.whyChooseTitle || 'Why Discerning Clients Choose Us',
                    whyChooseSubtitle: data.data.whyChooseSubtitle || 'We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.',
                    testimonialsTitle: data.data.testimonialsTitle || 'What Our Clients Say',
                    testimonialsSubtitle: data.data.testimonialsSubtitle || 'Read real stories from our community of over 12,000 satisfied guests and shoppers.',
                    footerMessage: data.data.footerMessage || 'Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.',
                    footerCopyrightText: data.data.footerCopyrightText || 'All rights reserved. Premium Salon Management & Storefront.',
                    logoUrl: data.data.logoUrl || '',
                    symbol: symbol
                });
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            const docTitle = settings.title || settings.storeName || 'SalonNext';
            if (docTitle) {
                document.title = docTitle;
            }
        }
    }, [settings.title, settings.storeName]);



    const formatPrice = (amount: number) => {
        const sym = settings.symbol || '$';
        return `${sym}${amount.toFixed(2)}`;
    };

    return (
        <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings, formatPrice }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
}
