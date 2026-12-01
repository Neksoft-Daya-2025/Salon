import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Customer from "@/models/Customer";
import Invoice from "@/models/Invoice";
import Settings from "@/models/Settings";
import Product from "@/models/Product";
import Service from "@/models/Service";
import { initModels } from "@/lib/initModels";
import { sendOrderConfirmationEmail } from "@/lib/notifications";

export async function POST(request: Request) {
    try {
        await connectToDB();
        initModels();

        const body = await request.json();
        const { customerName, customerEmail, customerPhone, shippingAddress, notes, items } = body;

        // Validate required fields
        if (!customerName || !customerPhone || !shippingAddress || !items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({
                success: false,
                error: "Customer name, phone number, shipping address, and at least one item are required"
            }, { status: 400 });
        }

        const cleanPhone = customerPhone.trim();
        const cleanName = customerName.trim();
        const cleanEmail = customerEmail?.trim() || "";
        const cleanAddress = shippingAddress.trim();

        // 1. Find or create customer based on phone number
        let customer = await Customer.findOne({ phone: cleanPhone });
        if (!customer) {
            customer = await Customer.create({
                name: cleanName,
                email: cleanEmail || undefined,
                phone: cleanPhone,
                address: cleanAddress,
                status: 'active',
                totalPurchases: 0,
                loyaltyPoints: 0
            });
        } else {
            // Update address/email if provided and missing
            let updated = false;
            if (cleanAddress && !customer.address) {
                customer.address = cleanAddress;
                updated = true;
            }
            if (cleanEmail && !customer.email) {
                customer.email = cleanEmail;
                updated = true;
            }
            if (updated) {
                await customer.save();
            }
        }

        // 2. Process invoice items and calculate subtotal
        const invoiceItems = [];
        let subtotal = 0;

        for (const item of items) {
            const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
            let price = item.price || 0;
            let name = item.name || "Item";

            if (item.type === 'product' || item.itemModel === 'Product') {
                // Verify product and check stock
                const product = await Product.findById(item.id || item.item);
                if (product) {
                    price = product.price;
                    name = product.name;
                    // Decrement stock if available
                    if (product.stock !== undefined && product.stock >= qty) {
                        product.stock -= qty;
                        await product.save();
                    }
                }
                const itemTotal = price * qty;
                subtotal += itemTotal;
                invoiceItems.push({
                    item: item.id || item.item,
                    itemModel: 'Product' as const,
                    name,
                    price,
                    quantity: qty,
                    discount: 0,
                    total: itemTotal
                });
            } else if (item.type === 'service' || item.itemModel === 'Service') {
                const service = await Service.findById(item.id || item.item);
                if (service) {
                    price = service.price;
                    name = service.name;
                }
                const itemTotal = price * qty;
                subtotal += itemTotal;
                invoiceItems.push({
                    item: item.id || item.item,
                    itemModel: 'Service' as const,
                    name,
                    price,
                    quantity: qty,
                    discount: 0,
                    total: itemTotal
                });
            }
        }

        if (invoiceItems.length === 0) {
            return NextResponse.json({
                success: false,
                error: "No valid items found in order"
            }, { status: 400 });
        }

        // 3. Tax and Shipping calculation
        const settings = await Settings.findOne();
        const taxRate = settings?.taxRate || 0;
        const tax = subtotal * (taxRate / 100);

        // Shipping fee applies if there is a subtotal
        const shippingFee = subtotal === 0 ? 0 : settings?.shippingFee ?? 15;
        const totalAmount = subtotal + tax + shippingFee;

        // 4. Generate unique Invoice Number
        const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
        let nextNum = 1;
        if (lastInvoice?.invoiceNumber) {
            const parts = lastInvoice.invoiceNumber.split('-');
            const lastNum = parseInt(parts[parts.length - 1] || "0");
            if (!isNaN(lastNum)) nextNum = lastNum + 1;
        }
        const invoiceNumber = `INV-${new Date().getFullYear()}-${nextNum.toString().padStart(5, '0')}`;

        // 5. Create Invoice
        const invoiceNotes = [
            `Delivery Address: ${cleanAddress}`,
            notes ? `Notes: ${notes}` : '',
            shippingFee > 0 ? `Shipping Fee: $${shippingFee.toFixed(2)}` : 'Free Shipping'
        ].filter(Boolean).join('\n');

        const invoice = await Invoice.create({
            invoiceNumber,
            customer: customer._id,
            source: 'web',
            items: invoiceItems,
            subtotal,
            tax,
            discount: 0,
            totalAmount,
            amountPaid: 0,
            tips: 0,
            paymentMethod: 'Cash',
            status: 'pending',
            notes: invoiceNotes,
            date: new Date()
        });

        // Update customer totalPurchases counter
        customer.totalPurchases = (customer.totalPurchases || 0) + totalAmount;
        await customer.save();

        // Send order confirmation email to customer
        let emailSent = false;
        const targetEmail = customer.email || cleanEmail;
        if (targetEmail) {
            try {
                emailSent = await sendOrderConfirmationEmail({
                    customerName: customer.name,
                    customerEmail: targetEmail,
                    customerPhone: customer.phone,
                    shippingAddress: cleanAddress,
                    invoiceNumber: invoice.invoiceNumber,
                    orderDate: invoice.date,
                    items: invoiceItems.map((it: any) => ({
                        name: it.name,
                        quantity: it.quantity,
                        price: it.price,
                        total: it.total,
                        itemModel: it.itemModel,
                    })),
                    subtotal: invoice.subtotal,
                    tax: invoice.tax,
                    shippingFee,
                    totalAmount: invoice.totalAmount,
                    paymentMethod: 'Cash on Delivery (COD)',
                    notes,
                });
            } catch (emailErr) {
                console.error("Failed to send order confirmation email:", emailErr);
            }
        }

        return NextResponse.json({
            success: true,
            message: "Order placed successfully! Payment will be collected on Cash on Delivery.",
            emailSent,
            data: {
                invoiceId: invoice._id,
                invoiceNumber,
                customerName: customer.name,
                customerPhone: customer.phone,
                totalAmount,
                subtotal,
                tax,
                shippingFee,
                paymentMethod: 'Cash on Delivery (COD)',
                status: 'pending',
                date: invoice.date
            }
        });
    } catch (error: any) {
        console.error("Checkout API error:", error);
        return NextResponse.json({
            success: false,
            error: error.message || "Failed to process order checkout"
        }, { status: 500 });
    }
}
