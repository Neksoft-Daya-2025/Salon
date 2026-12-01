import mongoose, { Schema, Document } from 'mongoose';

export interface IBrand extends Document {
    name: string;
    description?: string;
    slug: string;
    status: 'active' | 'inactive';
}

const brandSchema = new Schema<IBrand>(
    {
        name: { type: String, required: true, trim: true, unique: true },
        description: { type: String, trim: true },
        slug: { type: String, trim: true, unique: true },
        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },
    },
    { timestamps: true }
);

export default mongoose.models.Brand || mongoose.model<IBrand>('Brand', brandSchema);
