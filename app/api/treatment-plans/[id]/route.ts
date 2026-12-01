
import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/lib/rbac";
import { connectToDB } from "@/lib/mongodb";
import TreatmentPlan from "@/models/TreatmentPlan";
import Invoice from "@/models/Invoice";
import Deposit from "@/models/Deposit";
import { initModels } from "@/lib/initModels";
import { logActivity } from "@/lib/logger";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await connectToDB();
        const permissionError = await checkPermission(request, 'treatmentPlans', 'view');
        if (permissionError) return permissionError;

        initModels();
        const treatmentPlan = await TreatmentPlan.findById(id)
            .populate('customer', 'name phone')
            .populate('invoice')
            .populate('sessions.staff', 'name');

        if (!treatmentPlan) {
            return NextResponse.json({ success: false, error: "Treatment plan not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: treatmentPlan });
    } catch (error) {
        return NextResponse.json({ success: false, error: "Failed to fetch treatment plan" }, { status: 500 });
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await connectToDB();
        const permissionError = await checkPermission(request, 'treatmentPlans', 'edit');
        if (permissionError) return permissionError;

        const body = await request.json();
        const treatmentPlan = await TreatmentPlan.findByIdAndUpdate(id, body, { new: true });

        if (!treatmentPlan) {
            return NextResponse.json({ success: false, error: "Treatment plan not found" }, { status: 404 });
        }

        // Sync with Invoice if it exists
        if (treatmentPlan.invoice) {
            // Recalculate Commissions
            const allStaffIds = Array.from(new Set(treatmentPlan.sessions.flatMap((s: any) => s.staff || [])));
            const Staff = (await import("@/models/Staff")).default;
            const staffMembers = await Staff.find({ _id: { $in: allStaffIds } });
            const staffMap = new Map(staffMembers.map(s => [s._id.toString(), s]));

            const staffAssignmentsMap = new Map<string, { staff: string; commission: number; percentage: number }>();

            treatmentPlan.sessions.forEach((session: any) => {
                const sessionPrice = Number(session.price);
                const assignedStaff = session.staff || [];
                if (assignedStaff.length > 0) {
                    const sharePerStaff = sessionPrice / assignedStaff.length;
                    assignedStaff.forEach((staffId: any) => {
                        const sId = staffId._id?.toString() || staffId.toString();
                        const staff = staffMap.get(sId);
                        if (staff) {
                            const rate = staff.commissionRate || 0;
                            const commission = (sharePerStaff * rate) / 100;
                            
                            const existing = staffAssignmentsMap.get(sId) || { staff: sId, commission: 0, percentage: rate };
                            existing.commission += commission;
                            staffAssignmentsMap.set(sId, existing);
                        }
                    });
                }
            });

            const staffAssignments = Array.from(staffAssignmentsMap.values());
            const totalCommission = staffAssignments.reduce((sum, a) => sum + a.commission, 0);

            await Invoice.findByIdAndUpdate(treatmentPlan.invoice, {
                $set: {
                    "items.$[elem].name": `Treatment Plan: ${treatmentPlan.name}`,
                    "items.$[elem].price": treatmentPlan.totalPrice,
                    "items.$[elem].total": treatmentPlan.totalPrice,
                    subtotal: treatmentPlan.totalPrice,
                    totalAmount: treatmentPlan.totalPrice,
                    staffAssignments,
                    commission: totalCommission
                }
            }, {
                arrayFilters: [{ "elem.item": id }],
                new: true
            });
        }

        await logActivity({
            req: request,
            action: 'update',
            resource: 'treatment-plan',
            resourceId: id,
            details: `Updated treatment plan ${treatmentPlan.name}`
        });

        return NextResponse.json({ success: true, data: treatmentPlan });
    } catch (error) {
        return NextResponse.json({ success: false, error: "Failed to update treatment plan" }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await connectToDB();
        const permissionError = await checkPermission(request, 'treatmentPlans', 'delete');
        if (permissionError) return permissionError;

        const treatmentPlan = await TreatmentPlan.findByIdAndDelete(id);

        if (!treatmentPlan) {
            return NextResponse.json({ success: false, error: "Treatment plan not found" }, { status: 404 });
        }

        // Cascade delete: Delete linked invoice and its deposits if it exists
        if (treatmentPlan.invoice) {
            await Deposit.deleteMany({ invoice: treatmentPlan.invoice });
            await Invoice.findByIdAndDelete(treatmentPlan.invoice);
        }

        await logActivity({
            req: request,
            action: 'delete',
            resource: 'treatment-plan',
            resourceId: id,
            details: `Deleted treatment plan ${treatmentPlan.name}`
        });

        return NextResponse.json({ success: true, message: "Treatment plan deleted" });
    } catch (error) {
        return NextResponse.json({ success: false, error: "Failed to delete treatment plan" }, { status: 500 });
    }
}
