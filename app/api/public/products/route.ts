import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import ProductCategory from "@/models/ProductCategory";
import { initModels } from "@/lib/initModels";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(request.url);
        const category = searchParams.get("category");
        const search = searchParams.get("search");

        const query: any = { status: "active", type: "retail" };

        if (category && category.toLowerCase() !== 'all') {
            const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            query.category = { $regex: new RegExp(`^${escapedCategory}$`, 'i') };
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { brand: { $regex: search, $options: 'i' } }
            ];
        }

        const page = parseInt(searchParams.get("page") || "1", 10);
        const limit = parseInt(searchParams.get("limit") || "12", 10);
        const skip = (page - 1) * limit;

        const total = await Product.countDocuments(query);
        const products = await Product.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        // Get distinct categories from ProductCategory model and existing products for filter buttons
        const definedCategories = await ProductCategory.find({ status: "active" }).select("name");
        const distinctCategories = await Product.distinct("category", { status: "active", type: "retail" });
        const categories = Array.from(new Set([
            ...definedCategories.map(c => c.name),
            ...(distinctCategories || [])
        ])).filter(Boolean).sort();

        return NextResponse.json({
            success: true,
            data: products,
            categories: categories,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error: any) {
        console.error("Public products fetch error:", error);
        return NextResponse.json({
            success: false,
            error: error.message || "Failed to fetch products"
        }, { status: 500 });
    }
}
