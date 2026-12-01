import { redirect } from 'next/navigation';
import dbConnect from '@/lib/mongodb';
import { initModels } from '@/lib/initModels';
import Settings from '@/models/Settings';
import { getCurrencySymbol } from '@/lib/currency';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/store/Navbar';
import HeroSection from '@/components/store/HeroSection';
import FeaturedServices, { PublicServiceItem } from '@/components/store/FeaturedServices';
import FeaturedProducts, { PublicProductItem } from '@/components/store/FeaturedProducts';
import QuickBookingSection from '@/components/store/QuickBookingSection';
import WhyChooseUs from '@/components/store/WhyChooseUs';
import TestimonialsSection from '@/components/store/TestimonialsSection';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';

export const dynamic = 'force-dynamic';

export default async function Home() {
    let services: PublicServiceItem[] = [];
    let products: PublicProductItem[] = [];
    let websiteSettings: any = null;

    try {
        await dbConnect();
        const { User, Service, Product } = initModels();
        const [userCount, settingsDoc] = await Promise.all([
            User.countDocuments(),
            Settings.findOne({}).lean()
        ]);
        websiteSettings = settingsDoc ? {
            ...settingsDoc,
            symbol: getCurrencySymbol((settingsDoc as any).currency || 'USD')
        } : null;

        if (userCount === 0) {
            redirect('/setup');
        }

        const rawServices = await Service.find({ status: 'active' })
            .populate('category', 'name')
            .limit(8)
            .lean();

        const rawProducts = await Product.find({ status: 'active', type: 'retail' })
            .limit(8)
            .lean();

        services = rawServices.map((s: any) => ({
            _id: s._id.toString(),
            name: s.name,
            category: s.category ? (typeof s.category === 'object' ? { name: s.category.name } : s.category) : undefined,
            description: s.description,
            duration: s.duration,
            price: s.price,
            gender: s.gender,
            image: s.image,
        }));

        products = rawProducts.map((p: any) => ({
            _id: p._id.toString(),
            name: p.name,
            category: p.category,
            brand: p.brand,
            description: p.description,
            price: p.price,
            stock: p.stock,
            image: p.image,
        }));
    } catch (error) {
        console.error('Error fetching storefront data from DB:', error);
    }

    return (
        <CartProvider>
            <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-indigo-900 selection:text-white">
                <Navbar settings={websiteSettings} />
                <CartDrawer />
                <main className="flex-grow">
                    <HeroSection settings={websiteSettings} />
                    <FeaturedServices services={services} settings={websiteSettings} />
                    <FeaturedProducts products={products} settings={websiteSettings} />
                    <WhyChooseUs settings={websiteSettings} />
                    <QuickBookingSection settings={websiteSettings} />
                    <TestimonialsSection settings={websiteSettings} />
                </main>
                <Footer settings={websiteSettings} />
            </div>
        </CartProvider>
    );
}
