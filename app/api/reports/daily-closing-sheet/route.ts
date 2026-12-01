import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { initModels } from "@/lib/initModels";
import Expense from "@/models/Expense";
import Invoice from "@/models/Invoice";
import Appointment from "@/models/Appointment";
import Staff from "@/models/Staff";
import Settings from "@/models/Settings";

export const dynamic = "force-dynamic";

const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => n.toString().padStart(2, "0");

const formatTime12h = (date: Date): string => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${pad(hours)}:${pad(minutes)} ${ampm}`;
};

export async function GET(req: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(req.url);
        const dateParam = searchParams.get("date"); // YYYY-MM-DD

        const targetDate = dateParam ? new Date(`${dateParam}T00:00:00.000Z`) : new Date();
        const year = targetDate.getUTCFullYear();
        const month = targetDate.getUTCMonth();
        const day = targetDate.getUTCDate();

        // Daily UTC bounds
        const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
        const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

        // Month-to-date UTC bounds (from 1st of month to end of target day)
        const startOfMonth = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
        const endOfMonth = endOfDay;

        const dayName = DAYS_OF_WEEK[startOfDay.getUTCDay()];
        const formattedDate = `${year}-${pad(month + 1)}-${pad(day)}`;

        // 1. Fetch Today's Invoices (for Work Sheet, Sales & Payments)
        const todayInvoices = await Invoice.find({
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $ne: "cancelled" },
        })
            .populate("customer", "name phone")
            .populate("staff", "name")
            .populate("staffAssignments.staff", "name")
            .sort({ date: 1, createdAt: 1 })
            .lean();

        // 2. Fetch Today's Appointments
        const todayAppointments = await Appointment.find({
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $nin: ["cancelled", "no-show"] },
        })
            .populate("customer", "name phone")
            .populate("staff", "name")
            .sort({ startTime: 1 })
            .lean();

        // Build Daily Work Sheet Rows
        const workRows: any[] = [];
        let workSl = 1;
        const processedAppointmentIds = new Set<string>();

        for (const inv of todayInvoices as any[]) {
            const customerName = inv.customer?.name || "Walk-in Customer";
            const invDate = new Date(inv.date || inv.createdAt);
            const startTimeStr = formatTime12h(invDate);
            const endEstimate = new Date(invDate.getTime() + 45 * 60000);
            const endTimeStr = formatTime12h(endEstimate);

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

            const itemNames = (inv.items || [])
                .map((item: any) => `${item.name}${item.quantity > 1 ? ` (x${item.quantity})` : ""}`)
                .join(" + ");
            const workDetails = itemNames ? `${itemNames} (${customerName})` : `Salon Service (${customerName})`;

            let offPercent = 0;
            if (inv.subtotal > 0 && inv.discount > 0) {
                offPercent = Math.round((inv.discount / inv.subtotal) * 100);
            }

            const paymentRemark = inv.paymentMethod ? `${inv.paymentMethod}` : "Paid";
            const statusRemark = inv.status === "paid" ? "Completed" : inv.status === "partially_paid" ? "Partial" : inv.status;
            const remark = `${paymentRemark} · ${statusRemark}`;

            if (inv.appointment) {
                processedAppointmentIds.add(String(inv.appointment));
            }

            workRows.push({
                id: String(inv._id),
                type: "invoice",
                sl: workSl++,
                startTime: startTimeStr,
                endTime: endTimeStr,
                expertName: expertNames,
                workDetails: workDetails,
                offPercent: offPercent > 0 ? `${offPercent}%` : "—",
                amount: Number(inv.totalAmount) || 0,
                remark: remark,
                customer: customerName,
                invoiceNumber: inv.invoiceNumber,
            });
        }

        for (const appt of todayAppointments as any[]) {
            if (processedAppointmentIds.has(String(appt._id))) continue;

            const customerName = appt.customer?.name || "Client";
            const expertName = appt.staff?.name || "Staff";
            const serviceNames = (appt.services || []).map((s: any) => s.name).join(" + ") || "Booked Service";
            const workDetails = `${serviceNames} (${customerName})`;

            let offPercent = 0;
            if (appt.subtotal > 0 && appt.discount > 0) {
                offPercent = Math.round((appt.discount / appt.subtotal) * 100);
            }

            workRows.push({
                id: String(appt._id),
                type: "appointment",
                sl: workSl++,
                startTime: appt.startTime || "—",
                endTime: appt.endTime || "—",
                expertName: expertName,
                workDetails: workDetails,
                offPercent: offPercent > 0 ? `${offPercent}%` : "—",
                amount: Number(appt.totalAmount) || 0,
                remark: `Appt · ${appt.status}`,
                customer: customerName,
            });
        }

        const totalWorkAmount = workRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

        // 3. Fetch Today's Expenses
        const todayExpenses = await Expense.find({
            date: { $gte: startOfDay, $lte: endOfDay },
        })
            .populate("recordedBy", "name")
            .sort({ date: 1, createdAt: 1 })
            .lean();

        // 4. Fetch Month-to-Date Expenses
        const monthlyExpensesList = await Expense.find({
            date: { $gte: startOfMonth, $lte: endOfMonth },
        }).lean();

        const monthlyExpenseTotal = monthlyExpensesList.reduce(
            (sum, e: any) => sum + (Number(e.amount) || 0),
            0
        );

        let expSl = 1;
        const expenseRows = todayExpenses.map((e: any) => ({
            id: String(e._id),
            sl: expSl++,
            expensesDetails: e.title ? `${e.title}${e.category ? ` (${e.category})` : ""}` : e.category || "Expense",
            amount: Number(e.amount) || 0,
            sign: e.recordedBy?.name || e.reference || "",
            remark: e.notes || e.paymentMethod || "",
            category: e.category,
        }));

        const todayExpenseTotal = expenseRows.reduce((sum, r) => sum + r.amount, 0);

        // 5. Fetch Month-to-Date Invoices
        const monthlyInvoices = await Invoice.find({
            date: { $gte: startOfMonth, $lte: endOfMonth },
            status: { $ne: "cancelled" },
        })
            .populate("staff", "name")
            .populate("staffAssignments.staff", "name")
            .lean();

        const isCash = (pm: string = "") => /cash/i.test(pm);
        const isCard = (pm: string = "") => /card|visa|master|pos|amex|debit|credit/i.test(pm);

        // Today Summary Metrics
        let todayTotalSale = 0;
        let todayCashInHand = 0;
        let todayCashInCard = 0;
        const todayCustomerSet = new Set<string>();

        for (const inv of todayInvoices as any[]) {
            const amount = Number(inv.totalAmount) || 0;
            const paid = Number(inv.amountPaid) || amount;
            const pm = inv.paymentMethod || "Cash";

            todayTotalSale += amount;
            if (isCard(pm)) {
                todayCashInCard += paid;
            } else {
                todayCashInHand += paid;
            }

            if (inv.customer?._id || inv.customer) {
                todayCustomerSet.add(String(inv.customer?._id || inv.customer));
            } else {
                todayCustomerSet.add(`walkin-${inv._id}`);
            }
        }

        // Monthly Summary Metrics
        let monthlyTotalSale = 0;
        let monthlyTotalCard = 0;
        let monthlyTotalCash = 0;
        const monthlyCustomerSet = new Set<string>();

        for (const inv of monthlyInvoices as any[]) {
            const amount = Number(inv.totalAmount) || 0;
            const paid = Number(inv.amountPaid) || amount;
            const pm = inv.paymentMethod || "Cash";

            monthlyTotalSale += amount;
            if (isCard(pm)) {
                monthlyTotalCard += paid;
            } else {
                monthlyTotalCash += paid;
            }

            if (inv.customer?._id || inv.customer) {
                monthlyCustomerSet.add(String(inv.customer?._id || inv.customer));
            } else {
                monthlyCustomerSet.add(`walkin-${inv._id}`);
            }
        }

        const monthlyHandOver = monthlyTotalSale - monthlyExpenseTotal;

        // 6. Expert Sales Breakdown
        const allStaff = await Staff.find({ isActive: true })
            .select("name designation commissionRate")
            .sort({ name: 1 })
            .lean();

        const expertRows = allStaff.map((st: any) => {
            const staffIdStr = String(st._id);

            let staffTodayClients = 0;
            let staffTodaySale = 0;

            for (const inv of todayInvoices as any[]) {
                const assigned = (inv.staffAssignments || []).find(
                    (a: any) => String(a.staff?._id || a.staff) === staffIdStr
                );
                const isPrimary = String(inv.staff?._id || inv.staff) === staffIdStr;

                if (assigned || isPrimary) {
                    staffTodayClients++;
                    staffTodaySale += Number(inv.totalAmount) || 0;
                }
            }

            let staffMonthlySale = 0;
            for (const inv of monthlyInvoices as any[]) {
                const assigned = (inv.staffAssignments || []).find(
                    (a: any) => String(a.staff?._id || a.staff) === staffIdStr
                );
                const isPrimary = String(inv.staff?._id || inv.staff) === staffIdStr;

                if (assigned || isPrimary) {
                    staffMonthlySale += Number(inv.totalAmount) || 0;
                }
            }

            return {
                id: staffIdStr,
                expertName: st.name,
                clientCount: staffTodayClients,
                todaySale: Math.round(staffTodaySale * 100) / 100,
                totalSale: Math.round(staffMonthlySale * 100) / 100,
                remarks: st.designation || "Expert",
            };
        });

        // Filter expert rows to only staff with activity or active staff
        const todayClientTotal = todayCustomerSet.size;
        const monthlyClientTotal = monthlyCustomerSet.size;

        return NextResponse.json({
            success: true,
            data: {
                date: formattedDate,
                day: dayName,
                worksheet: {
                    rows: workRows,
                    totalAmount: Math.round(totalWorkAmount * 100) / 100,
                },
                expenses: {
                    rows: expenseRows,
                    total: Math.round(todayExpenseTotal * 100) / 100,
                },
                experts: {
                    rows: expertRows,
                    todayClientTotal,
                    monthlyClientTotal,
                },
                summary: {
                    today: {
                        totalSale: Math.round(todayTotalSale * 100) / 100,
                        totalExpense: Math.round(todayExpenseTotal * 100) / 100,
                        cashInCard: Math.round(todayCashInCard * 100) / 100,
                        cashInHand: Math.round(todayCashInHand * 100) / 100,
                    },
                    monthly: {
                        monthlySale: Math.round(monthlyTotalSale * 100) / 100,
                        monthlyExpense: Math.round(monthlyExpenseTotal * 100) / 100,
                        totalCard: Math.round(monthlyTotalCard * 100) / 100,
                        monthlyHandOver: Math.round(monthlyHandOver * 100) / 100,
                    },
                },
                changeDetails: {
                    cardAmount: Math.round(todayCashInCard * 100) / 100,
                },
            },
        });
    } catch (error: any) {
        console.error("Daily closing sheet report error:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to load report data" },
            { status: 500 }
        );
    }
}
