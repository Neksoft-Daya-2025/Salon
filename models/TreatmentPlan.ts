
import mongoose, { Schema, Document } from 'mongoose';

export interface ITreatmentSession {
    date: Date;
    price: number;
    status: 'scheduled' | 'completed' | 'cancelled';
    staff: mongoose.Types.ObjectId[];
}

export interface ITreatmentPlan extends Document {
    customer: mongoose.Types.ObjectId;
    name: string;
    description?: string;
    sessions: ITreatmentSession[];
    totalPrice: number;
    invoice?: mongoose.Types.ObjectId;
    status: 'active' | 'completed' | 'cancelled';
    date: Date;
}

const treatmentSessionSchema = new Schema<ITreatmentSession>({
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    staff: [{ type: Schema.Types.ObjectId, ref: 'Staff' }],
    status: {
        type: String,
        enum: ['scheduled', 'completed', 'cancelled'],
        default: 'scheduled',
    },
});

const treatmentPlanSchema = new Schema<ITreatmentPlan>(
    {
        customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
        name: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        sessions: [treatmentSessionSchema],
        totalPrice: { type: Number, required: true, min: 0 },
        invoice: { type: Schema.Types.ObjectId, ref: 'Invoice' },
        status: {
            type: String,
            enum: ['active', 'completed', 'cancelled'],
            default: 'active',
        },
        date: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

// Optimize query performance
treatmentPlanSchema.index({ customer: 1, date: -1 });
treatmentPlanSchema.index({ status: 1 });

if (process.env.NODE_ENV === 'development') {
    delete mongoose.models.TreatmentPlan;
}

export default mongoose.models.TreatmentPlan || mongoose.model<ITreatmentPlan>('TreatmentPlan', treatmentPlanSchema);
