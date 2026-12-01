import { NextRequest, NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { checkPermission } from "@/lib/rbac";
import { initModels } from "@/lib/initModels";
import { logActivity } from "@/lib/logger";
import ServicePackage from "@/models/ServicePackage";
import {
    buildPackageItems,
    availablePackagesFilter,
    sanitizePackageFields,
    PackageValidationError,
} from "@/lib/servicePackages";

export async function GET(request: NextRequest) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(request.url);
        const availableOnly = searchParams.get("available") === "true";

        // POS users only need POS access to list sellable packages
        if (availableOnly) {
            const posError = await checkPermission(request, 'pos', 'view');
            if (posError) {
                const pkgError = await checkPermission(request, 'servicePackages', 'view');
                if (pkgError) return pkgError;
            }
        } else {
            const permissionError = await checkPermission(request, 'servicePackages', 'view');
            if (permissionError) return permissionError;
        }

        const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
        const limit = Math.min(1000, Math.max(1, parseInt(searchParams.get("limit") || "12")));
        const search = searchParams.get("search")?.trim();
        const status = searchParams.get("status") || "all";
        const category = searchParams.get("category");
        const sort = searchParams.get("sort") || "newest";

        const query: any = availableOnly ? availablePackagesFilter() : {};
        if (!availableOnly && (status === "active" || status === "inactive")) query.status = status;
        if (category) query.category = category;
        if (search) {
            const regex = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
            query.$or = [{ name: regex }, { code: regex }, { description: regex }, { "items.name": regex }];
        }

        const sortMap: Record<string, any> = {
            newest: { featured: -1, createdAt: -1 },
            oldest: { createdAt: 1 },
            name: { name: 1 },
            name_asc: { name: 1 },
            name_desc: { name: -1 },
            price_asc: { price: 1 },
            price_desc: { price: -1 },
            popular: { totalSold: -1 },
            sold_desc: { totalSold: -1 },
            sold_asc: { totalSold: 1 },
        };

        const [total, packages, statsAgg] = await Promise.all([
            ServicePackage.countDocuments(query),
            ServicePackage.find(query)
                .populate("category", "name")
                .sort(sortMap[sort] || sortMap.newest)
                .skip((page - 1) * limit)
                .limit(limit),
            availableOnly
                ? Promise.resolve([])
                : ServicePackage.aggregate([
                    {
                        $group: {
                            _id: null,
                            total: { $sum: 1 },
                            active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
                            featured: { $sum: { $cond: ["$featured", 1, 0] } },
                            totalSold: { $sum: "$totalSold" },
                            totalRevenue: { $sum: "$totalRevenue" },
                        },
                    },
                ]),
        ]);

        const stats = statsAgg[0]
            ? { ...statsAgg[0], inactive: statsAgg[0].total - statsAgg[0].active, _id: undefined }
            : { total: 0, active: 0, inactive: 0, featured: 0, totalSold: 0, totalRevenue: 0 };

        return NextResponse.json({
            success: true,
            data: packages,
            stats,
            pagination: { total, page, limit, pages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error("API Error ServicePackages GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch service packages" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectToDB();

        const permissionError = await checkPermission(request, 'servicePackages', 'create');
        if (permissionError) return permissionError;

        initModels();
        const body = await request.json();
        const data = sanitizePackageFields(body);

        if (!data.name) {
            return NextResponse.json({ success: false, error: "Package name is required" }, { status: 400 });
        }
        if (data.price === undefined) {
            return NextResponse.json({ success: false, error: "Package price is required" }, { status: 400 });
        }
        if (data.availableFrom && data.availableUntil && data.availableFrom > data.availableUntil) {
            return NextResponse.json({ success: false, error: "Available-from date must be before available-until date" }, { status: 400 });
        }

        const { items, regularPrice } = await buildPackageItems(body.items);
        if (!data.code) delete data.code;
        if (!data.category) delete data.category;

        const servicePackage = await ServicePackage.create({ ...data, items, regularPrice });

        await logActivity({
            req: request,
            action: 'create',
            resource: 'servicePackage',
            resourceId: servicePackage._id.toString(),
            details: `Created service package "${servicePackage.name}" (${items.length} items) priced at ${servicePackage.price}`,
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
        console.error("API Error ServicePackages POST:", error);
        return NextResponse.json({ success: false, error: "Failed to create service package" }, { status: 500 });
    }
}
