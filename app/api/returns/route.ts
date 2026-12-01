import { NextRequest, NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { initModels } from "@/lib/initModels";
import { checkPermission } from "@/lib/rbac";
import ReturnModel from "@/models/Return";
import Invoice from "@/models/Invoice";
import Product from "@/models/Product";
import Customer from "@/models/Customer";

export async function GET(request: NextRequest) {
    try {
        const permissionError = await checkPermission(request, 'returns', 'view');
        if (permissionError) return permissionError;

        await connectToDB();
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
            query.$or = [
                { returnNumber: { $regex: search, $options: "i" } },
                { refundMethod: { $regex: search, $options: "i" } },
                { notes: { $regex: search, $options: "i" } }
            ];

            const invoices = await Invoice.find({ invoiceNumber: { $regex: search, $options: "i" } }).select('_id');
            if (invoices.length > 0) {
                query.$or.push({ invoice: { $in: invoices.map(inv => inv._id) } });
            }

            const customers = await Customer.find({ name: { $regex: search, $options: "i" } }).select('_id');
            if (customers.length > 0) {
                query.$or.push({ customer: { $in: customers.map(c => c._id) } });
            }
        }

        const total = await ReturnModel.countDocuments(query);
        const returns = await ReturnModel.find(query)
            .populate('invoice', 'invoiceNumber subtotal tax discount')
            .populate('customer', 'name phone')
            .populate('products.product', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const returnsWithTax = returns.map((returnItem: any) => {
            if (returnItem.taxAmount == null) {
                const invoiceTax = returnItem.invoice?.tax ?? 0;
                const invoiceBase = Math.max(0, (returnItem.invoice?.subtotal ?? 0) - (returnItem.invoice?.discount ?? 0));
                if (invoiceBase > 0 && invoiceTax > 0) {
                    const subtotal = returnItem.products.reduce((sum: number, product: any) => sum + (product?.total ?? 0), 0);
                    returnItem.taxAmount = (subtotal / invoiceBase) * invoiceTax;
                } else {
                    returnItem.taxAmount = 0;
                }
            }
            return returnItem;
        });

        return NextResponse.json({
            success: true,
            data: returnsWithTax,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("API Error Returns GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch returns" }, { status: 500 });
    }
}

function generateReturnNumber() {
    return `RET-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
}

export async function POST(request: NextRequest) {
    try {
        const permissionError = await checkPermission(request, 'returns', 'create');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();

        const body = await request.json();
        const { invoice: invoiceId, products, refundMethod, status = 'pending', notes } = body;

        if (!invoiceId || !Array.isArray(products) || products.length === 0) {
            return NextResponse.json({ success: false, error: "Invoice and products are required" }, { status: 400 });
        }

        const invoice = await Invoice.findById(invoiceId).populate('customer');
        if (!invoice) {
            return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 });
        }

        const invoiceItemsByProduct = new Map<string, any>();
        invoice.items.forEach((item: any) => {
            invoiceItemsByProduct.set(item.item.toString(), item);
        });

        let refundSubtotal = 0;
        const detailProducts = [];

        for (const item of products) {
            const { product: productId, quantity, unitPrice, reason = '' } = item;
            if (!productId || !quantity || quantity <= 0) {
                return NextResponse.json({ success: false, error: "Each returned product requires a valid quantity" }, { status: 400 });
            }
            const invoiceItem = invoiceItemsByProduct.get(productId);
            if (!invoiceItem) {
                return NextResponse.json({ success: false, error: "Returned product must belong to the selected invoice" }, { status: 400 });
            }
            if (quantity > invoiceItem.quantity) {
                return NextResponse.json({ success: false, error: "Return quantity cannot exceed invoiced quantity" }, { status: 400 });
            }
            const total = quantity * unitPrice;
            refundSubtotal += total;
            detailProducts.push({
                product: productId,
                itemModel: invoiceItem.itemModel,
                quantity,
                unitPrice,
                total,
                reason
            });
        }

        const invoiceBase = Math.max(0, invoice.subtotal - invoice.discount);
        const taxAmount = invoiceBase > 0 && invoice.tax > 0
            ? (refundSubtotal / invoiceBase) * invoice.tax
            : 0;
        const refundAmount = refundSubtotal + taxAmount;

        const returnNumber = generateReturnNumber();

        const newReturn = await ReturnModel.create({
            returnNumber,
            invoice: invoice._id,
            customer: invoice.customer?._id,
            products: detailProducts,
            refundAmount,
            taxAmount,
            refundMethod,
            status,
            notes,
            stockAdjusted: status === 'approved' || status === 'completed',
            date: new Date(),
        });

        if ((status === 'approved' || status === 'completed') && newReturn.products.length > 0) {
            for (const productItem of newReturn.products) {
                const product = await Product.findById(productItem.product);
                if (product) {
                    product.stock += productItem.quantity;
                    await product.save();
                }
            }
        }

        return NextResponse.json({ success: true, data: newReturn });
    } catch (error) {
        console.error("API Error Returns POST:", error);
        return NextResponse.json({ success: false, error: "Failed to create return" }, { status: 500 });
    }
}
