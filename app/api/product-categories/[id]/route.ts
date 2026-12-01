import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import ProductCategory from "@/models/ProductCategory";
import Product from "@/models/Product";
import { initModels } from "@/lib/initModels";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToDB();
        initModels();
        const { id } = await params;
        const body = await request.json();

        const currentCategory = await ProductCategory.findById(id);
        if (!currentCategory) {
            return NextResponse.json({ success: false, error: "Category not found" }, { status: 404 });
        }

        const oldName = currentCategory.name;

        if (body.name && body.name.trim()) {
            body.name = body.name.trim();
            if (!body.slug) {
                body.slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            }
        }

        const updatedCategory = await ProductCategory.findByIdAndUpdate(id, body, { new: true });

        // If category name changed, update product category field as well
        if (body.name && body.name !== oldName) {
            await Product.updateMany(
                { category: oldName },
                { $set: { category: body.name } }
            );
        }

        return NextResponse.json({ success: true, data: updatedCategory });
    } catch (error: any) {
        console.error("Error updating product category:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to update category" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToDB();
        initModels();
        const { id } = await params;
        const category = await ProductCategory.findByIdAndUpdate(id, { status: "inactive" }, { new: true });

        if (!category) {
            return NextResponse.json({ success: false, error: "Category not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: category });
    } catch (error: any) {
        console.error("Error deleting product category:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to delete category" }, { status: 500 });
    }
}
