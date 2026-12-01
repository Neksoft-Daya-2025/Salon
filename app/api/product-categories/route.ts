import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import ProductCategory from "@/models/ProductCategory";
import { initModels } from "@/lib/initModels";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();
        const categories = await ProductCategory.find({ status: "active" }).sort({ name: 1 });
        return NextResponse.json({ success: true, data: categories });
    } catch (error: any) {
        console.error("Error fetching product categories:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch categories" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        await connectToDB();
        initModels();
        const body = await request.json();

        if (!body.name || !body.name.trim()) {
            return NextResponse.json({ success: false, error: "Category name is required" }, { status: 400 });
        }

        const trimmedName = body.name.trim();
        const slug = body.slug?.trim() || trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        // Check if category name or slug already exists
        const existing = await ProductCategory.findOne({
            $or: [
                { name: { $regex: new RegExp(`^${trimmedName}$`, 'i') } },
                { slug }
            ]
        });

        if (existing) {
            // If existing is inactive, reactivate it with new info
            if (existing.status === 'inactive') {
                existing.status = 'active';
                existing.name = trimmedName;
                if (body.description !== undefined) existing.description = body.description;
                await existing.save();
                return NextResponse.json({ success: true, data: existing });
            }
            return NextResponse.json({ success: false, error: "Category already exists" }, { status: 400 });
        }

        const category = await ProductCategory.create({
            name: trimmedName,
            slug,
            description: body.description?.trim() || "",
            status: body.status || "active"
        });

        return NextResponse.json({ success: true, data: category });
    } catch (error: any) {
        console.error("Error creating product category:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to create category" }, { status: 500 });
    }
}
