import { NextRequest, NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Invoice from "@/models/Invoice";
import Customer from "@/models/Customer";
import { initModels } from "@/lib/initModels";
import { checkPermission } from "@/lib/rbac";
import { sendInvoiceEmail } from "@/lib/notifications";

// POST /api/invoices/[id]/send-email - Send/resend invoice email to customer
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const permissionError = await checkPermission(request, 'invoices', 'view');
        if (permissionError) return permissionError;

        await connectToDB();
        initModels();
        const { id } = await params;

        const invoice = await Invoice.findById(id).populate('customer');
        if (!invoice) {
            return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 });
        }

        const body = await request.json().catch(() => ({}));
        const customer = invoice.customer as any;
        const targetEmail = body.email || customer?.email;

        if (!targetEmail) {
            return NextResponse.json({
                success: false,
                error: "No email address found for this customer. Please provide an email address."
            }, { status: 400 });
        }

        const emailSent = await sendInvoiceEmail({
            customer: {
                name: customer?.name || "Customer",
                email: targetEmail,
                phone: customer?.phone,
            },
            invoice: {
                invoiceNumber: invoice.invoiceNumber,
                date: invoice.date || invoice.createdAt,
                items: (invoice.items || []).map((it: any) => ({
                    name: it.name || 'Item',
                    quantity: it.quantity || 1,
                    price: it.price || 0,
                    total: it.total || (it.price * (it.quantity || 1)),
                    itemModel: it.itemModel,
                })),
                subtotal: invoice.subtotal,
                tax: invoice.tax,
                discount: invoice.discount,
                totalAmount: invoice.totalAmount,
                amountPaid: invoice.amountPaid || 0,
                status: invoice.status,
                paymentMethod: invoice.paymentMethod,
                notes: invoice.notes,
            },
        });

        if (!emailSent) {
            return NextResponse.json({
                success: false,
                error: "Failed to send email. Please check your SMTP settings in Settings."
            }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Invoice email successfully sent to ${targetEmail}`
        });
    } catch (error: any) {
        console.error("Error in invoice send-email route:", error);
        return NextResponse.json({
            success: false,
            error: error?.message || "Failed to send invoice email"
        }, { status: 500 });
    }
}

