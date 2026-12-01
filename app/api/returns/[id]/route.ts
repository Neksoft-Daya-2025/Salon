import { NextRequest, NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { initModels } from "@/lib/initModels";
import { checkPermission } from "@/lib/rbac";
import ReturnModel from "@/models/Return";
import Product from "@/models/Product";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const permissionError = await checkPermission(request, 'returns', 'view');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();

        const { id } = await params;
        const returnRecord = await ReturnModel.findById(id)
            .populate('invoice', 'invoiceNumber subtotal tax discount')
            .populate('customer', 'name phone')
            .populate('products.product', 'name')
            .lean();

        if (!returnRecord) {
            return NextResponse.json({ success: false, error: "Return not found" }, { status: 404 });
        }

        if (returnRecord.taxAmount == null) {
            const invoiceTax = returnRecord.invoice?.tax ?? 0;
            const invoiceBase = Math.max(0, (returnRecord.invoice?.subtotal ?? 0) - (returnRecord.invoice?.discount ?? 0));
            if (invoiceBase > 0 && invoiceTax > 0) {
                const subtotal = returnRecord.products.reduce((sum: number, product: any) => sum + (product?.total ?? 0), 0);
                returnRecord.taxAmount = (subtotal / invoiceBase) * invoiceTax;
            } else {
                returnRecord.taxAmount = 0;
            }
        }

        return NextResponse.json({ success: true, data: returnRecord });
    } catch (error) {
        console.error("API Error Return GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch return" }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const permissionError = await checkPermission(request, 'returns', 'edit');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();

        const { id } = await params;
        const body = await request.json();
        const allowedUpdates: any = {};

        if (typeof body.status === 'string') allowedUpdates.status = body.status;
        if (typeof body.refundMethod === 'string') allowedUpdates.refundMethod = body.refundMethod;
        if (typeof body.notes === 'string') allowedUpdates.notes = body.notes;

        const returnRecord = await ReturnModel.findById(id);
        if (!returnRecord) {
            return NextResponse.json({ success: false, error: "Return not found" }, { status: 404 });
        }

        const previousStatus = returnRecord.status;
        const newStatus = allowedUpdates.status ?? previousStatus;

        if ((newStatus === 'approved' || newStatus === 'completed') && !returnRecord.stockAdjusted) {
            for (const item of returnRecord.products) {
                const product = await Product.findById(item.product);
                if (product) {
                    product.stock += item.quantity;
                    await product.save();
                }
            }
            allowedUpdates.stockAdjusted = true;
        }

        if (!(newStatus === 'approved' || newStatus === 'completed') && returnRecord.stockAdjusted) {
            for (const item of returnRecord.products) {
                const product = await Product.findById(item.product);
                if (product) {
                    product.stock -= item.quantity;
                    if (product.stock < 0) product.stock = 0;
                    await product.save();
                }
            }
            allowedUpdates.stockAdjusted = false;
        }

        const updatedReturn = await ReturnModel.findByIdAndUpdate(id, {
            ...allowedUpdates,
            updatedAt: new Date()
        }, { new: true })
            .populate('invoice', 'invoiceNumber')
            .populate('customer', 'name phone')
            .populate('products.product', 'name');

        return NextResponse.json({ success: true, data: updatedReturn });
    } catch (error) {
        console.error("API Error Return PUT:", error);
        return NextResponse.json({ success: false, error: "Failed to update return" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const permissionError = await checkPermission(request, 'returns', 'delete');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();

        const { id } = await params;
        const returnRecord = await ReturnModel.findById(id);
        if (!returnRecord) {
            return NextResponse.json({ success: false, error: "Return not found" }, { status: 404 });
        }

        if (returnRecord.stockAdjusted) {
            for (const item of returnRecord.products) {
                const product = await Product.findById(item.product);
                if (product) {
                    product.stock -= item.quantity;
                    if (product.stock < 0) product.stock = 0;
                    await product.save();
                }
            }
        }

        await ReturnModel.findByIdAndDelete(id);

        return NextResponse.json({ success: true, message: "Return deleted successfully" });
    } catch (error) {
        console.error("API Error Return DELETE:", error);
        return NextResponse.json({ success: false, error: "Failed to delete return" }, { status: 500 });
    }
}
