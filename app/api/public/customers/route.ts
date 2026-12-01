import { NextResponse } from 'next/server';
import { connectToDB } from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { initModels } from '@/lib/initModels';

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(request.url);
        const phone = searchParams.get('phone')?.trim();

        if (!phone) {
            return NextResponse.json({
                success: false,
                error: 'Phone number is required'
            }, { status: 400 });
        }

        const customer = await Customer.findOne({ phone }).select('name email phone address');

        return NextResponse.json({
            success: true,
            data: customer || null
        });
    } catch (error: any) {
        console.error('Customer lookup error:', error);
        return NextResponse.json({
            success: false,
            error: error.message || 'Failed to lookup customer'
        }, { status: 500 });
    }
}
