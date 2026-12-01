
import mongoose, { Schema, Document } from 'mongoose';

export interface IInvoice extends Document {
    invoiceNumber: string;
    customer: mongoose.Types.ObjectId;
    appointment?: mongoose.Types.ObjectId;
    items: {
        item: mongoose.Types.ObjectId; // Service, Product, TreatmentPlan or ServicePackage ID
        itemModel: 'Service' | 'Product' | 'TreatmentPlan' | 'ServicePackage';
        name: string;
        price: number;
        quantity: number;
        discount: number; // Amount
        total: number;
        // Package only: snapshot of the bundled items at time of sale
        packageItems?: {
            item: mongoose.Types.ObjectId;
            itemModel: 'Service' | 'Product';
            name: string;
            unitPrice: number;
            quantity: number;
        }[];
        validUntil?: Date;
    }[];
    subtotal: number;
    tax: number;
    discount: number; // Global discount
    totalAmount: number;
    amountPaid: number;
    tips: number;
    paymentMethod: string; // Cash, Card, etc.
    deliveryStatus: 'pending' | 'shipped' | 'delivered' | 'returned' | 'cancelled';
    status: 'paid' | 'pending' | 'partially_paid' | 'cancelled';
    staff?: mongoose.Types.ObjectId;
    staffAssignments: {
        staff: mongoose.Types.ObjectId;
        percentage: number;
        commission: number;
        tip: number;
    }[];
    commission: number;
    notes?: string;
    source?: string;
    date: Date;
}

const invoiceSchema = new Schema<IInvoice>(
    {
        invoiceNumber: { type: String, required: true, unique: true },
        customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
        appointment: { type: Schema.Types.ObjectId, ref: 'Appointment' },
        source: { type: String, default: 'pos' },
        items: [
            {
                item: { type: Schema.Types.ObjectId, required: true, refPath: 'items.itemModel' },
                itemModel: { type: String, required: true, enum: ['Service', 'Product', 'TreatmentPlan', 'ServicePackage'] },
                name: String,
                price: Number,
                quantity: { type: Number, default: 1 },
                discount: { type: Number, default: 0 },
                total: Number,
                packageItems: {
                    type: [
                        {
                            item: { type: Schema.Types.ObjectId },
                            itemModel: { type: String, enum: ['Service', 'Product'] },
                            name: String,
                            unitPrice: { type: Number, default: 0 },
                            quantity: { type: Number, default: 1 },
                            _id: false,
                        },
                    ],
                    default: undefined,
                },
                validUntil: { type: Date },
            },
        ],
        subtotal: { type: Number, required: true },
        tax: { type: Number, default: 0 },
        discount: { type: Number, default: 0 },
        totalAmount: { type: Number, required: true },
        amountPaid: { type: Number, default: 0 },
        tips: { type: Number, default: 0 },
        paymentMethod: { type: String, default: 'Cash' },
        deliveryStatus: {
            type: String,
            enum: ['pending', 'shipped', 'delivered', 'returned', 'cancelled'],
            default: 'pending',
        },
        status: {
            type: String,
            enum: ['paid', 'pending', 'partially_paid', 'cancelled'],
            default: 'paid',
        },
        staff: { type: Schema.Types.ObjectId, ref: 'Staff' },
        staffAssignments: [
            {
                staff: { type: Schema.Types.ObjectId, ref: 'Staff' },
                percentage: { type: Number, default: 0 },
                commission: { type: Number, default: 0 },
                tip: { type: Number, default: 0 },
            },
        ],
        commission: { type: Number, default: 0 },
        notes: String,
        date: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

// Optimize query performance
invoiceSchema.index({ date: 1, status: 1 });
invoiceSchema.index({ customer: 1 });

if (process.env.NODE_ENV === 'development') {
    delete mongoose.models.Invoice;
}

export default mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', invoiceSchema);
