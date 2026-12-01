
import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/lib/rbac";
import { connectToDB } from "@/lib/mongodb";
import Invoice from "@/models/Invoice";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import { initModels } from "@/lib/initModels";
import { logActivity } from "@/lib/logger";
import ServicePackage from "@/models/ServicePackage";
import { sendInvoiceEmail } from "@/lib/notifications";

export async function POST(request: NextRequest) {
    try {
        await connectToDB();

        // Security Check
        const permissionError = await checkPermission(request, 'invoices', 'create');
        if (permissionError) return permissionError;

        initModels();
        const body = await request.json();

        // Generate Invoice Number: Find the latest invoice and increment its number
        const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
        let nextNum = 1;

        if (lastInvoice && lastInvoice.invoiceNumber) {
            const lastNum = parseInt(lastInvoice.invoiceNumber.split('-').pop() || "0");
            if (!isNaN(lastNum)) {
                nextNum = lastNum + 1;
            }
        }

        const invoiceNumber = `INV-${new Date().getFullYear()}-${nextNum.toString().padStart(5, '0')}`;

        // Snapshot service package contents from the database (never trust client-sent contents)
        const packageDocs = new Map<string, any>();
        if (Array.isArray(body.items)) {
            for (const item of body.items) {
                if (item.itemModel !== 'ServicePackage' || !item.item) continue;
                const pkg: any = packageDocs.get(String(item.item)) || await ServicePackage.findById(item.item).lean();
                if (!pkg) {
                    return NextResponse.json({ success: false, error: `Service package "${item.name || item.item}" no longer exists` }, { status: 400 });
                }
                packageDocs.set(String(item.item), pkg);
                item.name = item.name || pkg.name;
                item.packageItems = (pkg.items || []).map((p: any) => ({
                    item: p.item,
                    itemModel: p.itemModel,
                    name: p.name,
                    unitPrice: p.unitPrice,
                    quantity: p.quantity,
                }));
                if (pkg.validityDays > 0) {
                    item.validUntil = new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);
                }
            }
        }

        const invoice = await Invoice.create({
            ...body,
            invoiceNumber
        }) as any;

        // Decrement stock for product items sold through POS/invoice creation
        if (Array.isArray(body.items)) {
            for (const item of body.items) {
                if (item.itemModel === 'Product' && item.item) {
                    const product = await Product.findById(item.item);
                    if (product) {
                        product.stock = Math.max(0, (product.stock || 0) - item.quantity);
                        await product.save();
                    }
                }

                // Packages: deduct bundled product stock and track package sales
                if (item.itemModel === 'ServicePackage' && item.item) {
                    const pkgQty = Number(item.quantity) || 1;
                    for (const included of item.packageItems || []) {
                        if (included.itemModel !== 'Product') continue;
                        const product = await Product.findById(included.item);
                        if (product) {
                            product.stock = Math.max(0, (product.stock || 0) - (included.quantity * pkgQty));
                            await product.save();
                        }
                    }
                    await ServicePackage.findByIdAndUpdate(item.item, {
                        $inc: { totalSold: pkgQty, totalRevenue: Number(item.total) || 0 }
                    });
                }
            }
        }

        // Send Invoice Email to Customer if customer has an email address
        let emailSent = false;
        if (invoice.customer) {
            try {
                const customer = await Customer.findById(invoice.customer);
                if (customer && customer.email) {
                    const paidAmount = Number(body.paidAmount ?? (body.status === 'paid' ? invoice.totalAmount : invoice.amountPaid || 0));
                    emailSent = await sendInvoiceEmail({
                        customer: {
                            name: customer.name,
                            email: customer.email,
                            phone: customer.phone,
                        },
                        invoice: {
                            invoiceNumber: invoice.invoiceNumber,
                            date: invoice.date || invoice.createdAt,
                            items: (invoice.items || []).map((it: any) => ({
                                name: it.name || 'Item',
                                quantity: it.quantity || 1,
                                price: it.price || 0,
                                total: it.total || (it.price * (it.quantity || 1)),
                                itemModel: it.itemModel,
                            })),
                            subtotal: invoice.subtotal,
                            tax: invoice.tax,
                            discount: invoice.discount,
                            totalAmount: invoice.totalAmount,
                            amountPaid: paidAmount,
                            status: invoice.status,
                            paymentMethod: invoice.paymentMethod,
                            notes: invoice.notes,
                        },
                    });
                }
            } catch (emailErr) {
                console.error("Failed to send invoice email:", emailErr);
            }
        }

        await logActivity({
            req: request,
            action: 'create',
            resource: 'invoice',
            resourceId: invoice._id as string,
            details: `Created invoice ${invoiceNumber} for amount $${invoice.totalAmount}`
        });

        return NextResponse.json({ success: true, data: invoice, emailSent });
    } catch (error: any) {
        console.error("INVOICE_CREATE_ERROR:", error);
        if (error.name === 'ValidationError') {
            return NextResponse.json({
                success: false,
                error: "Validation failed: " + Object.values(error.errors).map((e: any) => e.message).join(', ')
            }, { status: 400 });
        }
        if (error.code === 11000) {
            return NextResponse.json({ success: false, error: "Duplicate invoice number. Please try again." }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: "Failed to create invoice" }, { status: 500 });
    }
}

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

        const skip = (page - 1) * limit;

        const query: any = {};

        if (status !== "all") {
            query.status = status;
        }

        if (search) {
            // Search in invoiceNumber
            const searchQueries: any[] = [
                { invoiceNumber: { $regex: search, $options: "i" } }
            ];

            // Or search by customer name if we can find customer IDs
            const customers = await Customer.find({ name: { $regex: search, $options: "i" } }).select('_id');
            if (customers.length > 0) {
                searchQueries.push({ customer: { $in: customers.map(c => c._id) } });
            }

            query.$or = searchQueries;
        }

        const total = await Invoice.countDocuments(query);
        const invoices = await Invoice.find(query)
            .populate('customer', 'name phone')
            .populate('staff', 'name')
            .populate('staffAssignments.staff', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return NextResponse.json({
            success: true,
            data: invoices,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("API Error Invoices GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch invoices" }, { status: 500 });
    }
}
