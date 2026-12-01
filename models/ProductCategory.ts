import mongoose, { Schema, Document } from 'mongoose';

export interface IProductCategory extends Document {
    name: string;
    description?: string;
    slug: string;
    status: 'active' | 'inactive';
}

const productCategorySchema = new Schema<IProductCategory>(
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

export default mongoose.models.ProductCategory || mongoose.model<IProductCategory>('ProductCategory', productCategorySchema);
