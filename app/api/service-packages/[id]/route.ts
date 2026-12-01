import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDB } from "@/lib/mongodb";
import { checkPermission } from "@/lib/rbac";
import { initModels } from "@/lib/initModels";
import { logActivity } from "@/lib/logger";
import ServicePackage from "@/models/ServicePackage";
import Invoice from "@/models/Invoice";
import { buildPackageItems, sanitizePackageFields, PackageValidationError } from "@/lib/servicePackages";

type Params = { params: Promise<{ id: string }> };

const invalidId = () => NextResponse.json({ success: false, error: "Invalid package id" }, { status: 400 });
const notFound = () => NextResponse.json({ success: false, error: "Service package not found" }, { status: 404 });

export async function GET(request: NextRequest, { params }: Params) {
    try {
        const permissionError = await checkPermission(request, 'servicePackages', 'view');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) return invalidId();

        const servicePackage = await ServicePackage.findById(id).populate("category", "name");
        if (!servicePackage) return notFound();

        // Recent sales of this package
        const recentSales = await Invoice.find({ "items.item": servicePackage._id, "items.itemModel": "ServicePackage" })
            .select("invoiceNumber customer date totalAmount status items")
            .populate("customer", "name phone")
            .sort({ date: -1 })
            .limit(10)
            .lean();

        const sales = (recentSales as any[]).map(inv => {
            const line = inv.items.find((i: any) => i.itemModel === "ServicePackage" && String(i.item) === id);
            return {
                _id: inv._id,
                invoiceNumber: inv.invoiceNumber,
                customer: inv.customer,
                date: inv.date,
                status: inv.status,
                quantity: line?.quantity || 1,
                amount: line?.total || 0,
                validUntil: line?.validUntil,
            };
        });

        return NextResponse.json({ success: true, data: servicePackage, recentSales: sales });
    } catch (error) {
        console.error("API Error ServicePackage GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch service package" }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: Params) {
    try {
        const permissionError = await checkPermission(request, 'servicePackages', 'edit');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) return invalidId();

        const body = await request.json();
        const $set: Record<string, any> = sanitizePackageFields(body);
        const $unset: Record<string, 1> = {};

        if ($set.name !== undefined && !$set.name) {
            return NextResponse.json({ success: false, error: "Package name is required" }, { status: 400 });
        }

        // Empty unique code must be removed (not null) to keep the sparse index happy
        if ('code' in $set && !$set.code) {
            delete $set.code;
            $unset.code = 1;
        }
        if ('category' in $set && !$set.category) {
            delete $set.category;
            $unset.category = 1;
        }

        if (body.items !== undefined) {
            const { items, regularPrice } = await buildPackageItems(body.items);
            $set.items = items;
            $set.regularPrice = regularPrice;
        }

        const existing = await ServicePackage.findById(id);
        if (!existing) return notFound();

        const from = 'availableFrom' in $set ? $set.availableFrom : existing.availableFrom;
        const until = 'availableUntil' in $set ? $set.availableUntil : existing.availableUntil;
        if (from && until && from > until) {
            return NextResponse.json({ success: false, error: "Available-from date must be before available-until date" }, { status: 400 });
        }

        const update: any = { $set };
        if (Object.keys($unset).length) update.$unset = $unset;

        const servicePackage = await ServicePackage.findByIdAndUpdate(id, update, { new: true, runValidators: true })
            .populate("category", "name");

        await logActivity({
            req: request,
            action: 'update',
            resource: 'servicePackage',
            resourceId: id,
            details: body.status !== undefined && Object.keys(body).length === 1
                ? `Set service package "${servicePackage.name}" to ${servicePackage.status}`
                : `Updated service package "${servicePackage.name}"`,
        });

        return NextResponse.json({ success: true, data: servicePackage });
    } catch (error: any) {
        if (error instanceof PackageValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }
        if (error?.code === 11000) {
            return NextResponse.json({ success: false, error: "A package with this code already exists" }, { status: 400 });
        }
        if (error?.name === 'ValidationError') {
            return NextResponse.json({
                success: false,
                error: Object.values(error.errors).map((e: any) => e.message).join(', '),
            }, { status: 400 });
        }
        console.error("API Error ServicePackage PUT:", error);
        return NextResponse.json({ success: false, error: "Failed to update service package" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: Params) {
    try {
        const permissionError = await checkPermission(request, 'servicePackages', 'delete');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) return invalidId();

        const servicePackage = await ServicePackage.findById(id);
        if (!servicePackage) return notFound();

        // Packages with sales history are archived to preserve reporting integrity
        const hasSales = (servicePackage.totalSold || 0) > 0 ||
            !!(await Invoice.exists({ "items.item": servicePackage._id, "items.itemModel": "ServicePackage" }));

        if (hasSales) {
            servicePackage.status = 'inactive';
            await servicePackage.save();
        } else {
            await ServicePackage.findByIdAndDelete(id);
        }

        await logActivity({
            req: request,
            action: 'delete',
            resource: 'servicePackage',
            resourceId: id,
            details: hasSales
                ? `Archived service package "${servicePackage.name}" (has sales history)`
                : `Deleted service package "${servicePackage.name}"`,
        });

        return NextResponse.json({ success: true, archived: hasSales });
    } catch (error) {
        console.error("API Error ServicePackage DELETE:", error);
        return NextResponse.json({ success: false, error: "Failed to delete service package" }, { status: 500 });
    }
}
