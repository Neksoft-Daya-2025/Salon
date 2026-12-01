import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Deposit from "@/models/Deposit";
import Invoice from "@/models/Invoice";
import Customer from "@/models/Customer";
import { initModels } from "@/lib/initModels";
import { sendPaymentReceiptEmail } from "@/lib/notifications";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();
        const { searchParams } = new URL(request.url);
        const invoiceId = searchParams.get("invoiceId");

        let query = {};
        if (invoiceId) query = { invoice: invoiceId };

        const deposits = await Deposit.find(query).populate('customer').sort({ createdAt: -1 });
        return NextResponse.json({ success: true, data: deposits });
    } catch (error) {
        return NextResponse.json({ success: false, error: "Failed to fetch deposits" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        await connectToDB();
        initModels();
        const body = await request.json();

        // 1. Create the deposit
        const deposit = await Deposit.create(body);

        // 2. Update the invoice paidAmount and status
        const invoice = await Invoice.findById(body.invoice);
        let emailSent = false;

        if (invoice) {
            const newPaidAmount = (invoice.amountPaid || 0) + body.amount;
            invoice.amountPaid = newPaidAmount;

            if (newPaidAmount >= invoice.totalAmount) {
                invoice.status = 'paid';
            } else if (newPaidAmount > 0) {
                invoice.status = 'partially_paid';
            }

            if (body.paymentMethod) {
                invoice.paymentMethod = body.paymentMethod;
            }

            await invoice.save();

            // 3. Send payment receipt email to customer if email is available
            try {
                const customerId = deposit.customer?._id || deposit.customer || invoice.customer?._id || invoice.customer;
                let customerName = 'Valued Customer';
                let customerEmail = '';

                if (customerId) {
                    const customer = await Customer.findById(customerId);
                    if (customer) {
                        customerName = customer.name;
                        customerEmail = customer.email;
                    }
                }

                if (!customerEmail && body.customerEmail) {
                    customerEmail = body.customerEmail;
                    customerName = body.customerName || customerName;
                }

                if (customerEmail) {
                    emailSent = await sendPaymentReceiptEmail({
                        customer: {
                            name: customerName,
                            email: customerEmail,
                        },
                        payment: {
                            amount: deposit.amount,
                            paymentMethod: deposit.paymentMethod || 'Cash',
                            date: deposit.date || deposit.createdAt || new Date(),
                            notes: deposit.notes,
                        },
                        invoice: {
                            invoiceNumber: invoice.invoiceNumber,
                            totalAmount: invoice.totalAmount,
                            amountPaid: newPaidAmount,
                            status: invoice.status,
                        },
                    });
                }
            } catch (emailErr) {
                console.error("Failed to send payment receipt email:", emailErr);
            }
        }

        return NextResponse.json({ success: true, data: deposit, emailSent });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
