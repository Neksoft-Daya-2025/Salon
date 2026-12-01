'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Star, Sparkles, ChevronRight, Check, Heart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/components/providers/SettingsProvider';

export interface PublicProductItem {
    _id: string;
    name: string;
    category?: string;
    brand?: string;
    description?: string;
    price: number;
    stock: number;
    image?: string;
}

interface FeaturedProductsProps {
    products?: PublicProductItem[];
    settings?: {
        productsTitle?: string;
        productsSubtitle?: string;
        symbol?: string;
    };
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

export default function FeaturedProducts({ products, settings }: FeaturedProductsProps) {
    const displayProducts = products && products.length > 0 ? products : DEFAULT_PRODUCTS;
    const { addToCart } = useCart();
    const [addedId, setAddedId] = useState<string | null>(null);

    let globalSymbol = '$';
    try {
        const { settings: globalSettings } = useSettings();
        if (globalSettings?.symbol) globalSymbol = globalSettings.symbol;
    } catch {
        // fallback
    }
    const symbol = settings?.symbol || globalSymbol;

    const handleAddToCart = (product: PublicProductItem) => {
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

    return (
        <section className="py-20 bg-white text-slate-900 relative border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-8">
                
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
                    <div>
                        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-extrabold text-indigo-900 mb-3">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Salon E-Store</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                            {settings?.productsTitle || 'Shop Professional Beauty Products'}
                        </h2>
                        <p className="text-slate-600 mt-2 max-w-xl text-sm font-medium">
                            {settings?.productsSubtitle || 'Same premium products used by our master stylists. Delivered right to your home.'}
                        </p>
                    </div>

                    <Link
                        href="/store/products"
                        className="mt-4 md:mt-0 inline-flex items-center space-x-1 text-sm font-extrabold text-indigo-900 hover:text-indigo-800 transition-colors"
                    >
                        <span>Explore Full E-Shop</span>
                        <ChevronRight className="w-4 h-4" />
                    </Link>
                </div>

                {/* Products Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {displayProducts.map((product) => (
                        <Link
                            key={product._id}
                            href={`/store/products/${product._id}`}
                            className="group bg-white border border-slate-200 hover:border-indigo-900/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                        >
                            <div>
                                {/* Product Image */}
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

                                    {/* Stock Badge */}
                                    <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase text-emerald-800 border border-slate-200 shadow-xs">
                                        In Stock ({product.stock})
                                    </div>

                                    {/* Wishlist Button */}
                                    <button
                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                        className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-indigo-50 text-slate-400 hover:text-red-500 rounded-full backdrop-blur-md transition-colors shadow-xs"
                                    >
                                        <Heart className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Details */}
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

                            {/* Card Action */}
                            <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 mt-4">
                                <div>
                                    <span className="text-lg font-extrabold text-slate-900">{symbol}{product.price.toFixed(2)}</span>
                                </div>

                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleAddToCart(product);
                                    }}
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
            </div>
        </section>
    );
}
