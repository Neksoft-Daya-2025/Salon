'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/components/providers/SettingsProvider';
import Navbar from '@/components/store/Navbar';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import { CartProvider } from '@/context/CartContext';
import {
    ShoppingBag,
    Star,
    Sparkles,
    ChevronRight,
    ArrowLeft,
    Check,
    Truck,
    ShieldCheck,
    Award,
    Plus,
    Minus,
    Loader2,
    Heart,
    Share2
} from 'lucide-react';

interface ProductItem {
    _id: string;
    name: string;
    category: string;
    brand?: string;
    description?: string;
    price: number;
    stock: number;
    image?: string;
}

function ProductDetailsContent({ productId }: { productId: string }) {
    const router = useRouter();
    const { addToCart } = useCart();
    const { settings } = useSettings();
    const symbol = settings?.symbol || '$';

    const [product, setProduct] = useState<ProductItem | null>(null);
    const [related, setRelated] = useState<ProductItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [added, setAdded] = useState(false);

    useEffect(() => {
        setLoading(true);
        fetch(`/api/public/products/${productId}`)
            .then(r => r.json())
            .then(d => {
                if (d.success) {
                    setProduct(d.data);
                    setRelated(d.related || []);
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [productId]);

    const handleAddToCart = () => {
        if (!product) return;
        addToCart({
            id: product._id,
            type: 'product',
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            quantity: quantity
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
    };

    const handleBuyNow = () => {
        if (!product) return;
        addToCart({
            id: product._id,
            type: 'product',
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            quantity: quantity
        });
        router.push('/store/checkout');
    };

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-900 mb-3" />
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest animate-pulse">Loading Product Details...</p>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
                <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto text-2xl">
                    🧴
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">Product Not Found</h2>
                <p className="text-slate-500 text-sm">The beauty product you are looking for might have been removed or is unavailable.</p>
                <Link href="/store/products" className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-900 text-white rounded-xl text-sm font-bold shadow-md">
                    <ArrowLeft className="w-4 h-4" /> Back to E-Shop
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-12">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Link href="/" className="hover:text-indigo-900 transition-colors">Home</Link>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link href="/store/products" className="hover:text-indigo-900 transition-colors">Shop</Link>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-slate-900 line-clamp-1">{product.name}</span>
            </div>

            {/* Main Product Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                {/* Product Image Section */}
                <div className="lg:col-span-6 space-y-4">
                    <div className="relative bg-slate-50 rounded-3xl overflow-hidden border border-slate-200 aspect-square flex items-center justify-center p-8 shadow-sm group">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover rounded-2xl group-hover:scale-105 transition-transform duration-500"
                            />
                        ) : (
                            <div className="text-8xl">🧴</div>
                        )}

                        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider text-emerald-800 border border-slate-200 shadow-xs">
                            {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                        </div>

                        <button className="absolute top-4 right-4 p-3 bg-white/90 hover:bg-indigo-50 text-slate-400 hover:text-red-500 rounded-full backdrop-blur-md transition-colors shadow-xs">
                            <Heart className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Product Details Section */}
                <div className="lg:col-span-6 space-y-6">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <span className="px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-900 text-xs font-black uppercase rounded-full tracking-wider">
                                {product.category}
                            </span>
                            {product.brand && (
                                <span className="text-xs font-bold text-slate-500">
                                    Brand: <strong className="text-slate-900">{product.brand}</strong>
                                </span>
                            )}
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                            {product.name}
                        </h1>

                        <div className="flex items-center gap-3 pt-1">
                            <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                                ))}
                            </div>
                            <span className="text-xs font-bold text-slate-600">4.9 / 5.0 (128 reviews)</span>
                        </div>
                    </div>

                    <div className="py-4 border-y border-slate-100 flex items-baseline gap-3">
                        <span className="text-3xl font-black text-indigo-900">{symbol}{product.price.toFixed(2)}</span>
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Taxes included</span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed font-medium">
                        {product.description || 'Professional-grade salon product designed to give your hair and skin optimal nutrition, repair, and long-lasting glow.'}
                    </p>

                    {/* Quantity Selector & Action Buttons */}
                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-4">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-500">Quantity</span>
                            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                                <button
                                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                    className="p-3 text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    <Minus className="w-4 h-4" />
                                </button>
                                <span className="px-4 text-sm font-black text-slate-900">{quantity}</span>
                                <button
                                    onClick={() => setQuantity(q => Math.min(product.stock || 99, q + 1))}
                                    className="p-3 text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <button
                                onClick={handleAddToCart}
                                className={`py-4 px-6 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-md ${
                                    added
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-white border-2 border-indigo-900 text-indigo-900 hover:bg-indigo-50'
                                }`}
                            >
                                {added ? (
                                    <>
                                        <Check className="w-5 h-5" />
                                        <span>Added to Cart!</span>
                                    </>
                                ) : (
                                    <>
                                        <ShoppingBag className="w-5 h-5" />
                                        <span>Add to Cart</span>
                                    </>
                                )}
                            </button>

                            <button
                                onClick={handleBuyNow}
                                className="py-4 px-6 bg-indigo-900 hover:bg-indigo-800 text-white rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-xl hover:-translate-y-0.5"
                            >
                                <Sparkles className="w-5 h-5" />
                                <span>Buy Now / Checkout</span>
                            </button>
                        </div>
                    </div>

                    {/* Salon Guarantees Badges */}
                    <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-center">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                            <Truck className="w-5 h-5 text-indigo-900 mx-auto" />
                            <div className="text-[10px] font-extrabold text-slate-900">Express Delivery</div>
                            <div className="text-[9px] text-slate-400 font-medium">Free on orders {symbol}100+</div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                            <ShieldCheck className="w-5 h-5 text-emerald-700 mx-auto" />
                            <div className="text-[10px] font-extrabold text-slate-900">100% Organic</div>
                            <div className="text-[9px] text-slate-400 font-medium">Master Stylist Line</div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                            <Award className="w-5 h-5 text-amber-500 mx-auto" />
                            <div className="text-[10px] font-extrabold text-slate-900">Authentic</div>
                            <div className="text-[9px] text-slate-400 font-medium">Salon Grade Formula</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Similar Products Grid */}
            <div className="pt-12 border-t border-slate-200 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-black text-indigo-900 mb-2">
                            <Sparkles className="w-3.5 h-3.5" /> Similar Products
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">You May Also Like</h2>
                        <p className="text-slate-500 text-xs font-medium mt-1">Recommended luxury treatments and complementary beauty products</p>
                    </div>
                    <Link href="/store/products" className="text-xs font-extrabold text-indigo-900 hover:text-indigo-800 flex items-center gap-1 shrink-0">
                        Explore Full Shop <ChevronRight className="w-4 h-4" />
                    </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {(related.length > 0 ? related : [
                        { _id: 'p1', name: 'Organic Keratin Nourishing Shampoo 500ml', category: 'Hair Care', brand: 'Botanical Luxury', price: 42, stock: 18, image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80' },
                        { _id: 'p2', name: 'Hydra-Boost Hyaluronic Acid Face Serum', category: 'Skin Care', brand: 'DermaGlow', price: 58, stock: 25, image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80' },
                        { _id: 'p3', name: 'Pro-Salon Ionic Styling Hair Dryer', category: 'Styling Tools', brand: 'SalonPro FX', price: 135, stock: 8, image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80' },
                        { _id: 'p4', name: 'Botanical Intensive Hair Repair Mask', category: 'Hair Care', brand: 'Botanical Luxury', price: 36, stock: 14, image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80' }
                    ].filter(p => p._id !== productId)).slice(0, 4).map((rel) => (
                        <Link
                            key={rel._id}
                            href={`/store/products/${rel._id}`}
                            className="group bg-white border border-slate-200 hover:border-indigo-900/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                        >
                            <div>
                                <div className="relative h-48 bg-slate-50 overflow-hidden flex items-center justify-center p-4">
                                    {rel.image ? (
                                        <img src={rel.image} alt={rel.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 rounded-xl" />
                                    ) : (
                                        <div className="text-4xl">🧴</div>
                                    )}
                                    <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase text-indigo-900 border border-slate-200 shadow-xs">
                                        {rel.category}
                                    </div>
                                </div>
                                <div className="p-4 space-y-1.5">
                                    <div className="flex items-center justify-between text-xs text-indigo-900 font-extrabold">
                                        <span>{rel.brand || rel.category}</span>
                                        <div className="flex items-center text-amber-500 space-x-1">
                                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                            <span className="text-[11px]">4.9</span>
                                        </div>
                                    </div>
                                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-900 transition-colors line-clamp-1">{rel.name}</h3>
                                </div>
                            </div>
                            <div className="p-4 pt-0 flex items-center justify-between border-t border-slate-100 mt-3">
                                <span className="text-sm font-black text-slate-900">{symbol}{rel.price.toFixed(2)}</span>
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        addToCart({
                                            id: rel._id,
                                            type: 'product',
                                            name: rel.name,
                                            price: rel.price,
                                            image: rel.image,
                                            category: rel.category,
                                            quantity: 1
                                        });
                                    }}
                                    className="px-3 py-1.5 bg-indigo-900 hover:bg-indigo-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all shadow-xs"
                                >
                                    <ShoppingBag className="w-3.5 h-3.5" />
                                    <span>Add</span>
                                </button>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);

    return (
        <CartProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
                <Navbar />
                <CartDrawer />
                <main className="flex-grow">
                    <ProductDetailsContent productId={id} />
                </main>
                <Footer />
            </div>
        </CartProvider>
    );
}
