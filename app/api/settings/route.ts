import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Settings from '@/models/Settings';
import { auth } from '@/auth';
import { checkPermission } from '@/lib/rbac';
import { getCurrencySymbol } from '@/lib/currency';

// GET /api/settings - Get store settings
export async function GET(request: NextRequest) {
    try {
        await connectDB();

        // Check if user is authenticated for full settings access
        const session = await auth();

        // Find the first settings document
        let settings = await Settings.findOne();

        if (!settings) {
            settings = await Settings.create({
                storeName: 'SalonNext',
                title: 'SalonNext - Salon Management System',
                currency: 'USD',
                timezone: 'UTC',
                taxRate: 0,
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
                shippingFee: 15,
                bookingSectionImage: '',
                bookingPageTitle: 'Reserve Your Experience',
                bookingPageSubtitle: 'Select services, pick a specialist, and choose your time',
                whyChooseTitle: 'Why Discerning Clients Choose Us',
                whyChooseSubtitle: 'We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.',
                testimonialsTitle: 'What Our Clients Say',
                testimonialsSubtitle: 'Read real stories from our community of over 12,000 satisfied guests and shoppers.',
                footerMessage: 'Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.',
                footerCopyrightText: 'All rights reserved. Premium Salon Management & Storefront.'
            });
        }

        // If not authenticated, only return basic public info
        if (!session) {
            return NextResponse.json({
                success: true,
                data: {
                    storeName: settings.storeName,
                    title: settings.title || settings.storeName || 'SalonNext',
                    logoUrl: settings.logoUrl,
                    address: settings.address,
                    phone: settings.phone,
                    email: settings.email,
                    website: settings.website,
                    businessHours: settings.businessHours,
                    currency: settings.currency,
                    symbol: getCurrencySymbol(settings.currency || 'USD'),
                    timezone: settings.timezone,
                    taxRate: settings.taxRate,
                    shippingFee: settings.shippingFee,
                    productAlertQuantity: settings.productAlertQuantity ?? 5,
                    servicesPageTitle: settings.servicesPageTitle,
                    servicesPageSubtitle: settings.servicesPageSubtitle,
                    productsPageTitle: settings.productsPageTitle,
                    productsPageSubtitle: settings.productsPageSubtitle,
                    bookingPageTitle: settings.bookingPageTitle,
                    bookingPageSubtitle: settings.bookingPageSubtitle
                }
            });
        }

        // If authenticated, check for settings view permission before returning full data
        const permissionError = await checkPermission(request, 'settings', 'view');
        if (permissionError) return permissionError;

        const settingsData = settings.toObject ? settings.toObject() : settings;
        return NextResponse.json({
            success: true,
            data: {
                ...settingsData,
                symbol: getCurrencySymbol(settings.currency || 'USD')
            }
        });
    } catch (error: any) {
        console.error('Error fetching settings:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

// PUT /api/settings - Update store settings
export async function PUT(request: NextRequest) {
    try {
        const session = await auth();
        if (!session) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            );
        }

        await connectDB();

        // Check Permissions
        // Settings edit uses 'edit' permission
        const permissionError = await checkPermission(request, 'settings', 'edit');
        if (permissionError) return permissionError;

        const body = await request.json();

        // Update the first document found (singleton pattern)
        // upsert: true ensures it creates one if it doesn't exist (though GET handles creation usually)
        const settings = await Settings.findOneAndUpdate(
            {},
            body,
            { new: true, upsert: true, runValidators: true }
        );

        return NextResponse.json({ success: true, data: settings });
    } catch (error: any) {
        console.error('Error updating settings:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
