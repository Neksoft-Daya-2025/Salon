"use client";

import { useEffect, useState } from "react";
import { Globe, Save } from "lucide-react";
import FormInput, { FormButton } from "@/components/dashboard/FormInput";
import PermissionGate from "@/components/PermissionGate";
import { useSettings } from "@/components/providers/SettingsProvider";

interface WebsiteSettingsState {
    headerNotice: string;
    address: string;
    phone: string;
    businessHours: string;
    logoUrl: string;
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
    shippingFee: number;
    whyChooseTitle: string;
    whyChooseSubtitle: string;
    testimonialsTitle: string;
    testimonialsSubtitle: string;
    footerMessage: string;
    footerCopyrightText: string;
}

const readFileAsDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
});

export default function WebsiteSettingsPage() {
    const { refreshSettings } = useSettings();
    const [settings, setSettings] = useState<WebsiteSettingsState>({
        headerNotice: "Special 20% Off First Online Appointment",
        address: "742 Fifth Ave, New York",
        phone: "+1 (800) 555-SALON",
        businessHours: "Mon - Sat: 9:00 AM - 8:00 PM",
        logoUrl: "",
        heroBadgeText: "Rated 4.9/5 by 12,000+ happy clients",
        heroTitle: "Elevate Your Beauty & Experience Pure Luxury",
        heroSubtitle: "Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.",
        heroPrimaryButtonText: "Book Appointment",
        heroSecondaryButtonText: "Shop Products",
        heroImages: [],
        servicesTitle: "Popular Salon & Spa Services",
        servicesSubtitle: "Tailored pampering crafted by industry experts using medical-grade organic products.",
        servicesPageTitle: "Luxury Salon & Spa Treatments",
        servicesPageSubtitle: "Crafted by master stylists & skin therapists using medical-grade organic products.",
        productsTitle: "Shop Professional Beauty Products",
        productsSubtitle: "Same premium products used by our master stylists. Delivered right to your home.",
        productsPageTitle: "Professional Beauty Products",
        productsPageSubtitle: "Explore organic formulas, keratin treatments & styling tools used by our master stylists.",
        bookingTitle: "Book Your Salon Appointment in 30 Seconds",
        bookingSubtitle: "Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.",
        bookingSectionImage: "",
        bookingPageTitle: "Reserve Your Experience",
        bookingPageSubtitle: "Select services, pick a specialist, and choose your time",
        shippingFee: 15,
        whyChooseTitle: "Why Discerning Clients Choose Us",
        whyChooseSubtitle: "We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.",
        testimonialsTitle: "What Our Clients Say",
        testimonialsSubtitle: "Read real stories from our community of over 12,000 satisfied guests and shoppers.",
        footerMessage: "Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.",
        footerCopyrightText: "All rights reserved. Premium Salon Management & Storefront.",
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch("/api/settings");
            const data = await res.json();
            if (data.success) {
                setSettings({
                    headerNotice: data.data.headerNotice || "Special 20% Off First Online Appointment",
                    address: data.data.address || "742 Fifth Ave, New York",
                    phone: data.data.phone || "+1 (800) 555-SALON",
                    businessHours: data.data.businessHours || "Mon - Sat: 9:00 AM - 8:00 PM",
                    logoUrl: data.data.logoUrl || "",
                    heroBadgeText: data.data.heroBadgeText || "Rated 4.9/5 by 12,000+ happy clients",
                    heroTitle: data.data.heroTitle || "Elevate Your Beauty & Experience Pure Luxury",
                    heroSubtitle: data.data.heroSubtitle || "Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.",
                    heroPrimaryButtonText: data.data.heroPrimaryButtonText || "Book Appointment",
                    heroSecondaryButtonText: data.data.heroSecondaryButtonText || "Shop Products",
                    heroImages: Array.isArray(data.data.heroImages) ? data.data.heroImages : [],
                    shippingFee: typeof data.data.shippingFee === 'number' ? data.data.shippingFee : 15,
                    servicesTitle: data.data.servicesTitle || "Popular Salon & Spa Services",
                    servicesSubtitle: data.data.servicesSubtitle || "Tailored pampering crafted by industry experts using medical-grade organic products.",
                    servicesPageTitle: data.data.servicesPageTitle || "Luxury Salon & Spa Treatments",
                    servicesPageSubtitle: data.data.servicesPageSubtitle || "Crafted by master stylists & skin therapists using medical-grade organic products.",
                    productsTitle: data.data.productsTitle || "Shop Professional Beauty Products",
                    productsSubtitle: data.data.productsSubtitle || "Same premium products used by our master stylists. Delivered right to your home.",
                    productsPageTitle: data.data.productsPageTitle || "Professional Beauty Products",
                    productsPageSubtitle: data.data.productsPageSubtitle || "Explore organic formulas, keratin treatments & styling tools used by our master stylists.",
                    bookingTitle: data.data.bookingTitle || "Book Your Salon Appointment in 30 Seconds",
                    bookingSubtitle: data.data.bookingSubtitle || "Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.",
                    bookingSectionImage: data.data.bookingSectionImage || "",
                    bookingPageTitle: data.data.bookingPageTitle || "Reserve Your Experience",
                    bookingPageSubtitle: data.data.bookingPageSubtitle || "Select services, pick a specialist, and choose your time",
                    whyChooseTitle: data.data.whyChooseTitle || "Why Discerning Clients Choose Us",
                    whyChooseSubtitle: data.data.whyChooseSubtitle || "We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.",
                    testimonialsTitle: data.data.testimonialsTitle || "What Our Clients Say",
                    testimonialsSubtitle: data.data.testimonialsSubtitle || "Read real stories from our community of over 12,000 satisfied guests and shoppers.",
                    footerMessage: data.data.footerMessage || "Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.",
                    footerCopyrightText: data.data.footerCopyrightText || "All rights reserved. Premium Salon Management & Storefront.",
                });
            }
        } catch (error) {
            console.error("Error fetching website settings:", error);
            setMessage({ type: "error", text: "Failed to load website settings" });
        } finally {
            setLoading(false);
        }
    };

    const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        try {
            const uploadedImages = await Promise.all(files.map((file) => readFileAsDataUrl(file)));
            setSettings((prev) => ({ ...prev, heroImages: [...prev.heroImages, ...uploadedImages] }));
            e.target.value = "";
        } catch (error) {
            console.error("Error uploading hero images:", error);
            setMessage({ type: "error", text: "Failed to upload hero images" });
        }
    };

    const removeHeroImage = (index: number) => {
        setSettings((prev) => ({
            ...prev,
            heroImages: prev.heroImages.filter((_, imageIndex) => imageIndex !== index),
        }));
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const uploadedLogo = await readFileAsDataUrl(file);
            setSettings((prev) => ({ ...prev, logoUrl: uploadedLogo }));
            e.target.value = "";
        } catch (error) {
            console.error("Error uploading logo:", error);
            setMessage({ type: "error", text: "Failed to upload logo" });
        }
    };

    const handleBookingSectionImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const uploadedImage = await readFileAsDataUrl(file);
            setSettings((prev) => ({ ...prev, bookingSectionImage: uploadedImage }));
            e.target.value = "";
        } catch (error) {
            console.error("Error uploading booking section image:", error);
            setMessage({ type: "error", text: "Failed to upload booking section image" });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: "", text: "" });

        try {
            const res = await fetch("/api/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(settings),
            });
            const data = await res.json();

            if (data.success) {
                await refreshSettings();
                setMessage({ type: "success", text: "Website settings saved successfully!" });
            } else {
                setMessage({ type: "error", text: data.error || "Failed to save website settings" });
            }
        } catch (error) {
            console.error("Error saving website settings:", error);
            setMessage({ type: "error", text: "Failed to save website settings" });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-900 border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto p-6">
            <div className="mb-8">
                <div className="flex items-center gap-2 mb-2">
                    <Globe className="w-6 h-6 text-blue-900" />
                    <h1 className="text-2xl font-bold text-gray-900">Website Settings</h1>
                </div>
                <p className="text-gray-500">Manage the public storefront content, hero banner, and section copy.</p>
            </div>

            {message.text && (
                <div className={`p-4 rounded-lg mb-6 ${message.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Header & Brand</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Header Notice" value={settings.headerNotice} onChange={(e) => setSettings({ ...settings, headerNotice: e.target.value })} placeholder="Special offer notice" />
                        <FormInput label="Header Phone" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} placeholder="+1 (800) 555-SALON" />
                        <FormInput label="Business Hours (Header & Footer)" value={settings.businessHours} onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })} placeholder="Mon - Sat: 9:00 AM - 8:00 PM" />
                        <FormInput label="Header Address" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="742 Fifth Ave, New York" />
                        <FormInput label="Default Shipping Fee" value={settings.shippingFee.toString()} onChange={(e) => setSettings({ ...settings, shippingFee: parseFloat(e.target.value) || 0 })} type="number" min="0" placeholder="15" />
                    </div>

                    <div className="mt-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Header Logo</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        <p className="text-xs text-gray-500 mt-2">Upload a logo to replace the default icon in the header.</p>

                        {settings.logoUrl && (
                            <div className="mt-4 flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <img src={settings.logoUrl} alt="Header logo preview" className="h-16 w-16 object-contain rounded-lg bg-white p-2" />
                                <button
                                    type="button"
                                    onClick={() => setSettings((prev) => ({ ...prev, logoUrl: "" }))}
                                    className="rounded-full border border-red-200 px-3 py-1 text-sm font-semibold text-red-600 hover:bg-red-50"
                                >
                                    Remove Logo
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Hero Section</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Hero Badge Text" value={settings.heroBadgeText} onChange={(e) => setSettings({ ...settings, heroBadgeText: e.target.value })} placeholder="Rated 4.9/5 by happy clients" />
                        <FormInput label="Hero Title" value={settings.heroTitle} onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })} placeholder="Your hero headline" />
                        <FormInput label="Hero Subtitle" value={settings.heroSubtitle} onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })} placeholder="Short description" />
                        <FormInput label="Hero Primary Button Text" value={settings.heroPrimaryButtonText} onChange={(e) => setSettings({ ...settings, heroPrimaryButtonText: e.target.value })} placeholder="Book Appointment" />
                        <FormInput label="Hero Secondary Button Text" value={settings.heroSecondaryButtonText} onChange={(e) => setSettings({ ...settings, heroSecondaryButtonText: e.target.value })} placeholder="Shop Products" />
                    </div>

                    <div className="mt-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Hero Slider Images</label>
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleHeroImageUpload}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        <p className="text-xs text-gray-500 mt-2">Upload one or more images for the hero slider. Leave empty to use the default image.</p>

                        {settings.heroImages.length > 0 && (
                            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {settings.heroImages.map((image, index) => (
                                    <div key={`${image}-${index}`} className="relative border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                                        <img src={image} alt={`Hero preview ${index + 1}`} className="w-full h-32 object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeHeroImage(index)}
                                            className="absolute top-2 right-2 rounded-full bg-white/90 px-2 py-1 text-xs font-semibold text-red-600 shadow-sm hover:bg-white"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Booking Section</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Booking Section Title" value={settings.bookingTitle} onChange={(e) => setSettings({ ...settings, bookingTitle: e.target.value })} placeholder="Book appointment" />
                        <FormInput label="Booking Section Subtitle" value={settings.bookingSubtitle} onChange={(e) => setSettings({ ...settings, bookingSubtitle: e.target.value })} placeholder="Short description" />
                    </div>

                    <div className="mt-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Instant Online Reservation Image</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleBookingSectionImageUpload}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        <p className="text-xs text-gray-500 mt-2">Upload an image to replace the booking form preview on the homepage.</p>

                        {settings.bookingSectionImage && (
                            <div className="mt-4 flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <img src={settings.bookingSectionImage} alt="Booking section preview" className="h-24 w-24 rounded-lg object-cover" />
                                <button
                                    type="button"
                                    onClick={() => setSettings((prev) => ({ ...prev, bookingSectionImage: "" }))}
                                    className="rounded-full border border-red-200 px-3 py-1 text-sm font-semibold text-red-600 hover:bg-red-50"
                                >
                                    Remove Image
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Section Content</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Services Section Title" value={settings.servicesTitle} onChange={(e) => setSettings({ ...settings, servicesTitle: e.target.value })} placeholder="Popular services" />
                        <FormInput label="Services Section Subtitle" value={settings.servicesSubtitle} onChange={(e) => setSettings({ ...settings, servicesSubtitle: e.target.value })} placeholder="Short description" />
                        <FormInput label="Products Section Title" value={settings.productsTitle} onChange={(e) => setSettings({ ...settings, productsTitle: e.target.value })} placeholder="Shop products" />
                        <FormInput label="Products Section Subtitle" value={settings.productsSubtitle} onChange={(e) => setSettings({ ...settings, productsSubtitle: e.target.value })} placeholder="Short description" />
                        <FormInput label="Why Choose Section Title" value={settings.whyChooseTitle} onChange={(e) => setSettings({ ...settings, whyChooseTitle: e.target.value })} placeholder="Why choose us" />
                        <FormInput label="Why Choose Section Subtitle" value={settings.whyChooseSubtitle} onChange={(e) => setSettings({ ...settings, whyChooseSubtitle: e.target.value })} placeholder="Short description" />
                        <FormInput label="Testimonials Section Title" value={settings.testimonialsTitle} onChange={(e) => setSettings({ ...settings, testimonialsTitle: e.target.value })} placeholder="Testimonials" />
                        <FormInput label="Testimonials Section Subtitle" value={settings.testimonialsSubtitle} onChange={(e) => setSettings({ ...settings, testimonialsSubtitle: e.target.value })} placeholder="Short description" />
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Storefront Page Content</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Services Page Title" value={settings.servicesPageTitle} onChange={(e) => setSettings({ ...settings, servicesPageTitle: e.target.value })} placeholder="Services page headline" />
                        <FormInput label="Services Page Subtitle" value={settings.servicesPageSubtitle} onChange={(e) => setSettings({ ...settings, servicesPageSubtitle: e.target.value })} placeholder="Services page description" />
                        <FormInput label="Products Page Title" value={settings.productsPageTitle} onChange={(e) => setSettings({ ...settings, productsPageTitle: e.target.value })} placeholder="Products page headline" />
                        <FormInput label="Products Page Subtitle" value={settings.productsPageSubtitle} onChange={(e) => setSettings({ ...settings, productsPageSubtitle: e.target.value })} placeholder="Products page description" />
                        <FormInput label="Appointment Book Page Title" value={settings.bookingPageTitle} onChange={(e) => setSettings({ ...settings, bookingPageTitle: e.target.value })} placeholder="Booking page headline" />
                        <FormInput label="Appointment Book Page Subtitle" value={settings.bookingPageSubtitle} onChange={(e) => setSettings({ ...settings, bookingPageSubtitle: e.target.value })} placeholder="Booking page description" />
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Footer</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput label="Footer Message" value={settings.footerMessage} onChange={(e) => setSettings({ ...settings, footerMessage: e.target.value })} placeholder="Short footer message" />
                        <FormInput label="Footer Copyright Text" value={settings.footerCopyrightText} onChange={(e) => setSettings({ ...settings, footerCopyrightText: e.target.value })} placeholder="Copyright message" />
                    </div>
                </div>

                <div className="flex justify-end">
                    <PermissionGate resource="websiteSettings" action="edit">
                        <FormButton type="submit" loading={saving} icon={<Save className="w-5 h-5" />}>
                            Save Website Settings
                        </FormButton>
                    </PermissionGate>
                </div>
            </form>
        </div>
    );
}
