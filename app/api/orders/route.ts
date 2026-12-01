import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/lib/rbac";
import { connectToDB } from "@/lib/mongodb";
import Invoice from "@/models/Invoice";
import Customer from "@/models/Customer";
import { initModels } from "@/lib/initModels";

export async function GET(request: NextRequest) {
    try {
        await connectToDB();

        // Security Check
        const permissionError = await checkPermission(request, 'invoices', 'view');
        if (permissionError) return permissionError;

        initModels();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const search = searchParams.get("search") || "";
        const status = searchParams.get("status") || "all";
        const paymentMethod = searchParams.get("paymentMethod") || "all";
        const deliveryStatus = searchParams.get("deliveryStatus") || "all";

        const skip = (page - 1) * limit;

        // Query specifically for product orders or web checkout orders
        const query: any = {
            $or: [
                { source: 'web' },
                { 'items.itemModel': 'Product' }
            ]
        };

        if (status !== "all") {
            query.status = status;
        }

        if (paymentMethod !== "all") {
            query.paymentMethod = paymentMethod;
        }

        if (deliveryStatus !== "all") {
            query.deliveryStatus = deliveryStatus;
        }

        if (search) {
            const searchQueries: any[] = [
                { invoiceNumber: { $regex: search, $options: "i" } }
            ];

            const customers = await Customer.find({
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { phone: { $regex: search, $options: "i" } }
                ]
            }).select('_id');

            if (customers.length > 0) {
                searchQueries.push({ customer: { $in: customers.map(c => c._id) } });
            }

            query.$and = [
                { $or: [ { source: 'web' }, { 'items.itemModel': 'Product' } ] },
                { $or: searchQueries }
            ];
            delete query.$or;
        }

        const total = await Invoice.countDocuments(query);
        const orders = await Invoice.find(query)
            .populate('customer', 'name phone email address')
            .populate('staff', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return NextResponse.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error: any) {
        console.error("API Error Orders GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch orders" }, { status: 500 });
    }
}
