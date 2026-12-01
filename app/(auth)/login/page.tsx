'use client';

import "@/app/globals.css";

import { useState, useEffect, FormEvent } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Sparkles,
    ShieldCheck,
    Calendar,
    Scissors,
    TrendingUp,
    ArrowLeft
} from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [storeName, setStoreName] = useState('SalonNext');
    const [logo, setLogo] = useState('');
    const [filledDemo, setFilledDemo] = useState(false);
    const showDemoCredentials = process.env.NEXT_PUBLIC_DEMO !== 'false';

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/settings');
            const data = await res.json();
            if (data.success && data.data) {
                if (data.data.storeName) {
                    setStoreName(data.data.storeName);
                    document.title = `${data.data.title || data.data.storeName} - Admin Sign In`;
                }
                if (data.data.logoUrl) {
                    setLogo(data.data.logoUrl);
                }
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const result = await signIn('credentials', {
                email,
                password,
                redirect: false,
            });

            if (result?.error) {
                setError('Invalid email or password. Please verify your credentials.');
                setLoading(false);
                return;
            }

            router.push('/dashboard');
            router.refresh();
        } catch (error) {
            setError('An unexpected error occurred. Please try again.');
            setLoading(false);
        }
    };

    const fillDemoCredentials = () => {
        setEmail('admin@example.com');
        setPassword('Admin123!');
        setFilledDemo(true);
        setError('');
        setTimeout(() => setFilledDemo(false), 2500);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-indigo-50/30 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden selection:bg-indigo-600 selection:text-white">
            {/* Ambient Background Gradient Glows (Light Theme) */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute -top-32 -left-32 w-[32rem] h-[32rem] bg-indigo-200/40 rounded-full blur-[130px]" />
                <div className="absolute top-1/2 -right-32 w-[34rem] h-[34rem] bg-blue-200/35 rounded-full blur-[140px]" />
                <div className="absolute -bottom-32 left-1/3 w-[30rem] h-[30rem] bg-purple-200/30 rounded-full blur-[130px]" />
                <div className="absolute inset-0 bg-[radial-gradient(#94a3b833_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />
            </div>

            {/* Top Navigation Back to Storefront */}
            <div className="absolute top-6 left-6 z-20">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-sm text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-white hover:shadow transition-all group"
                >
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                    <span>Return to Storefront</span>
                </Link>
            </div>

            {/* Main Login Card */}
            <div className="relative w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white border border-slate-200/90 shadow-[0_20px_70px_-15px_rgba(15,23,42,0.08)] z-10">
                <div className="grid lg:grid-cols-12 min-h-[640px]">
                    {/* Left Showcase Brand Panel (Light luxury tone) */}
                    <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-blue-50/50 border-r border-slate-200/70 overflow-hidden">
                        {/* Decorative Subdued Glow */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/40 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-200/30 rounded-full blur-3xl pointer-events-none" />

                        {/* Top: Brand Header */}
                        <div className="relative z-10 space-y-6">
                            <div className="flex items-center gap-3.5">
                                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center shrink-0">
                                    <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center overflow-hidden p-1.5">
                                        {logo ? (
                                            <img src={logo} alt={storeName} className="w-full h-full object-contain" />
                                        ) : (
                                            <Sparkles className="w-5 h-5 text-indigo-600" />
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">{storeName}</h2>
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        Salon Management Suite
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                                    Elevate beauty care & streamline operations.
                                </h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    Manage client bookings, staff scheduling, point of sale, and product inventory from a unified, modern console.
                                </p>
                            </div>

                            {/* Feature Cards Showcase */}
                            <div className="space-y-3 pt-2">
                                <div className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/80 hover:bg-white border border-slate-200/70 shadow-sm transition-all">
                                    <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
                                        <Calendar className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-semibold text-slate-900">Smart Booking & Calendar</h4>
                                        <p className="text-[11px] text-slate-500 mt-0.5">Automated time slots, stylist dispatching & instant confirmations.</p>
                                    </div>
                                </div>

                                <div className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/80 hover:bg-white border border-slate-200/70 shadow-sm transition-all">
                                    <div className="p-2 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 shrink-0">
                                        <Scissors className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-semibold text-slate-900">Modern POS & Invoicing</h4>
                                        <p className="text-[11px] text-slate-500 mt-0.5">Deposits, split payments, receipts, and product sales in one tap.</p>
                                    </div>
                                </div>

                                <div className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/80 hover:bg-white border border-slate-200/70 shadow-sm transition-all">
                                    <div className="p-2 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 shrink-0">
                                        <TrendingUp className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-semibold text-slate-900">Performance & Analytics</h4>
                                        <p className="text-[11px] text-slate-500 mt-0.5">Real-time revenue, staff commission reports & inventory alerts.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Bottom: Trust & Encryption */}
                        <div className="relative z-10 pt-6 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                <span className="font-medium">256-Bit SSL Encrypted & Protected</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">v2.5 Pro</span>
                        </div>
                    </div>

                    {/* Right Login Form Panel (Pure Crisp White) */}
                    <div className="lg:col-span-7 flex flex-col justify-center p-8 sm:p-12 lg:p-14 bg-white">
                        <div className="max-w-md w-full mx-auto space-y-7">
                            {/* Mobile Logo & Header */}
                            <div className="text-center lg:text-left space-y-2">
                                <div className="lg:hidden inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-0.5 shadow-md shadow-indigo-500/20 mb-3 mx-auto">
                                    <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center overflow-hidden p-2">
                                        {logo ? (
                                            <img src={logo} alt={storeName} className="w-full h-full object-contain" />
                                        ) : (
                                            <Sparkles className="w-6 h-6 text-indigo-600" />
                                        )}
                                    </div>
                                </div>
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                                    Admin Sign In
                                </h1>
                                <p className="text-sm text-slate-500">
                                    Enter your authorized credentials to access your administrative workspace.
                                </p>
                            </div>

                            {/* Error Alert */}
                            {error && (
                                <div className="p-3.5 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                                    <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
                                    <div className="flex-1 font-medium">{error}</div>
                                </div>
                            )}

                            {/* Form */}
                            <form onSubmit={handleSubmit} className="space-y-5">
                                {/* Email Field */}
                                <div className="space-y-1.5">
                                    <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                                        Email Address
                                    </label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                                            <Mail className="w-4 h-4" />
                                        </div>
                                        <input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            autoComplete="email"
                                            placeholder="admin@example.com"
                                            className="w-full pl-10 pr-4 py-3 bg-slate-50/60 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Password Field */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                                            Password
                                        </label>
                                    </div>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                                            <Lock className="w-4 h-4" />
                                        </div>
                                        <input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            autoComplete="current-password"
                                            placeholder="••••••••••••"
                                            className="w-full pl-10 pr-11 py-3 bg-slate-50/60 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono tracking-wider placeholder:tracking-normal placeholder:font-sans"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors focus:outline-none"
                                            title={showPassword ? 'Hide password' : 'Show password'}
                                        >
                                            {showPassword ? (
                                                <EyeOff className="w-4 h-4" />
                                            ) : (
                                                <Eye className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Remember Me & Quick Action */}
                                <div className="flex items-center justify-between text-xs pt-1">
                                    <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none group">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={(e) => setRememberMe(e.target.checked)}
                                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20 focus:ring-offset-0 focus:ring-2 cursor-pointer transition-colors"
                                        />
                                        <span className="group-hover:text-slate-900 transition-colors font-medium">Keep me signed in</span>
                                    </label>

                                    {showDemoCredentials && (
                                        <button
                                            type="button"
                                            onClick={fillDemoCredentials}
                                            className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                                filledDemo
                                                    ? 'text-emerald-600'
                                                    : 'text-indigo-600 hover:text-indigo-700'
                                            }`}
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            <span>{filledDemo ? 'Credentials Filled!' : 'Auto-fill Demo'}</span>
                                        </button>
                                    )}
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="relative w-full py-3.5 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:via-indigo-700 hover:to-blue-800 shadow-md shadow-indigo-600/25 hover:shadow-lg hover:shadow-indigo-600/35 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 group overflow-hidden"
                                >
                                    {loading ? (
                                        <>
                                            <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                            <span>Authenticating...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Sign In to Dashboard</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </form>

                            {/* Demo Account Quick Access Card */}
                            {showDemoCredentials && (
                                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                                Quick Demo Account
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={fillDemoCredentials}
                                            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 underline underline-offset-2 transition-colors"
                                        >
                                            Click to apply
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div
                                            onClick={fillDemoCredentials}
                                            className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-sm cursor-pointer transition-all"
                                        >
                                            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">User</div>
                                            <div className="text-slate-800 font-mono truncate mt-0.5">admin@example.com</div>
                                        </div>
                                        <div
                                            onClick={fillDemoCredentials}
                                            className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-sm cursor-pointer transition-all"
                                        >
                                            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Pass</div>
                                            <div className="text-slate-800 font-mono truncate mt-0.5">Admin123!</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Footer */}
                            <div className="text-center pt-2">
                                <p className="text-xs text-slate-400">
                                    © {new Date().getFullYear()} {storeName}. All rights reserved.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
