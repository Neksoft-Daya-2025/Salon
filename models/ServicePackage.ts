
import mongoose, { Schema, Document } from 'mongoose';

export type PackageItemModel = 'Service' | 'Product';

export interface IServicePackageItem {
    item: mongoose.Types.ObjectId;
    itemModel: PackageItemModel;
    name: string;
    unitPrice: number; // Snapshot of the catalog price at the time the package was saved
    quantity: number;
}

export interface IServicePackage extends Document {
    name: string;
    code?: string;
    description?: string;
    image?: string;
    category?: mongoose.Types.ObjectId;
    items: IServicePackageItem[];
    regularPrice: number; // Sum of (unitPrice * quantity) for all included items
    price: number; // Selling price of the package
    validityDays: number; // 0 = never expires
    availableFrom?: Date;
    availableUntil?: Date;
    gender: 'male' | 'female' | 'unisex';
    featured: boolean;
    terms?: string;
    status: 'active' | 'inactive';
    totalSold: number;
    totalRevenue: number;
    createdAt: Date;
    updatedAt: Date;
}

const servicePackageItemSchema = new Schema<IServicePackageItem>(
    {
        item: { type: Schema.Types.ObjectId, required: true, refPath: 'items.itemModel' },
        itemModel: { type: String, required: true, enum: ['Service', 'Product'] },
        name: { type: String, required: true, trim: true },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1, default: 1 },
    },
    { _id: false }
);

const servicePackageSchema = new Schema<IServicePackage>(
    {
        name: { type: String, required: true, trim: true },
        code: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
        description: { type: String, trim: true },
        image: { type: String },
        category: { type: Schema.Types.ObjectId, ref: 'ServiceCategory' },
        items: {
            type: [servicePackageItemSchema],
            validate: {
                validator: (v: IServicePackageItem[]) => Array.isArray(v) && v.length > 0,
                message: 'A package must include at least one item',
            },
        },
        regularPrice: { type: Number, required: true, min: 0, default: 0 },
        price: { type: Number, required: true, min: 0 },
        validityDays: { type: Number, default: 0, min: 0 },
        availableFrom: { type: Date },
        availableUntil: { type: Date },
        gender: {
            type: String,
            enum: ['male', 'female', 'unisex'],
            default: 'unisex',
        },
        featured: { type: Boolean, default: false },
        terms: { type: String, trim: true },
        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },
        totalSold: { type: Number, default: 0 },
        totalRevenue: { type: Number, default: 0 },
    },
    { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Savings helpers available on every serialized package
servicePackageSchema.virtual('savings').get(function (this: IServicePackage) {
    return Math.max(0, (this.regularPrice || 0) - (this.price || 0));
});

servicePackageSchema.virtual('savingsPercent').get(function (this: IServicePackage) {
    if (!this.regularPrice) return 0;
    return Math.max(0, Math.round(((this.regularPrice - this.price) / this.regularPrice) * 100));
});

servicePackageSchema.index({ status: 1, featured: -1, name: 1 });

if (process.env.NODE_ENV === 'development') {
    delete mongoose.models.ServicePackage;
}

export default mongoose.models.ServicePackage ||
    mongoose.model<IServicePackage>('ServicePackage', servicePackageSchema);
