import mongoose, { Schema, Document } from 'mongoose';

export interface IReturn extends Document {
    returnNumber: string;
    invoice: mongoose.Types.ObjectId;
    customer?: mongoose.Types.ObjectId;
    products: {
        product: mongoose.Types.ObjectId;
        itemModel: 'Service' | 'Product' | 'TreatmentPlan';
        quantity: number;
        unitPrice: number;
        total: number;
        reason?: string;
    }[];
    refundAmount: number;
    taxAmount: number;
    refundMethod: string;
    status: 'pending' | 'approved' | 'declined' | 'completed';
    notes?: string;
    stockAdjusted?: boolean;
    createdBy?: mongoose.Types.ObjectId;
    date: Date;
}

const returnSchema = new Schema<IReturn>(
    {
        returnNumber: { type: String, required: true, unique: true },
        invoice: { type: Schema.Types.ObjectId, ref: 'Invoice', required: true },
        customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
        products: [
            {
                product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
                itemModel: {
                    type: String,
                    enum: ['Service', 'Product', 'TreatmentPlan'],
                    default: 'Product',
                },
                quantity: { type: Number, required: true, min: 1 },
                unitPrice: { type: Number, required: true, min: 0 },
                total: { type: Number, required: true, min: 0 },
                reason: { type: String, trim: true },
            },
        ],
        refundAmount: { type: Number, required: true, min: 0 },
        taxAmount: { type: Number, default: 0, min: 0 },
        refundMethod: { type: String, default: 'Cash' },
        status: {
            type: String,
            enum: ['pending', 'approved', 'declined', 'completed'],
            default: 'pending',
        },
        notes: { type: String, trim: true },
        stockAdjusted: { type: Boolean, default: false },
        createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
        date: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

returnSchema.index({ returnNumber: 1 });
returnSchema.index({ invoice: 1 });
returnSchema.index({ status: 1 });

export default mongoose.models.Return || mongoose.model<IReturn>('Return', returnSchema);
