"use client";

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    Legend
} from "recharts";
import { useSettings } from "@/components/providers/SettingsProvider";
import { Scissors, Package } from "lucide-react";

interface ServiceRevenueChartProps {
    data: {
        name: string;
        revenue: number;
        count: number;
    }[];
}

const COLORS = [
    '#1e3a8a', // Deep Blue
    '#0d9488', // Teal
    '#7c3aed', // Purple
    '#ea580c', // Orange
    '#0284c7', // Sky Blue
    '#db2777'  // Pink
];

export default function ServiceRevenueChart({ data }: ServiceRevenueChartProps) {
    const { settings } = useSettings();
    const displayData = data.slice(0, 6);
    const totalRevenue = displayData.reduce((acc, curr) => acc + curr.revenue, 0);

    return (
        <div className="bg-white rounded-[5px] shadow-xs border border-gray-200 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="p-1 bg-teal-100 text-teal-900 rounded-[4px]">
                            <Scissors className="w-4 h-4" />
                        </span>
                        <h3 className="text-base font-bold text-gray-900">Top Services & Packages</h3>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">30-day top revenue generating salon offerings</p>
                </div>
                <div className="text-right">
                    <span className="text-[11px] text-gray-400 font-medium uppercase">Catalog Share</span>
                    <p className="text-sm font-black text-gray-900">{settings.symbol}{totalRevenue.toLocaleString()}</p>
                </div>
            </div>

            {displayData.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-gray-400 text-xs gap-2">
                    <Scissors className="w-8 h-8 opacity-40" />
                    <p>No service invoice data recorded yet for this period.</p>
                </div>
            ) : (
                <div className="h-64 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={displayData}
                                cx="50%"
                                cy="50%"
                                innerRadius={58}
                                outerRadius={82}
                                paddingAngle={4}
                                dataKey="revenue"
                            >
                                {displayData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#ffffff',
                                    borderRadius: '5px',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
                                    fontSize: '12px',
                                    padding: '8px 12px',
                                }}
                                formatter={(value: any) => [
                                    `${settings.symbol}${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                                    'Revenue'
                                ]}
                            />
                            <Legend
                                verticalAlign="bottom"
                                height={38}
                                iconType="circle"
                                formatter={(value) => <span className="text-[11px] font-semibold text-gray-700">{value}</span>}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Total Top Services Tracked: <strong className="text-gray-900">{displayData.length}</strong></span>
                <span className="text-blue-900 font-bold hover:underline cursor-pointer">View Analytics →</span>
            </div>
        </div>
    );
}
