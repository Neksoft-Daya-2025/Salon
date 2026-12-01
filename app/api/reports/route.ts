
import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import {
    Invoice,
    Expense,
    Appointment,
    Customer,
    Product,
    Service,
    Staff,
    Payroll,
    Purchase,
    UsageLog,
    ReturnModel
} from "@/lib/initModels";
import Settings from "@/models/Settings";
import { getMonthDateRangeInTimezone, getUtcRangeForDateRange } from "@/lib/dateUtils";

export async function GET(request: Request) {
    try {
        await connectToDB();
        const { searchParams } = new URL(request.url);
        const type = searchParams.get("type");
        const startDate = searchParams.get("startDate");
        const endDate = searchParams.get("endDate");
        const settings = await Settings.findOne({}, { timezone: 1 }).lean();
        const timezone = settings?.timezone || "UTC";
        const defaultRange = getMonthDateRangeInTimezone(timezone);
        const { start, end } = getUtcRangeForDateRange(
            startDate || defaultRange.startDate,
            endDate || defaultRange.endDate,
            timezone
        );

        let data: any = null;

        switch (type) {
            case "sales":
                // Sales Report: Invoices breakdown
                data = await Invoice.find({
                    date: { $gte: start, $lte: end }
                }).populate('customer staff').lean();
                break;

            case "services":
                // Service Report: Invoice breakdown for service-based orders
                const serviceInvoices = await Invoice.find({
                    date: { $gte: start, $lte: end }
                }).populate('customer').lean();

                data = serviceInvoices
                    .filter((invoice: any) => (invoice.items || []).some((item: any) => item.itemModel === 'Service'))
                    .map((invoice: any) => ({
                        ...invoice,
                        serviceItems: (invoice.items || []).filter((item: any) => item.itemModel === 'Service')
                    }));
                break;

            case "staff":
                // Staff Performance: Account for multi-staff assignments
                const staffInvoices = await Invoice.find({
                    date: { $gte: start, $lte: end }
                })
                    .populate('staff staffAssignments.staff')
                    .populate({ path: 'appointment', populate: { path: 'staff' } })
                    .lean();

                const staffStats: any = {};

                staffInvoices.forEach(inv => {
                    // If we have multi-staff assignments, process each one
                    if (inv.staffAssignments && inv.staffAssignments.length > 0) {
                        inv.staffAssignments.forEach((assignment: any) => {
                            const s = assignment.staff;
                            if (s) {
                                const id = s._id.toString();
                                if (!staffStats[id]) {
                                    staffStats[id] = { name: s.name, appointments: 0, sales: 0, commission: 0, revenue: 0 };
                                }
                                staffStats[id].sales += 1;
                                // For revenue, we could either give full credit to everyone or split it.
                                // Typically, for performance reporting, we give 'sales credit' to everyone involved.
                                staffStats[id].revenue += inv.totalAmount;
                                staffStats[id].commission += (assignment.commission || 0);
                            }
                        });
                    } else if (inv.staff) {
                        // Compatibility for old invoices or single staff invoices
                        const s = inv.staff;
                        const id = s._id.toString();
                        if (!staffStats[id]) {
                            staffStats[id] = { name: s.name, appointments: 0, sales: 0, commission: 0, revenue: 0 };
                        }
                        staffStats[id].sales += 1;
                        staffStats[id].revenue += inv.totalAmount;
                        staffStats[id].commission += (inv.commission || 0);
                    } else if ((inv as any).appointment?.staff) {
                        // Fallback for appointment-linked invoices missing staff/staffAssignments
                        const apt: any = (inv as any).appointment;
                        const s: any = apt.staff;
                        const id = s._id.toString();
                        if (!staffStats[id]) {
                            staffStats[id] = { name: s.name, appointments: 0, sales: 0, commission: 0, revenue: 0 };
                        }
                        staffStats[id].sales += 1;
                        staffStats[id].revenue += inv.totalAmount;
                        staffStats[id].commission += ((inv as any).commission || apt.commission || 0);
                    }
                });
                data = Object.values(staffStats).sort((a: any, b: any) => b.revenue - a.revenue);
                break;

            case "customers":
                // Customer Growth
                const customers = await Customer.find({
                    createdAt: { $gte: start, $lte: end }
                });
                data = customers;
                break;

            case "inventory":
                const [inventoryProducts, inventoryPurchases, inventoryUsageLogs] = await Promise.all([
                    Product.find({}).sort({ stock: 1 }).lean(),
                    Purchase.find({
                        date: { $gte: start, $lte: end },
                        status: { $ne: 'cancelled' }
                    })
                        .populate({ path: 'items.product', select: 'name sku costPrice price stock alertQuantity category brand' })
                        .lean(),
                    UsageLog.find({
                        date: { $gte: start, $lte: end }
                    })
                        .populate({ path: 'product', select: 'name sku costPrice price stock alertQuantity category brand' })
                        .lean()
                ]);

                const purchaseSummaryByProduct = new Map<string, any>();
                inventoryPurchases.forEach((purchase: any) => {
                    (purchase.items || []).forEach((item: any) => {
                        const productId = item.product?._id?.toString() || item.product?.toString();
                        if (!productId) return;

                        const summary = purchaseSummaryByProduct.get(productId) || {
                            quantity: 0,
                            cost: 0,
                            count: 0,
                            lastDate: null
                        };

                        summary.quantity += Number(item.quantity || 0);
                        summary.cost += Number(item.total || 0);
                        summary.count += 1;
                        summary.lastDate = purchase.date;
                        purchaseSummaryByProduct.set(productId, summary);
                    });
                });

                const usageSummaryByProduct = new Map<string, any>();
                const usageReasonTotals: Record<string, number> = {};
                inventoryUsageLogs.forEach((log: any) => {
                    const productId = log.product?._id?.toString() || log.product?.toString();
                    if (!productId) return;

                    const summary = usageSummaryByProduct.get(productId) || {
                        quantity: 0,
                        count: 0,
                        reasons: {} as Record<string, number>,
                        lastDate: null
                    };

                    summary.quantity += Number(log.quantity || 0);
                    summary.count += 1;
                    summary.lastDate = log.date;
                    summary.reasons[log.reason || 'Unknown'] = (summary.reasons[log.reason || 'Unknown'] || 0) + Number(log.quantity || 0);
                    usageReasonTotals[log.reason || 'Unknown'] = (usageReasonTotals[log.reason || 'Unknown'] || 0) + Number(log.quantity || 0);
                    usageSummaryByProduct.set(productId, summary);
                });

                const detailedProducts = inventoryProducts.map((product: any) => {
                    const productId = product._id.toString();
                    const purchaseSummary = purchaseSummaryByProduct.get(productId) || { quantity: 0, cost: 0, count: 0, lastDate: null };
                    const usageSummary = usageSummaryByProduct.get(productId) || { quantity: 0, count: 0, reasons: {}, lastDate: null };
                    const currentStock = Number(product.stock || 0);
                    const alertQuantity = Number(product.alertQuantity || 0);
                    let status = 'Healthy';

                    if (currentStock <= 0) {
                        status = 'Out of Stock';
                    } else if (currentStock <= alertQuantity) {
                        status = 'Low Stock';
                    }

                    return {
                        _id: productId,
                        name: product.name,
                        sku: product.sku || '-',
                        category: product.category || 'Uncategorized',
                        brand: product.brand || '-',
                        currentStock,
                        alertQuantity,
                        costPrice: Number(product.costPrice || 0),
                        retailPrice: Number(product.price || 0),
                        stockValueCost: currentStock * Number(product.costPrice || 0),
                        stockValueRetail: currentStock * Number(product.price || 0),
                        purchasedQuantity: Number(purchaseSummary.quantity || 0),
                        purchasedCost: Number(purchaseSummary.cost || 0),
                        purchaseCount: Number(purchaseSummary.count || 0),
                        usedQuantity: Number(usageSummary.quantity || 0),
                        usageCount: Number(usageSummary.count || 0),
                        usageReasons: usageSummary.reasons || {},
                        netMovement: Number(purchaseSummary.quantity || 0) - Number(usageSummary.quantity || 0),
                        lastPurchaseDate: purchaseSummary.lastDate || null,
                        lastUsageDate: usageSummary.lastDate || null,
                        status
                    };
                });

                const summary = {
                    totalProducts: detailedProducts.length,
                    activeProducts: detailedProducts.filter((item: any) => item.currentStock > 0).length,
                    lowStockCount: detailedProducts.filter((item: any) => item.status === 'Low Stock').length,
                    outOfStockCount: detailedProducts.filter((item: any) => item.status === 'Out of Stock').length,
                    totalStockValueCost: detailedProducts.reduce((sum: number, item: any) => sum + item.stockValueCost, 0),
                    totalStockValueRetail: detailedProducts.reduce((sum: number, item: any) => sum + item.stockValueRetail, 0),
                    totalPurchasedQuantity: detailedProducts.reduce((sum: number, item: any) => sum + item.purchasedQuantity, 0),
                    totalPurchasedCost: detailedProducts.reduce((sum: number, item: any) => sum + item.purchasedCost, 0),
                    totalUsedQuantity: detailedProducts.reduce((sum: number, item: any) => sum + item.usedQuantity, 0),
                    purchaseOrderCount: inventoryPurchases.length,
                    usageLogCount: inventoryUsageLogs.length,
                };

                data = {
                    summary,
                    products: detailedProducts.sort((a: any, b: any) => b.currentStock - a.currentStock),
                    usageReasons: Object.entries(usageReasonTotals)
                        .sort((a: any, b: any) => b[1] - a[1])
                        .slice(0, 8),
                    recentPurchases: inventoryPurchases.slice(0, 8)
                };
                break;

            case "expenses":
                // Expense Report
                data = await Expense.find({
                    date: { $gte: start, $lte: end }
                });
                break;

            case "profit":
                // Profit Report: Revenue vs Expenses vs Payroll vs Purchases - Optimized to Promise.all
                const [revInvoices, expExpenses, payPayroll, purPurchases] = await Promise.all([
                    Invoice.find({ date: { $gte: start, $lte: end } }).lean(),
                    Expense.find({ date: { $gte: start, $lte: end } }).lean(),
                    Payroll.find({ createdAt: { $gte: start, $lte: end } }).lean(),
                    Purchase.find({ date: { $gte: start, $lte: end }, status: { $ne: 'cancelled' } }).lean()
                ]);

                const totalRevenue = revInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
                const totalExpenses = expExpenses.reduce((sum, exp) => sum + exp.amount, 0);
                const totalPayroll = payPayroll.reduce((sum, pay) => sum + pay.totalAmount, 0);
                const totalPurchases = purPurchases.reduce((sum, pur) => sum + pur.totalAmount, 0);
                const totalReturns = await ReturnModel.find({ date: { $gte: start, $lte: end }, status: 'completed' }).lean().then((returns: any[]) => returns.reduce((sum, ret) => sum + (ret.refundAmount || 0), 0));

                data = {
                    totalRevenue,
                    totalExpenses,
                    totalPayroll,
                    totalPurchases,
                    totalReturns,
                    netProfit: totalRevenue - totalExpenses - totalPayroll - totalPurchases - totalReturns
                };
                break;

            case "daily":
                // Daily Closing Report
                const dailyInvoices = await Invoice.find({
                    date: { $gte: start, $lte: end }
                }).lean();

                const dailyExpenses = await Expense.find({
                    date: { $gte: start, $lte: end }
                }).lean();

                const payments: any = { Cash: 0, Card: 0, Wallet: 0 };
                dailyInvoices.forEach(inv => {
                    payments[inv.paymentMethod] = (payments[inv.paymentMethod] || 0) + inv.amountPaid;
                });

                data = {
                    totalSales: dailyInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0),
                    totalCollected: dailyInvoices.reduce((sum, inv) => sum + inv.amountPaid, 0),
                    payments,
                    totalExpenses: dailyExpenses.reduce((sum, exp) => sum + exp.amount, 0),
                    invoiceCount: dailyInvoices.length
                };
                break;

            default:
                return NextResponse.json({ success: false, error: "Invalid report type" }, { status: 400 });
        }

        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        console.error("Report API Error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
