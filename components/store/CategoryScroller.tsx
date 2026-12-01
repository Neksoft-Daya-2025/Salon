'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryScrollerProps {
    categories: string[];
    selectedCategory: string;
    onSelect: (category: string) => void;
}

// Maps category name patterns to emoji icons
const CATEGORY_ICON_MAP: { pattern: RegExp; icon: string }[] = [
    { pattern: /all/i, icon: '✨' },
    { pattern: /hair|styling|barber|balayage|color/i, icon: '💇' },
    { pattern: /skin|skincare|facial|face|derma|glow/i, icon: '🧴' },
    { pattern: /nail|manicure|pedicure|gel/i, icon: '💅' },
    { pattern: /massage|spa|body|relax|aroma/i, icon: '💆' },
    { pattern: /makeup|beauty|cosmetic/i, icon: '💄' },
    { pattern: /medicine|medical|pharma/i, icon: '💊' },
    { pattern: /health\s*care|hospital|clinic/i, icon: '🏥' },
    { pattern: /baby|mom|child|infant|maternity/i, icon: '👶' },
    { pattern: /herbal|organic|natural|plant|ayurved/i, icon: '🌿' },
    { pattern: /pet|animal|vet/i, icon: '🐾' },
    { pattern: /food|nutrition|diet|meal/i, icon: '🍽️' },
    { pattern: /supplement|vitamin|protein/i, icon: '💪' },
    { pattern: /wellness|sexual|intimate/i, icon: '❤️' },
    { pattern: /dental|teeth|oral/i, icon: '🦷' },
    { pattern: /eye|vision|optical/i, icon: '👁️' },
    { pattern: /fitness|gym|exercise|sport/i, icon: '🏋️' },
    { pattern: /wax|thread|laser|removal/i, icon: '✂️' },
    { pattern: /bridal|wedding/i, icon: '👰' },
    { pattern: /beard|shav/i, icon: '🪒' },
    { pattern: /tool|equipment|device/i, icon: '🔧' },
    { pattern: /treatment|therapy/i, icon: '🩺' },
];

function getCategoryIcon(categoryName: string): string {
    for (const entry of CATEGORY_ICON_MAP) {
        if (entry.pattern.test(categoryName)) {
            return entry.icon;
        }
    }
    return '🏷️'; // Default fallback
}

export default function CategoryScroller({
    categories,
    selectedCategory,
    onSelect,
}: CategoryScrollerProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        const el = scrollRef.current;
        if (!el) return;
        const amount = 250;
        el.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
    };

    if (!categories || categories.length === 0) return null;

    return (
        <div className="flex items-center gap-2 w-full max-w-full my-4">
            {/* Left Arrow Button */}
            <button
                onClick={() => scroll('left')}
                className="w-10 h-10 shrink-0 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:border-slate-300 transition-all shadow-xs"
                aria-label="Scroll left"
            >
                <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Scrollable categories container */}
            <div
                ref={scrollRef}
                className="flex items-center gap-3 overflow-x-auto scroll-smooth py-1 px-1 flex-1 scrollbar-none"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {categories.map((cat) => {
                    const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
                    const icon = getCategoryIcon(cat);

                    return (
                        <button
                            key={cat}
                            onClick={() => onSelect(cat)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold whitespace-nowrap transition-all shrink-0 ${
                                isActive
                                    ? 'bg-indigo-900 text-white border-indigo-900 shadow-md'
                                    : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                            }`}
                        >
                            <span className="text-base leading-none">{icon}</span>
                            <span>{cat}</span>
                        </button>
                    );
                })}
            </div>

            {/* Right Arrow Button */}
            <button
                onClick={() => scroll('right')}
                className="w-10 h-10 shrink-0 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:border-slate-300 transition-all shadow-xs"
                aria-label="Scroll right"
            >
                <ChevronRight className="w-5 h-5" />
            </button>
        </div>
    );
}

