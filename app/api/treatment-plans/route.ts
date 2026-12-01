
import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/lib/rbac";
import { connectToDB } from "@/lib/mongodb";
import TreatmentPlan from "@/models/TreatmentPlan";
import Invoice from "@/models/Invoice";
import { initModels } from "@/lib/initModels";
import { logActivity } from "@/lib/logger";
import mongoose from "mongoose";

export async function POST(request: NextRequest) {
    try {
        await connectToDB();

        // Security Check
        const permissionError = await checkPermission(request, 'treatmentPlans', 'create');
        if (permissionError) return permissionError;

        initModels();
        const body = await request.json();
        const { customer, name, description, sessions, totalPrice } = body;

        if (!customer || !name || !sessions || sessions.length === 0) {
            return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
        }

        // Start a session for transaction
        const dbSession = await mongoose.startSession();
        dbSession.startTransaction();

        try {
            // 1. Create Treatment Plan
            const treatmentPlan = await TreatmentPlan.create([
                {
                    customer,
                    name,
                    description,
                    sessions,
                    totalPrice,
                    status: 'active'
                }
            ], { session: dbSession });

            const planId = treatmentPlan[0]._id;

            // 2. Calculate Staff Commissions
            // Fetch all staff members involved to get their rates
            const allStaffIds = Array.from(new Set(sessions.flatMap((s: any) => s.staff || [])));
            const Staff = (await import("@/models/Staff")).default;
            const staffMembers = await Staff.find({ _id: { $in: allStaffIds } });
            const staffMap = new Map(staffMembers.map(s => [s._id.toString(), s]));

            const staffAssignmentsMap = new Map<string, { staff: string; commission: number; percentage: number }>();

            sessions.forEach((session: any) => {
                const sessionPrice = Number(session.price);
                const assignedStaff = session.staff || [];
                if (assignedStaff.length > 0) {
                    const sharePerStaff = sessionPrice / assignedStaff.length;
                    assignedStaff.forEach((staffId: string) => {
                        const staff = staffMap.get(staffId);
                        if (staff) {
                            const rate = staff.commissionRate || 0;
                            const commission = (sharePerStaff * rate) / 100;
                            
                            const existing = staffAssignmentsMap.get(staffId) || { staff: staffId, commission: 0, percentage: rate };
                            existing.commission += commission;
                            staffAssignmentsMap.set(staffId, existing);
                        }
                    });
                }
            });

            const staffAssignments = Array.from(staffAssignmentsMap.values());
            const totalCommission = staffAssignments.reduce((sum, a) => sum + a.commission, 0);

            // 3. Generate Invoice
            const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
            let nextNum = 1;
            if (lastInvoice && lastInvoice.invoiceNumber) {
                const lastNum = parseInt(lastInvoice.invoiceNumber.split('-').pop() || "0");
                if (!isNaN(lastNum)) {
                    nextNum = lastNum + 1;
                }
            }
            const invoiceNumber = `INV-${new Date().getFullYear()}-${nextNum.toString().padStart(5, '0')}`;

            const invoice = await Invoice.create([
                {
                    invoiceNumber,
                    customer,
                    items: [
                        {
                            item: planId,
                            itemModel: 'TreatmentPlan',
                            name: `Treatment Plan: ${name}`,
                            price: totalPrice,
                            quantity: 1,
                            discount: 0,
                            total: totalPrice
                        }
                    ],
                    subtotal: totalPrice,
                    tax: 0,
                    discount: 0,
                    totalAmount: totalPrice,
                    amountPaid: 0,
                    status: 'pending',
                    staffAssignments,
                    commission: totalCommission,
                    date: new Date()
                }
            ], { session: dbSession });

            // 4. Link Invoice to Treatment Plan
            treatmentPlan[0].invoice = invoice[0]._id;
            await treatmentPlan[0].save({ session: dbSession });

            await dbSession.commitTransaction();
            dbSession.endSession();

            await logActivity({
                req: request,
                action: 'create',
                resource: 'treatment-plan',
                resourceId: planId as string,
                details: `Created treatment plan ${name} and invoice ${invoiceNumber}`
            });

            return NextResponse.json({ success: true, data: treatmentPlan[0] });
        } catch (error) {
            await dbSession.abortTransaction();
            dbSession.endSession();
            throw error;
        }
    } catch (error: any) {
        console.error("TREATMENT_PLAN_CREATE_ERROR:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to create treatment plan" }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        await connectToDB();

        // Security Check
        const permissionError = await checkPermission(request, 'treatmentPlans', 'view');
        if (permissionError) return permissionError;

        initModels();

        const { searchParams } = new URL(request.url);
        const customerId = searchParams.get("customerId");
        
        const query: any = {};
        if (customerId) {
            query.customer = customerId;
        }

        const treatmentPlans = await TreatmentPlan.find(query)
            .populate('customer', 'name phone')
            .populate('invoice')
            .populate('sessions.staff', 'name')
            .sort({ createdAt: -1 });

        return NextResponse.json({ success: true, data: treatmentPlans });
    } catch (error) {
        console.error("API Error TreatmentPlans GET:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch treatment plans" }, { status: 500 });
    }
}
