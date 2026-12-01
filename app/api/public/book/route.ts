import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import Appointment from "@/models/Appointment";
import Customer from "@/models/Customer";
import Invoice from "@/models/Invoice";
import Settings from "@/models/Settings";
import Staff from "@/models/Staff";
import Service from "@/models/Service";
import { initModels } from "@/lib/initModels";
import { sendAppointmentBookingEmail } from "@/lib/notifications";

export async function POST(request: Request) {
    try {
        await connectToDB();
        initModels();

        const body = await request.json();
        const { customerName, customerEmail, customerPhone, staffId, serviceIds, date, startTime, notes } = body;

        // Validate required fields
        if (!customerName || !customerPhone || !staffId || !serviceIds?.length || !date || !startTime) {
            return NextResponse.json({
                success: false,
                error: "Customer name, phone, staff, services, date and time are required"
            }, { status: 400 });
        }

        // Find or create customer
        let customer = await Customer.findOne({ phone: customerPhone.trim() });
        if (!customer) {
            customer = await Customer.create({
                name: customerName.trim(),
                email: customerEmail?.trim() || undefined,
                phone: customerPhone.trim(),
                status: 'active'
            });
        } else if (customerEmail?.trim() && !customer.email) {
            customer.email = customerEmail.trim();
            await customer.save();
        }

        // Fetch services
        const services = await Service.find({ _id: { $in: serviceIds } });
        if (services.length === 0) {
            return NextResponse.json({ success: false, error: "No valid services found" }, { status: 400 });
        }

        // Build service items
        const serviceItems = services.map((s: any) => ({
            service: s._id,
            name: s.name,
            price: s.price,
            duration: s.duration,
        }));

        const subtotal = serviceItems.reduce((acc, s) => acc + s.price, 0);
        const totalDuration = serviceItems.reduce((acc, s) => acc + s.duration, 0);

        // Calculate end time
        const [startHour, startMin] = startTime.split(':').map(Number);
        const endMinutes = startHour * 60 + startMin + totalDuration;
        const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

        // Get settings for tax
        const settings = await Settings.findOne();
        const taxRate = settings?.taxRate || 0;
        const tax = subtotal * (taxRate / 100);
        const totalAmount = subtotal + tax;

        // Get staff commission rate
        const staffMember = await Staff.findById(staffId);
        const staffRate = staffMember?.commissionRate || 0;
        let commission = 0;
        for (const item of serviceItems) {
            const svc = await Service.findById(item.service);
            const commType = svc?.commissionType || 'percentage';
            const commValue = svc?.commissionValue || staffRate;
            if (commType === 'percentage') {
                const share = subtotal > 0 ? (totalAmount * (item.price / subtotal)) : 0;
                commission += (share * commValue) / 100;
            } else {
                commission += commValue;
            }
        }

        // Create appointment with 'pending' status (not yet confirmed by staff)
        const appointment = await Appointment.create({
            customer: customer._id,
            staff: staffId,
            services: serviceItems,
            date: new Date(date),
            startTime,
            endTime,
            totalDuration,
            subtotal,
            tax,
            totalAmount,
            discount: 0,
            commission,
            tips: 0,
            status: 'pending',
            notes: notes || ''
        });

        // Create a pending invoice
        const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
        let nextNum = 1;
        if (lastInvoice?.invoiceNumber) {
            const lastNum = parseInt(lastInvoice.invoiceNumber.split('-').pop() || "0");
            if (!isNaN(lastNum)) nextNum = lastNum + 1;
        }
        const invoiceNumber = `INV-${new Date().getFullYear()}-${nextNum.toString().padStart(5, '0')}`;

        await Invoice.create({
            invoiceNumber,
            customer: customer._id,
            appointment: appointment._id,
            source: 'web',
            items: serviceItems.map(s => ({
                item: s.service,
                itemModel: 'Service',
                name: s.name,
                price: s.price,
                quantity: 1,
                total: s.price
            })),
            subtotal,
            tax,
            discount: 0,
            totalAmount,
            commission,
            staff: staffId,
            staffAssignments: staffId ? [{ staff: staffId, percentage: staffRate, commission }] : [],
            status: 'pending',
            date: new Date(date)
        });

        // Send appointment booking confirmation email to customer
        let emailSent = false;
        const targetEmail = customer.email || customerEmail?.trim();
        if (targetEmail) {
            try {
                emailSent = await sendAppointmentBookingEmail({
                    customerName: customer.name,
                    customerEmail: targetEmail,
                    customerPhone: customer.phone,
                    staffName: staffMember?.name || "Specialist",
                    date: appointment.date,
                    startTime: appointment.startTime,
                    endTime: appointment.endTime,
                    services: serviceItems.map((s: any) => ({
                        name: s.name,
                        price: s.price,
                        duration: s.duration,
                    })),
                    totalAmount: appointment.totalAmount,
                    status: appointment.status,
                    notes: appointment.notes,
                    source: 'website',
                });
            } catch (emailErr) {
                console.error("Failed to send appointment booking email:", emailErr);
            }
        }

        return NextResponse.json({
            success: true,
            message: "Appointment booked successfully! We'll confirm your booking shortly.",
            emailSent,
            data: {
                appointmentId: appointment._id,
                date,
                startTime,
                endTime,
                services: serviceItems.map(s => s.name),
                totalAmount,
                status: 'pending'
            }
        });
    } catch (error: any) {
        console.error("Booking error:", error);
        return NextResponse.json({
            success: false,
            error: error.message || "Failed to create booking"
        }, { status: 500 });
    }
}
