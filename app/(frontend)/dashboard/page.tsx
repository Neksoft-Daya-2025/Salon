import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { connectToDB } from '@/lib/mongodb';
import { initModels } from '@/lib/initModels';
import Product from '@/models/Product';
import Invoice from '@/models/Invoice';
import Appointment from '@/models/Appointment';
import Expense from '@/models/Expense';
import Staff from '@/models/Staff';
import Customer from '@/models/Customer';
import Settings from '@/models/Settings';
import { getCurrencySymbol } from '@/lib/currency';
import AIInsight from '@/components/dashboard/AIInsight';
import DashboardQuickActions from '@/components/dashboard/DashboardQuickActions';
import SalesExpenseChart from '@/components/dashboard/SalesExpenseChart';
import ServiceRevenueChart from '@/components/dashboard/ServiceRevenueChart';
import TodayAppointmentsCard, { AppointmentItem } from '@/components/dashboard/TodayAppointmentsCard';
import StaffLeaderboardCard, { StaffPerformanceItem } from '@/components/dashboard/StaffLeaderboardCard';
import RecentTransactionsCard, { TransactionItem } from '@/components/dashboard/RecentTransactionsCard';
import InventoryAlertCard, { LowStockItem } from '@/components/dashboard/InventoryAlertCard';
import {
    DollarSign,
    Calendar,
    AlertTriangle,
    ShoppingBag,
    TrendingUp,
    Users,
    Activity,
    CreditCard,
    ArrowUpRight,
    ArrowDownRight,
    Wallet,
    Sparkles,
    CheckCircle2
} from 'lucide-react';
import { startOfDay, endOfDay, subDays, startOfMonth, format } from 'date-fns';

export default async function DashboardPage() {
    const session = await auth();

    if (!session) {
        redirect('/login');
    }

    await connectToDB();
    initModels();

    const storeSettings = (await Settings.findOne().lean()) || { currency: 'USD', storeName: 'Salon & Spa' };
    const currencySymbol = getCurrencySymbol(storeSettings.currency);

    // Time ranges
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const last7DaysStart = startOfDay(subDays(now, 6));
    const last30DaysStart = startOfDay(subDays(now, 30));

    // Parallel optimized DB fetches
    const [
        todayInvoices,
        todayExpenses,
        monthInvoices,
        monthExpenses,
        todayAppointmentsList,
        sevenDaysSalesAgg,
        sevenDaysExpensesAgg,
        lowStockProducts,
        totalLowStockCount,
        activeStaffMembers,
        totalCustomerCount,
        recentInvoicesList
    ] = await Promise.all([
        // 1. Today's Invoices (sales & payments)
        Invoice.find({
            date: { $gte: todayStart, $lte: todayEnd },
            status: { $ne: 'cancelled' }
        })
            .populate('customer', 'name phone')
            .populate('staff', 'name')
            .populate('staffAssignments.staff', 'name')
            .lean(),

        // 2. Today's Expenses
        Expense.find({
            date: { $gte: todayStart, $lte: todayEnd }
        }).lean(),

        // 3. Month's Invoices
        Invoice.find({
            date: { $gte: monthStart, $lte: todayEnd },
            status: { $ne: 'cancelled' }
        })
            .populate('staff', 'name')
            .populate('staffAssignments.staff', 'name')
            .lean(),

        // 4. Month's Expenses
        Expense.find({
            date: { $gte: monthStart, $lte: todayEnd }
        }).lean(),

        // 5. Today's Appointments
        Appointment.find({
            date: { $gte: todayStart, $lte: todayEnd }
        })
            .populate('customer', 'name phone')
            .populate('staff', 'name')
            .sort({ startTime: 1 })
            .lean(),

        // 6. 7-Day Sales Aggregation
        Invoice.aggregate([
            {
                $match: {
                    date: { $gte: last7DaysStart, $lte: todayEnd },
                    status: { $ne: 'cancelled' }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    total: { $sum: "$totalAmount" }
                }
            },
            { $sort: { _id: 1 } }
        ]),

        // 7. 7-Day Expenses Aggregation
        Expense.aggregate([
            {
                $match: {
                    date: { $gte: last7DaysStart, $lte: todayEnd }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { _id: 1 } }
        ]),

        // 8. Low Stock Items
        Product.find({
            $expr: { $lte: ["$stock", "$alertQuantity"] },
            status: "active"
        })
            .limit(6)
            .lean(),

        // 9. Total Low Stock Count
        Product.countDocuments({
            $expr: { $lte: ["$stock", "$alertQuantity"] },
            status: "active"
        }),

        // 10. Active Staff
        Staff.find({ isActive: true })
            .select("name designation commissionRate")
            .sort({ name: 1 })
            .lean(),

        // 11. Customer count
        Customer.countDocuments(),

        // 12. Recent Invoices
        Invoice.find()
            .sort({ createdAt: -1 })
            .limit(6)
            .populate('customer', 'name phone')
            .populate('staff', 'name')
            .lean()
    ]);

    // Helpers
    const isCard = (pm: string = "") => /card|visa|master|pos|amex|debit|credit/i.test(pm);

    // 1. Calculate Today Sales & Payments
    let todayGrossSales = 0;
    let todayCashSales = 0;
    let todayCardSales = 0;
    const todayCustomerIds = new Set<string>();

    for (const inv of todayInvoices as any[]) {
        const amount = Number(inv.totalAmount) || 0;
        const paid = Number(inv.amountPaid) || amount;
        todayGrossSales += amount;

        if (isCard(inv.paymentMethod)) {
            todayCardSales += paid;
        } else {
            todayCashSales += paid;
        }

        if (inv.customer?._id || inv.customer) {
            todayCustomerIds.add(String(inv.customer?._id || inv.customer));
        }
    }

    const todayInvoicesCount = todayInvoices.length;
    const avgTicketToday = todayInvoicesCount > 0 ? todayGrossSales / todayInvoicesCount : 0;

    // 2. Calculate Today Expenses & Net Profit
    const todayExpensesTotal = (todayExpenses as any[]).reduce(
        (sum, e) => sum + (Number(e.amount) || 0),
        0
    );
    const todayNetProfit = todayGrossSales - todayExpensesTotal;

    // 3. Calculate Month Stats
    const monthGrossSales = (monthInvoices as any[]).reduce(
        (sum, inv) => sum + (Number(inv.totalAmount) || 0),
        0
    );
    const monthExpensesTotal = (monthExpenses as any[]).reduce(
        (sum, e) => sum + (Number(e.amount) || 0),
        0
    );
    const monthNetProfit = monthGrossSales - monthExpensesTotal;

    // 4. Appointments Pipeline Metrics
    const todayAppointmentsTotal = todayAppointmentsList.length;
    const todayAppointmentsCompleted = (todayAppointmentsList as any[]).filter(
        a => a.status === 'completed'
    ).length;
    const todayAppointmentsUpcoming = (todayAppointmentsList as any[]).filter(
        a => a.status === 'pending' || a.status === 'confirmed'
    ).length;

    // Formatted Appointments for Widget
    const formattedAppointments: AppointmentItem[] = (todayAppointmentsList as any[]).map(a => ({
        id: String(a._id),
        customerName: a.customer?.name || "Walk-in Client",
        customerPhone: a.customer?.phone || "",
        staffName: a.staff?.name || "Unassigned",
        serviceNames: (a.services || []).map((s: any) => s.name).join(" + ") || "Salon Treatment",
        startTime: a.startTime || "—",
        endTime: a.endTime || "",
        totalAmount: Number(a.totalAmount) || 0,
        status: a.status || 'pending'
    }));

    // 5. Staff Performance Leaderboard
    const staffLeaderboard: StaffPerformanceItem[] = (activeStaffMembers as any[]).map(st => {
        const staffIdStr = String(st._id);

        let staffTodayClients = 0;
        let staffTodaySales = 0;

        for (const inv of todayInvoices as any[]) {
            const assigned = (inv.staffAssignments || []).find(
                (a: any) => String(a.staff?._id || a.staff) === staffIdStr
            );
            const isPrimary = String(inv.staff?._id || inv.staff) === staffIdStr;

            if (assigned || isPrimary) {
                staffTodayClients++;
                staffTodaySales += Number(inv.totalAmount) || 0;
            }
        }

        let staffMonthlySales = 0;
        for (const inv of monthInvoices as any[]) {
            const assigned = (inv.staffAssignments || []).find(
                (a: any) => String(a.staff?._id || a.staff) === staffIdStr
            );
            const isPrimary = String(inv.staff?._id || inv.staff) === staffIdStr;

            if (assigned || isPrimary) {
                staffMonthlySales += Number(inv.totalAmount) || 0;
            }
        }

        return {
            id: staffIdStr,
            name: st.name,
            designation: st.designation || "Stylist / Expert",
            todayClients: staffTodayClients,
            todaySales: Math.round(staffTodaySales * 100) / 100,
            monthlySales: Math.round(staffMonthlySales * 100) / 100,
            commissionRate: st.commissionRate || 0,
        };
    });

    // 6. 7-Day Chart Data Map
    const sales7Map = new Map(sevenDaysSalesAgg.map(item => [item._id, item.total]));
    const expenses7Map = new Map(sevenDaysExpensesAgg.map(item => [item._id, item.total]));

    const chart7DaysData = [];
    let totalSalesWeek = 0;
    let totalExpensesWeek = 0;

    for (let i = 6; i >= 0; i--) {
        const d = subDays(now, i);
        const dateStr = format(d, 'yyyy-MM-dd');
        const daySales = sales7Map.get(dateStr) || 0;
        const dayExpenses = expenses7Map.get(dateStr) || 0;

        totalSalesWeek += daySales;
        totalExpensesWeek += dayExpenses;

        chart7DaysData.push({
            name: format(d, 'EEE (dd)'),
            date: dateStr,
            sales: daySales,
            expenses: dayExpenses,
            netProfit: daySales - dayExpenses
        });
    }

    // 7. Top Services & Packages Data (30-day window)
    const serviceDistribution: Record<string, { revenue: number; count: number }> = {};
    for (const inv of monthInvoices as any[]) {
        for (const item of inv.items || []) {
            const itemName = item.name || "Service";
            const itemTotal = Number(item.total) || 0;
            const itemQty = Number(item.quantity) || 1;

            if (!serviceDistribution[itemName]) {
                serviceDistribution[itemName] = { revenue: 0, count: 0 };
            }
            serviceDistribution[itemName].revenue += itemTotal;
            serviceDistribution[itemName].count += itemQty;
        }
    }

    const topServicesData = Object.entries(serviceDistribution)
        .map(([name, data]) => ({ name, revenue: Math.round(data.revenue), count: data.count }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6);

    // 8. Formatted Low Stock Items
    const formattedLowStock: LowStockItem[] = (lowStockProducts as any[]).map(p => ({
        id: String(p._id),
        name: p.name,
        sku: p.sku || "",
        category: p.category?.name || p.category || "",
        stock: Number(p.stock) || 0,
        alertQuantity: Number(p.alertQuantity) || 5,
        price: Number(p.price) || 0,
    }));

    // 9. Formatted Recent Invoices
    const formattedRecentTransactions: TransactionItem[] = (recentInvoicesList as any[]).map(inv => {
        const itemNames = (inv.items || []).map((i: any) => `${i.name}${i.quantity > 1 ? ` (x${i.quantity})` : ''}`).join(", ");
        return {
            id: String(inv._id),
            invoiceNumber: inv.invoiceNumber || String(inv._id).slice(-6),
            customerName: inv.customer?.name || "Walk-in Client",
            itemsSummary: itemNames || "Salon Checkout",
            totalAmount: Number(inv.totalAmount) || 0,
            paymentMethod: inv.paymentMethod || "Cash",
            status: inv.status || "paid",
            time: format(new Date(inv.date || inv.createdAt), 'hh:mm a')
        };
    });

    return (
        <div className="space-y-5 pb-8 text-black">
            {/* 1. Header & Store Status Bar */}
            <div className="bg-white border border-gray-200 rounded-[5px] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                            Salon Dashboard
                        </h1>
                        <span className="px-2 py-0.5 rounded-[4px] bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Live Store
                        </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                        Welcome back, <strong className="text-gray-800">{session.user?.name || 'Manager'}</strong>! Here is your real-time daily operational ledger and financial performance.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="bg-gray-50 border border-gray-200 rounded-[5px] px-3 py-1.5 font-bold text-gray-700">
                        <span>Staff On Duty: </span>
                        <strong className="text-blue-900 font-black">{activeStaffMembers.length} Active</strong>
                    </div>
                    <div className="bg-blue-900 text-white rounded-[5px] px-3.5 py-1.5 font-bold shadow-xs flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                </div>
            </div>

            {/* 2. Top Fast Actions Shortcuts */}
            <DashboardQuickActions />

            {/* 3. AI Insights Widget */}
            <AIInsight />

            {/* 4. Core Primary KPI Cards (5 High-Impact Cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
                {/* 1. Today Gross Sales */}
                <div className="bg-white rounded-[5px] border border-gray-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Today Sales</span>
                        <span className="p-1.5 bg-blue-50 text-blue-900 rounded-[4px]">
                            <DollarSign className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <h2 className="text-xl font-black text-gray-900">
                            {currencySymbol}{todayGrossSales.toFixed(2)}
                        </h2>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-gray-500">
                            <span className="font-semibold text-gray-700">{todayInvoicesCount} Orders</span>
                            <span>·</span>
                            <span className="text-blue-900 font-bold">Card: {currencySymbol}{todayCardSales.toFixed(0)}</span>
                        </div>
                    </div>
                </div>

                {/* 2. Today Net Profit */}
                <div className="bg-white rounded-[5px] border border-gray-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Today Net Profit</span>
                        <span className={`p-1.5 rounded-[4px] ${todayNetProfit >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
                            <TrendingUp className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <h2 className={`text-xl font-black ${todayNetProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                            {currencySymbol}{todayNetProfit.toFixed(2)}
                        </h2>
                        <p className="text-[11px] text-gray-500 mt-1 truncate">
                            Expense: <strong className="text-rose-600 font-bold">{currencySymbol}{todayExpensesTotal.toFixed(0)}</strong>
                        </p>
                    </div>
                </div>

                {/* 3. Appointments Pipeline */}
                <div className="bg-white rounded-[5px] border border-gray-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Appointments</span>
                        <span className="p-1.5 bg-purple-50 text-purple-900 rounded-[4px]">
                            <Calendar className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <h2 className="text-xl font-black text-gray-900">
                            {todayAppointmentsTotal}
                        </h2>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px]">
                            <span className="text-emerald-700 font-bold">{todayAppointmentsCompleted} Done</span>
                            <span className="text-gray-400">·</span>
                            <span className="text-blue-800 font-bold">{todayAppointmentsUpcoming} Pending</span>
                        </div>
                    </div>
                </div>

                {/* 4. Month-to-Date Revenue */}
                <div className="bg-white rounded-[5px] border border-gray-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Monthly Revenue</span>
                        <span className="p-1.5 bg-indigo-50 text-indigo-900 rounded-[4px]">
                            <Activity className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <h2 className="text-xl font-black text-indigo-950">
                            {currencySymbol}{monthGrossSales.toFixed(2)}
                        </h2>
                        <p className="text-[11px] text-gray-500 mt-1 truncate">
                            Net Handover: <strong className="text-indigo-900 font-bold">{currencySymbol}{monthNetProfit.toFixed(0)}</strong>
                        </p>
                    </div>
                </div>

                {/* 5. Inventory Alert Level */}
                <div className="bg-white rounded-[5px] border border-gray-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Stock Alerts</span>
                        <span className={`p-1.5 rounded-[4px] ${totalLowStockCount > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                            <AlertTriangle className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <h2 className={`text-xl font-black ${totalLowStockCount > 0 ? "text-rose-700" : "text-gray-900"}`}>
                            {totalLowStockCount} {totalLowStockCount === 1 ? "Item" : "Items"}
                        </h2>
                        <p className={`text-[11px] font-bold mt-1 ${totalLowStockCount > 0 ? "text-rose-600" : "text-emerald-700"}`}>
                            {totalLowStockCount > 0 ? "Action Required" : "Stock Levels Healthy"}
                        </p>
                    </div>
                </div>
            </div>

            {/* 5. Interactive Charts Section (Revenue/Expenses 7-Day Trend + Service Catalog Share) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SalesExpenseChart
                    data={chart7DaysData}
                    totalSalesWeek={totalSalesWeek}
                    totalExpensesWeek={totalExpensesWeek}
                />
                <ServiceRevenueChart data={topServicesData} />
            </div>

            {/* 6. Today's Live Schedule & Staff Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <TodayAppointmentsCard appointments={formattedAppointments} />
                <StaffLeaderboardCard staffList={staffLeaderboard} totalTodaySales={todayGrossSales} />
            </div>

            {/* 7. Live Sales Feed & Inventory Watchlist */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <RecentTransactionsCard transactions={formattedRecentTransactions} />
                <InventoryAlertCard items={formattedLowStock} totalLowStockCount={totalLowStockCount} />
            </div>
        </div>
    );
}
