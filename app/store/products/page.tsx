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
    ShoppingBag,
    Star,
    Sparkles,
    ChevronRight,
    Search,
    Check,
    Heart,
    Loader2,
    SlidersHorizontal
} from 'lucide-react';

interface PublicProductItem {
    _id: string;
    name: string;
    category?: string;
    brand?: string;
    description?: string;
    price: number;
    stock: number;
    image?: string;
}

const DEFAULT_PRODUCTS: PublicProductItem[] = [
    {
        _id: 'p1',
        name: 'Organic Keratin Nourishing Shampoo 500ml',
        category: 'Hair Care',
        brand: 'Botanical Luxury',
        description: 'Sulfate-free restorative shampoo enriched with pure Moroccan Argan oil and keratin protein.',
        price: 42,
        stock: 18,
        image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 'p2',
        name: 'Hydra-Boost Hyaluronic Acid Face Serum',
        category: 'Skin Care',
        brand: 'DermaGlow',
        description: 'Intense moisture hydration formula giving instant radiance, reducing fine lines and redness.',
        price: 58,
        stock: 25,
        image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 'p3',
        name: 'Pro-Salon Ionic Styling Hair Dryer',
        category: 'Styling Tools',
        brand: 'SalonPro FX',
        description: 'Ultra-fast ionic brushless technology drying hair 50% faster while sealing natural shine.',
        price: 135,
        stock: 8,
        image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
    },
    {
        _id: 'p4',
        name: 'Botanical Intensive Hair Repair Mask',
        category: 'Hair Care',
        brand: 'Botanical Luxury',
        description: 'Weekly deep conditioning mask repairing split ends, chemical damage, and frizzy strands.',
        price: 36,
        stock: 14,
        image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80',
    },
];

function ShopContent() {
    const { addToCart } = useCart();
    const { settings } = useSettings();
    const symbol = settings?.symbol || '$';
    const [products, setProducts] = useState<PublicProductItem[]>([]);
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
            setProducts([]);
            setHasMore(true);
        }, 400);

        return () => clearTimeout(timer);
    }, [searchQuery, selectedCategory]);

    // Initial load of categories directly from database
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const res = await fetch('/api/product-categories');
                const data = await res.json();
                if (data.success && Array.isArray(data.data) && data.data.length > 0) {
                    const catNames = data.data.map((c: any) => c.name);
                    setCategories(prev => Array.from(new Set(['All', ...catNames, ...prev])));
                }
            } catch (err) {
                console.error("Error loading categories from database:", err);
            }
        };
        loadCategories();
    }, []);

    useEffect(() => {
        const fetchProducts = async () => {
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

                const res = await fetch(`/api/public/products?${query.toString()}`);
                const data = await res.json();
                if (data.success) {
                    setProducts(prev => isFirstPage ? data.data : [...prev, ...data.data]);
                    if (data.categories && data.categories.length > 0) {
                        setCategories(prev => Array.from(new Set(['All', ...data.categories, ...prev])));
                    }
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

        fetchProducts();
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

    const handleAddToCart = (e: React.MouseEvent, product: PublicProductItem) => {
        e.preventDefault();
        e.stopPropagation();
        addToCart({
            id: product._id,
            type: 'product',
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            quantity: 1,
        });

        setAddedId(product._id);
        setTimeout(() => setAddedId(null), 1800);
    };

    const pageTitle = settings.productsPageTitle || 'Professional Beauty Products';
    const pageSubtitle = settings.productsPageSubtitle || 'Explore organic formulas, keratin treatments & styling tools used by our master stylists.';

    return (
        <div className="space-y-10 py-10">
            {/* Banner */}
            <div className="relative overflow-hidden bg-cover bg-center bg-no-repeat pt-12 pb-16" style={{ backgroundImage: "url('/hero/hero-opt.jpg'), url('/hero/hero.jpg')" }}>
                <div className="absolute inset-0 z-0 bg-slate-900/65 backdrop-blur-[2px]" />
                <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 text-center sm:text-left">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/10 border border-white/20 rounded-full text-xs font-bold text-indigo-200 backdrop-blur-md mb-3">
                        <Sparkles className="w-3.5 h-3.5" /> E-Shop Collection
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
                            placeholder="Search products or brands..."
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

                {/* Products Grid */}
                {loading && products.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 border-dashed">
                        <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
                        <h3 className="font-bold text-slate-900">No products found</h3>
                        <p className="text-xs text-slate-500 mt-1">Try adjusting your search terms or category filters</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {products.map((product) => (
                            <Link
                                key={product._id}
                                href={`/store/products/${product._id}`}
                                className="group bg-white border border-slate-200 hover:border-indigo-900/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                            >
                                <div>
                                    <div className="relative h-56 bg-slate-50 overflow-hidden flex items-center justify-center p-4">
                                        {product.image ? (
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 rounded-xl"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-4xl bg-indigo-50">
                                                🧴
                                            </div>
                                        )}

                                        {/* Product Category Badge */}
                                        {product.category && (
                                            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase text-indigo-900 border border-slate-200 shadow-xs">
                                                {product.category}
                                            </div>
                                        )}

                                        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase text-emerald-800 border border-slate-200 shadow-xs">
                                            In Stock ({product.stock})
                                        </div>

                                        <button
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                            className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-indigo-50 text-slate-400 hover:text-red-500 rounded-full backdrop-blur-md transition-colors shadow-xs"
                                        >
                                            <Heart className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <div className="p-5 space-y-2">
                                        <div className="flex items-center justify-between text-xs font-extrabold">
                                            <div className="flex items-center gap-1.5 overflow-hidden">
                                                <span className="text-indigo-900 font-extrabold uppercase text-[11px] tracking-wider truncate">
                                                    {product.category || 'Product'}
                                                </span>
                                                {product.brand && (
                                                    <span className="text-slate-400 font-medium text-[11px] truncate">
                                                        • {product.brand}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center text-amber-500 space-x-1 shrink-0">
                                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                                <span>4.9</span>
                                            </div>
                                        </div>

                                        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-900 transition-colors line-clamp-1">
                                            {product.name}
                                        </h3>

                                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                            {product.description || 'Professional grade salon product for daily hair and skin nutrition.'}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 mt-4">
                                    <div>
                                        <span className="text-lg font-extrabold text-slate-900">{symbol}{product.price.toFixed(2)}</span>
                                    </div>

                                    <button
                                        onClick={(e) => handleAddToCart(e, product)}
                                        className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all ${
                                            addedId === product._id
                                                ? 'bg-emerald-800 text-white shadow-md'
                                                : 'bg-indigo-900 hover:bg-indigo-800 text-white shadow-xs'
                                        }`}
                                    >
                                        {addedId === product._id ? (
                                            <>
                                                <Check className="w-4 h-4" />
                                                <span>Added!</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag className="w-4 h-4" />
                                                <span>Add to Cart</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </Link>
                        ))}
                        </div>

                        <div className="mt-6 text-center">
                            {loadingMore && (
                                <div className="text-sm text-slate-500">Loading more products…</div>
                            )}
                            {!hasMore && !loadingMore && (
                                <div className="text-sm text-slate-500">You’ve reached the end of the product list.</div>
                            )}
                            {hasMore && !loadingMore && (
                                <button
                                    onClick={() => setPage((prev) => prev + 1)}
                                    className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-indigo-900 text-white text-sm font-semibold shadow-sm hover:bg-indigo-800 transition"
                                >
                                    Load more products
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

export default function ShopPage() {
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
                        <ShopContent />
                    </Suspense>
                </main>
                <Footer />
            </div>
        </CartProvider>
    );
}
