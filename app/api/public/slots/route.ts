import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import StaffSlot from "@/models/StaffSlot";
import Appointment from "@/models/Appointment";
import Staff from "@/models/Staff";
import { initModels } from "@/lib/initModels";
import { parse, format, isBefore, isAfter } from "date-fns";

export async function GET(request: Request) {
    try {
        await connectToDB();
        initModels();

        const { searchParams } = new URL(request.url);
        const staffId = searchParams.get("staffId");
        const date = searchParams.get("date");

        if (!staffId || !date) {
            return NextResponse.json({ success: false, error: "staffId and date are required" }, { status: 400 });
        }

        const dateStr = date.includes('T') ? date : date + 'T00:00:00';
        const selectedDate = new Date(dateStr);
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Get date-specific slots first
        let storedSlots = await StaffSlot.find({
            staff: staffId,
            type: 'date',
            date: { $gte: startOfDay, $lte: endOfDay }
        }).sort({ startTime: 1 });

        // Fallback to day-based slots
        if (storedSlots.length === 0) {
            const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const dayName = dayNames[selectedDate.getDay()];
            storedSlots = await StaffSlot.find({
                staff: staffId,
                type: 'day',
                dayOfWeek: dayName
            }).sort({ startTime: 1 });
        }

        // Get existing appointments to mark slots as booked
        const existingAppointments = await Appointment.find({
            staff: staffId,
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $nin: ['cancelled'] }
        });

        const processedSlots = storedSlots.map((slot: any) => {
            if (!slot.isAvailable) return { ...slot.toObject(), isAvailable: false };

            const slotStart = parse(slot.startTime, "HH:mm", new Date());
            const slotEnd = parse(slot.endTime, "HH:mm", new Date());

            const isBooked = existingAppointments.some((apt: any) => {
                const aptStart = parse(apt.startTime, "HH:mm", new Date());
                const aptEnd = parse(apt.endTime, "HH:mm", new Date());
                return (
                    (isBefore(slotStart, aptEnd) && isAfter(slotEnd, aptStart)) ||
                    format(slotStart, "HH:mm") === apt.startTime
                );
            });

            return { ...slot.toObject(), isAvailable: !isBooked };
        });

        return NextResponse.json({ success: true, data: processedSlots });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: "Failed to fetch slots" }, { status: 500 });
    }
}
