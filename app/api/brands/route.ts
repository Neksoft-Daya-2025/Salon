import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Brand from "@/models/Brand";
import { initModels } from "@/lib/initModels";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();
        const brands = await Brand.find({ status: "active" }).sort({ name: 1 });
        return NextResponse.json({ success: true, data: brands });
    } catch (error: any) {
        console.error("Error fetching brands:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch brands" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        await connectToDB();
        initModels();
        const body = await request.json();

        if (!body.name || !body.name.trim()) {
            return NextResponse.json({ success: false, error: "Brand name is required" }, { status: 400 });
        }

        const trimmedName = body.name.trim();
        const slug = body.slug?.trim() || trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        // Check if brand name or slug already exists
        const existing = await Brand.findOne({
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
            return NextResponse.json({ success: false, error: "Brand already exists" }, { status: 400 });
        }

        const brand = await Brand.create({
            name: trimmedName,
            slug,
            description: body.description?.trim() || "",
            status: body.status || "active"
        });

        return NextResponse.json({ success: true, data: brand });
    } catch (error: any) {
        console.error("Error creating brand:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to create brand" }, { status: 500 });
    }
}
