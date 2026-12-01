import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import { initModels } from "@/lib/initModels";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectToDB();
        initModels();

        const { id } = await params;

        const product = await Product.findById(id);

        if (!product) {
            return NextResponse.json({
                success: false,
                error: "Product not found"
            }, { status: 404 });
        }

        // Fetch related products in the same category
        let related = await Product.find({
            _id: { $ne: id },
            category: product.category,
            status: "active",
            type: "retail"
        }).limit(4);

        // If fewer than 4 products in same category, fill up with other active retail products
        if (related.length < 4) {
            const excludeIds = [id, ...related.map(p => p._id.toString())];
            const extra = await Product.find({
                _id: { $nin: excludeIds },
                status: "active",
                type: "retail"
            }).limit(4 - related.length);
            related = [...related, ...extra];
        }

        return NextResponse.json({
            success: true,
            data: product,
            related: related || []
        });
    } catch (error: any) {
        console.error("Public product details fetch error:", error);
        return NextResponse.json({
            success: false,
            error: error.message || "Failed to fetch product details"
        }, { status: 500 });
    }
}
