import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Staff from "@/models/Staff";
import { initModels } from "@/lib/initModels";

export async function GET() {
    try {
        await connectToDB();
        initModels();

        const staff = await Staff.find({ isActive: true }).sort({ name: 1 });

        return NextResponse.json({ success: true, data: staff });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: "Failed to fetch staff" }, { status: 500 });
    }
}
