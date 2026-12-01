'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import Navbar from '@/components/store/Navbar';
import CategoryScroller from '@/components/store/CategoryScroller';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import { CartProvider } from '@/context/CartContext';
import { useSettings } from '@/components/providers/SettingsProvider';
import {
    Scissors,
    Sparkles,
    Calendar,
    Clock,
    Search,
    ChevronRight,
    Check,
    Loader2,
    ShoppingBag,
    Star
} from 'lucide-react';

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

function ServicesContent() {
    const { addToCart } = useCart();
    const { settings } = useSettings();
    const symbol = settings?.symbol || '$';
    const [services, setServices] = useState<PublicServiceItem[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
    const [addedId, setAddedId] = useState<string | null>(null);
    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
            setPage(1);
            setServices([]);
            setHasMore(true);
        }, 400);

        return () => clearTimeout(timer);
    }, [searchQuery, selectedCategory]);

    useEffect(() => {
        const fetchServices = async () => {
            const isFirstPage = page === 1;
            if (isFirstPage) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }

            try {
                const query = new URLSearchParams();
                query.append('page', page.toString());
                query.append('limit', '12');
                if (debouncedSearchQuery) query.append('search', debouncedSearchQuery);
                if (selectedCategory && selectedCategory !== 'All') query.append('category', selectedCategory);

                const res = await fetch(`/api/public/services?${query.toString()}`);
                const data = await res.json();
                if (data.success) {
                    setServices(prev => isFirstPage ? data.data : [...prev, ...data.data]);
                    const cats = (data.categories || []).map((c: any) => typeof c === 'object' ? c.name : c);
                    setCategories(['All', ...Array.from(new Set(cats)) as string[]]);
                    if (data.pagination) {
                        setHasMore(page < data.pagination.pages);
                    }
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
                setLoadingMore(false);
            }
        };

        fetchServices();
    }, [page, selectedCategory, debouncedSearchQuery]);

    useEffect(() => {
        if (!loadMoreRef.current || loading || loadingMore || !hasMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting && hasMore) {
                    setPage((prev) => prev + 1);
                }
            },
            { rootMargin: '200px' }
        );

        observer.observe(loadMoreRef.current);
        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore]);

    const handleAddToCart = (e: React.MouseEvent, service: PublicServiceItem) => {
        e.preventDefault();
        e.stopPropagation();
        const categoryName = typeof service.category === 'object' ? service.category?.name : service.category;
        addToCart({
            id: service._id,
            type: 'service',
            name: service.name,
            price: service.price,
            image: service.image,
            category: categoryName,
            duration: service.duration,
            quantity: 1,
        });

        setAddedId(service._id);
        setTimeout(() => setAddedId(null), 1800);
    };

    const pageTitle = settings.servicesPageTitle || 'Luxury Salon & Spa Treatments';
    const pageSubtitle = settings.servicesPageSubtitle || 'Crafted by master stylists & skin therapists using medical-grade organic products.';

    const filtered = services.filter(s => {
        const catName = typeof s.category === 'object' ? s.category?.name : s.category;
        const matchCat = selectedCategory === 'All' || (catName && catName.toLowerCase().includes(selectedCategory.toLowerCase()));
        const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchCat && matchSearch;
    });

    return (
        <div className="space-y-10 py-10">
            {/* Hero Banner */}
            <div className="relative overflow-hidden bg-cover bg-center bg-no-repeat pt-12 pb-16" style={{ backgroundImage: "url('/hero/hero-opt.jpg'), url('/hero/hero.jpg')" }}>
                <div className="absolute inset-0 z-0 bg-slate-900/65 backdrop-blur-[2px]" />
                <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 text-center sm:text-left">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/10 border border-white/20 rounded-full text-xs font-bold text-indigo-200 backdrop-blur-md mb-3">
                        <Sparkles className="w-3.5 h-3.5" /> Salon & Spa Menu
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                        {pageTitle}
                    </h1>
                    <p className="text-indigo-100 text-sm sm:text-base mt-2 max-w-xl font-medium">
                        {pageSubtitle}
                    </p>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
                {/* Search Bar */}
                <div className="relative max-w-xl mx-auto md:mx-0">
                    <div className="relative flex items-center shadow-sm hover:shadow-md transition-shadow rounded-2xl overflow-hidden border border-slate-200 focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-600/20 bg-white">
                        <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search treatments or therapies..."
                            className="w-full pl-3 pr-10 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                <CategoryScroller
                    categories={categories}
                    selectedCategory={selectedCategory}
                    onSelect={setSelectedCategory}
                />

                {/* Services Grid */}
                {loading && services.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
                        ))}
                    </div>
                ) : services.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 border-dashed">
                        <Scissors className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
                        <h3 className="font-bold text-slate-900">No treatments found</h3>
                        <p className="text-xs text-slate-500 mt-1">Try adjusting your search query or category filters</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {services.map((service) => {
                            const categoryName = typeof service.category === 'object' ? service.category?.name : service.category || 'Treatment';
                            return (
                                <div
                                    key={service._id}
                                    className="group bg-white border border-slate-200 hover:border-indigo-900/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                                >
                                    <div>
                                        {/* Image */}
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
                                        <div className="p-5 space-y-2">
                                            <div className="flex items-center justify-between text-xs text-indigo-900 font-extrabold">
                                                <span className="capitalize">{service.gender || 'Unisex'}</span>
                                                <div className="flex items-center text-amber-500 space-x-1">
                                                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                                    <span>4.9</span>
                                                </div>
                                            </div>

                                            <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-900 transition-colors line-clamp-1">
                                                {service.name}
                                            </h3>

                                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                                {service.description || 'Enjoy our luxury salon experience designed to give you the glow you deserve.'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Action Footer */}
                                    <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 mt-4 gap-2">
                                        <div>
                                            <span className="text-[10px] text-slate-400 block font-medium">Starting at</span>
                                            <span className="text-lg font-extrabold text-indigo-900">{symbol}{service.price}</span>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={(e) => handleAddToCart(e, service)}
                                                className={`p-2.5 rounded-xl text-xs font-bold transition-all ${
                                                    addedId === service._id
                                                        ? 'bg-emerald-700 text-white'
                                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                                                }`}
                                                title="Add Treatment to Cart"
                                            >
                                                {addedId === service._id ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                                            </button>

                                            <Link
                                                href={`/store/book?serviceId=${service._id}`}
                                                className="px-3.5 py-2.5 bg-indigo-900 hover:bg-indigo-800 text-white font-bold rounded-xl text-xs flex items-center space-x-1 transition-all shadow-xs"
                                            >
                                                <Calendar className="w-3.5 h-3.5" />
                                                <span>Book Now</span>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6 text-center">
                        {loadingMore && (
                            <div className="text-sm text-slate-500">Loading more treatments…</div>
                        )}
                        {!hasMore && !loadingMore && (
                            <div className="text-sm text-slate-500">You’ve reached the end of the service list.</div>
                        )}
                        {hasMore && !loadingMore && (
                            <button
                                onClick={() => setPage((prev) => prev + 1)}
                                className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-indigo-900 text-white text-sm font-semibold shadow-sm hover:bg-indigo-800 transition"
                            >
                                Load more treatments
                            </button>
                        )}
                        <div ref={loadMoreRef} className="h-1" />
                    </div>
                </>
            )}
        </div>
    </div>
);
}

export default function StoreServicesPage() {
    return (
        <CartProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
                <Navbar />
                <CartDrawer />
                <main className="flex-grow">
                    <Suspense fallback={
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-900" />
                        </div>
                    }>
                        <ServicesContent />
                    </Suspense>
                </main>
                <Footer />
            </div>
        </CartProvider>
    );
}
