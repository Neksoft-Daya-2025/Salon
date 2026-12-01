import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Service from "@/models/Service";
import ServiceCategory from "@/models/ServiceCategory";
import { initModels } from "@/lib/initModels";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(request.url);
        const categoryId = searchParams.get("category");

        const page = parseInt(searchParams.get("page") || "1", 10);
        const limit = parseInt(searchParams.get("limit") || "12", 10);
        const skip = (page - 1) * limit;
        const categoryFilter = searchParams.get("category");
        const search = searchParams.get("search");

        const query: any = { status: "active" };
        if (categoryFilter && categoryFilter !== 'All') {
            const category = await ServiceCategory.findOne({ name: new RegExp(`^${categoryFilter}$`, 'i'), status: 'active' });
            if (category) {
                query.category = category._id;
            } else if (/^[0-9a-fA-F]{24}$/.test(categoryFilter)) {
                query.category = categoryFilter;
            }
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        const total = await Service.countDocuments(query);
        const services = await Service.find(query)
            .populate("category", "name")
            .sort({ name: 1 })
            .skip(skip)
            .limit(limit);

        const categories = await ServiceCategory.find({ status: "active" }).sort({ name: 1 });

        return NextResponse.json({
            success: true,
            data: services,
            categories,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: "Failed to fetch services" }, { status: 500 });
    }
}
