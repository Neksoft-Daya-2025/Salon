import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Brand from "@/models/Brand";
import Product from "@/models/Product";
import { initModels } from "@/lib/initModels";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToDB();
        initModels();
        const { id } = await params;
        const body = await request.json();

        const currentBrand = await Brand.findById(id);
        if (!currentBrand) {
            return NextResponse.json({ success: false, error: "Brand not found" }, { status: 404 });
        }

        const oldName = currentBrand.name;

        if (body.name && body.name.trim()) {
            body.name = body.name.trim();
            if (!body.slug) {
                body.slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            }
        }

        const updatedBrand = await Brand.findByIdAndUpdate(id, body, { new: true });

        // If brand name changed, update product brand field as well
        if (body.name && body.name !== oldName) {
            await Product.updateMany(
                { brand: oldName },
                { $set: { brand: body.name } }
            );
        }

        return NextResponse.json({ success: true, data: updatedBrand });
    } catch (error: any) {
        console.error("Error updating brand:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to update brand" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToDB();
        initModels();
        const { id } = await params;
        const brand = await Brand.findByIdAndUpdate(id, { status: "inactive" }, { new: true });

        if (!brand) {
            return NextResponse.json({ success: false, error: "Brand not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: brand });
    } catch (error: any) {
        console.error("Error deleting brand:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to delete brand" }, { status: 500 });
    }
}
