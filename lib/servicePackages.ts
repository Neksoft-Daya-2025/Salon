import mongoose from "mongoose";
import Service from "@/models/Service";
import Product from "@/models/Product";
import type { IServicePackageItem } from "@/models/ServicePackage";

export class PackageValidationError extends Error {}

interface RawPackageItem {
    item: string;
    itemModel: 'Service' | 'Product';
    quantity?: number;
}

/**
 * Resolves raw package items against the catalog, snapshotting the current
 * name and price of each service/product. Duplicate entries are merged.
 */
export async function buildPackageItems(rawItems: RawPackageItem[]): Promise<{
    items: IServicePackageItem[];
    regularPrice: number;
}> {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        throw new PackageValidationError("A package must include at least one service or product");
    }

    // Merge duplicates (same item + model) by summing quantities
    const merged = new Map<string, RawPackageItem & { quantity: number }>();
    for (const raw of rawItems) {
        if (!raw?.item || !['Service', 'Product'].includes(raw.itemModel)) {
            throw new PackageValidationError("Invalid package item");
        }
        if (!mongoose.Types.ObjectId.isValid(raw.item)) {
            throw new PackageValidationError("Invalid package item id");
        }
        const qty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
        const key = `${raw.itemModel}:${raw.item}`;
        const existing = merged.get(key);
        if (existing) existing.quantity += qty;
        else merged.set(key, { item: raw.item, itemModel: raw.itemModel, quantity: qty });
    }

    const entries = Array.from(merged.values());
    const serviceIds = entries.filter(e => e.itemModel === 'Service').map(e => e.item);
    const productIds = entries.filter(e => e.itemModel === 'Product').map(e => e.item);

    const [services, products] = await Promise.all([
        serviceIds.length ? Service.find({ _id: { $in: serviceIds } }).select('name price').lean() : [],
        productIds.length ? Product.find({ _id: { $in: productIds } }).select('name price').lean() : [],
    ]);

    const lookup = new Map<string, { name: string; price: number }>();
    (services as any[]).forEach(s => lookup.set(`Service:${s._id}`, { name: s.name, price: s.price || 0 }));
    (products as any[]).forEach(p => lookup.set(`Product:${p._id}`, { name: p.name, price: p.price || 0 }));

    let regularPrice = 0;
    const items: IServicePackageItem[] = entries.map(entry => {
        const found = lookup.get(`${entry.itemModel}:${entry.item}`);
        if (!found) {
            throw new PackageValidationError(`${entry.itemModel} not found in catalog`);
        }
        regularPrice += found.price * entry.quantity;
        return {
            item: new mongoose.Types.ObjectId(entry.item),
            itemModel: entry.itemModel,
            name: found.name,
            unitPrice: found.price,
            quantity: entry.quantity,
        };
    });

    return { items, regularPrice: Math.round(regularPrice * 100) / 100 };
}

/** Normalizes a YYYY-MM-DD (or ISO) string to a Date; empty -> null. */
export function parsePackageDate(value: unknown, endOfDay = false): Date | null {
    if (!value || typeof value !== 'string') return null;
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = new Date(isDateOnly ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}` : value);
    return isNaN(date.getTime()) ? null : date;
}

/** Mongo filter matching packages that are active and inside their availability window. */
export function availablePackagesFilter(now = new Date()) {
    return {
        status: 'active',
        $and: [
            { $or: [{ availableFrom: null }, { availableFrom: { $lte: now } }] },
            { $or: [{ availableUntil: null }, { availableUntil: { $gte: now } }] },
        ],
    };
}

/** Picks and sanitizes editable package fields from a request body. */
export function sanitizePackageFields(body: any) {
    const data: Record<string, any> = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.code !== undefined) data.code = body.code ? String(body.code).trim().toUpperCase() : undefined;
    if (body.description !== undefined) data.description = body.description;
    if (body.image !== undefined) data.image = body.image;
    if (body.category !== undefined) data.category = body.category || null;
    if (body.price !== undefined) data.price = Math.max(0, Number(body.price) || 0);
    if (body.validityDays !== undefined) data.validityDays = Math.max(0, Math.floor(Number(body.validityDays) || 0));
    if (body.availableFrom !== undefined) data.availableFrom = parsePackageDate(body.availableFrom);
    if (body.availableUntil !== undefined) data.availableUntil = parsePackageDate(body.availableUntil, true);
    if (body.gender !== undefined) data.gender = body.gender;
    if (body.featured !== undefined) data.featured = !!body.featured;
    if (body.terms !== undefined) data.terms = body.terms;
    if (body.status !== undefined) data.status = body.status === 'inactive' ? 'inactive' : 'active';
    return data;
}
