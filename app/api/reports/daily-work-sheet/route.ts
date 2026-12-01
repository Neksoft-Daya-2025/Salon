import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { initModels } from "@/lib/initModels";
import Invoice from "@/models/Invoice";
import Appointment from "@/models/Appointment";
import Staff from "@/models/Staff";

export const dynamic = "force-dynamic";

const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => n.toString().padStart(2, "0");

const formatTime12h = (date: Date): string => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 becomes 12
    return `${pad(hours)}:${pad(minutes)} ${ampm}`;
};

export async function GET(req: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(req.url);
        const dateParam = searchParams.get("date"); // YYYY-MM-DD
        const staffId = searchParams.get("staffId");

        const targetDate = dateParam ? new Date(`${dateParam}T00:00:00.000Z`) : new Date();
        const year = targetDate.getUTCFullYear();
        const month = targetDate.getUTCMonth();
        const day = targetDate.getUTCDate();

        const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
        const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

        const dayName = DAYS_OF_WEEK[startOfDay.getUTCDay()];
        const formattedDate = `${year}-${pad(month + 1)}-${pad(day)}`;

        // 1. Fetch Invoices for this date
        const invoiceQuery: any = {
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $ne: "cancelled" },
        };
        if (staffId && staffId !== "all") {
            invoiceQuery.$or = [
                { staff: staffId },
                { "staffAssignments.staff": staffId },
            ];
        }

        const invoices = await Invoice.find(invoiceQuery)
            .populate("customer", "name phone")
            .populate("staff", "name")
            .populate("staffAssignments.staff", "name")
            .sort({ date: 1, createdAt: 1 })
            .lean();

        // 2. Fetch Appointments for this date to enrich start/end times if applicable
        const appointmentQuery: any = {
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $nin: ["cancelled", "no-show"] },
        };
        if (staffId && staffId !== "all") {
            appointmentQuery.staff = staffId;
        }

        const appointments = await Appointment.find(appointmentQuery)
            .populate("customer", "name phone")
            .populate("staff", "name")
            .sort({ startTime: 1 })
            .lean();

        // 3. Transform Invoices & Appointments into unified Daily Work Rows
        const rows: any[] = [];
        let slCounter = 1;

        // Map tracked invoice IDs to avoid duplicate rows
        const processedAppointmentIds = new Set<string>();

        // Process invoices first (primary source of completed and paid revenue)
        for (const inv of invoices as any[]) {
            const customerName = inv.customer?.name || "Walk-in Customer";
            const invDate = new Date(inv.date || inv.createdAt);
            const startTimeStr = formatTime12h(invDate);

            // Estimate an end time based on items or +30 mins
            const endEstimate = new Date(invDate.getTime() + 45 * 60000);
            const endTimeStr = formatTime12h(endEstimate);

            // Collect assigned expert names
            let expertNames = "";
            if (inv.staffAssignments && inv.staffAssignments.length > 0) {
                expertNames = inv.staffAssignments
                    .map((a: any) => a.staff?.name)
                    .filter(Boolean)
                    .join(", ");
            }
            if (!expertNames && inv.staff?.name) {
                expertNames = inv.staff.name;
            }
            if (!expertNames) {
                expertNames = "General Staff";
            }

            // If filtered by specific staff, check match
            if (staffId && staffId !== "all") {
                const matches = (inv.staffAssignments || []).some((a: any) => String(a.staff?._id || a.staff) === staffId) ||
                    String(inv.staff?._id || inv.staff) === staffId;
                if (!matches) continue;
            }

            // Work details (Service / Package / Item names + Client)
            const itemNames = (inv.items || [])
                .map((item: any) => `${item.name}${item.quantity > 1 ? ` (x${item.quantity})` : ""}`)
                .join(" + ");

            const workDetails = itemNames ? `${itemNames} (${customerName})` : `Salon Service (${customerName})`;

            // Discount calculation (% of subtotal)
            let offPercent = 0;
            if (inv.subtotal > 0 && inv.discount > 0) {
                offPercent = Math.round((inv.discount / inv.subtotal) * 100);
            }

            // Remarks
            const paymentRemark = inv.paymentMethod ? `${inv.paymentMethod}` : "Paid";
            const statusRemark = inv.status === "paid" ? "Completed" : inv.status === "partially_paid" ? "Partial" : inv.status;
            const remark = `${paymentRemark} · ${statusRemark}`;

            if (inv.appointment) {
                processedAppointmentIds.add(String(inv.appointment));
            }

            rows.push({
                id: String(inv._id),
                type: "invoice",
                sl: slCounter++,
                startTime: startTimeStr,
                endTime: endTimeStr,
                expertName: expertNames,
                workDetails: workDetails,
                offPercent: offPercent > 0 ? `${offPercent}%` : "—",
                amount: Number(inv.totalAmount) || 0,
                remark: remark,
                rawDiscount: inv.discount || 0,
                customer: customerName,
                invoiceNumber: inv.invoiceNumber,
            });
        }

        // Add any appointments that didn't have an invoice yet (e.g. pending / in-progress)
        for (const appt of appointments as any[]) {
            if (processedAppointmentIds.has(String(appt._id))) continue;

            const customerName = appt.customer?.name || "Client";
            const expertName = appt.staff?.name || "Staff";
            const serviceNames = (appt.services || []).map((s: any) => s.name).join(" + ") || "Booked Service";
            const workDetails = `${serviceNames} (${customerName})`;

            let offPercent = 0;
            if (appt.subtotal > 0 && appt.discount > 0) {
                offPercent = Math.round((appt.discount / appt.subtotal) * 100);
            }

            rows.push({
                id: String(appt._id),
                type: "appointment",
                sl: slCounter++,
                startTime: appt.startTime || "—",
                endTime: appt.endTime || "—",
                expertName: expertName,
                workDetails: workDetails,
                offPercent: offPercent > 0 ? `${offPercent}%` : "—",
                amount: Number(appt.totalAmount) || 0,
                remark: `Appt · ${appt.status}`,
                rawDiscount: appt.discount || 0,
                customer: customerName,
            });
        }

        // Calculate Totals
        const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
        const uniqueExperts = Array.from(new Set(rows.map(r => r.expertName).filter(Boolean)));

        return NextResponse.json({
            success: true,
            data: {
                date: formattedDate,
                day: dayName,
                rows: rows,
                totalAmount: Math.round(totalAmount * 100) / 100,
                totalEntries: rows.length,
                uniqueExpertsCount: uniqueExperts.length,
            },
        });
    } catch (error: any) {
        console.error("Daily work sheet report error:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to load report" }, { status: 500 });
    }
}
