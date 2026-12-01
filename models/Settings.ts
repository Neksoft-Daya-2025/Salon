import mongoose from 'mongoose';

const SettingsSchema = new mongoose.Schema({
    storeName: {
        type: String,
        required: [true, 'Store name is required'],
        default: 'SalonNext'
    },
    title: {
        type: String,
        default: 'SalonNext - Salon Management System'
    },
    address: {
        type: String,
        default: ''
    },
    phone: {
        type: String,
        default: ''
    },
    email: {
        type: String,
        default: ''
    },
    website: {
        type: String,
        default: ''
    },
    taxId: {
        type: String,
        default: ''
    },
    currency: {
        type: String,
        default: 'USD'
    },
    timezone: {
        type: String,
        default: 'UTC'
    },
    taxRate: {
        type: Number,
        default: 0
    },
    shippingFee: {
        type: Number,
        default: 15
    },
    productAlertQuantity: {
        type: Number,
        default: 5
    },
    logoUrl: {
        type: String,
        default: ''
    },
    businessHours: {
        type: String,
        default: 'Mon-Fri: 9:00 AM - 6:00 PM'
    },
    receiptFooter: {
        type: String,
        default: 'Thank you for your business!'
    },
    termsAndConditions: {
        type: String,
        default: ''
    },

    // SMS Settings (Twilio)
    smsEnabled: {
        type: Boolean,
        default: false
    },
    twilioAccountSid: {
        type: String,
        default: ''
    },
    twilioAuthToken: {
        type: String,
        default: ''
    },
    twilioPhoneNumber: {
        type: String,
        default: ''
    },
    // Email Settings (SMTP)
    emailEnabled: {
        type: Boolean,
        default: false
    },
    smtpHost: {
        type: String,
        default: ''
    },
    smtpPort: {
        type: Number,
        default: 587
    },
    smtpSecure: {
        type: Boolean,
        default: false
    },
    smtpUser: {
        type: String,
        default: ''
    },
    smtpPassword: {
        type: String,
        default: ''
    },
    smtpFrom: {
        type: String,
        default: ''
    },
    // Reminder Settings
    reminderDaysBefore: {
        type: Number,
        default: 1
    },
    reminderMethod: {
        type: String,
        enum: ['sms', 'email', 'both'],
        default: 'both'
    },
    // Website / Frontend Settings
    headerNotice: {
        type: String,
        default: 'Special 20% Off First Online Appointment'
    },
    heroBadgeText: {
        type: String,
        default: 'Rated 4.9/5 by 12,000+ happy clients'
    },
    heroTitle: {
        type: String,
        default: 'Elevate Your Beauty & Experience Pure Luxury'
    },
    heroSubtitle: {
        type: String,
        default: 'Book award-winning hair styling, skincare & spa appointments online, or shop our curated collection of organic salon-grade beauty products.'
    },
    heroPrimaryButtonText: {
        type: String,
        default: 'Book Appointment'
    },
    heroSecondaryButtonText: {
        type: String,
        default: 'Shop Products'
    },
    heroImages: {
        type: [String],
        default: []
    },
    servicesTitle: {
        type: String,
        default: 'Popular Salon & Spa Services'
    },
    servicesSubtitle: {
        type: String,
        default: 'Tailored pampering crafted by industry experts using medical-grade organic products.'
    },
    servicesPageTitle: {
        type: String,
        default: 'Luxury Salon & Spa Treatments'
    },
    servicesPageSubtitle: {
        type: String,
        default: 'Crafted by master stylists & skin therapists using medical-grade organic products.'
    },
    productsTitle: {
        type: String,
        default: 'Shop Professional Beauty Products'
    },
    productsSubtitle: {
        type: String,
        default: 'Same premium products used by our master stylists. Delivered right to your home.'
    },
    productsPageTitle: {
        type: String,
        default: 'Professional Beauty Products'
    },
    productsPageSubtitle: {
        type: String,
        default: 'Explore organic formulas, keratin treatments & styling tools used by our master stylists.'
    },
    bookingTitle: {
        type: String,
        default: 'Book Your Salon Appointment in 30 Seconds'
    },
    bookingSubtitle: {
        type: String,
        default: 'Select your desired service, pick your preferred specialist & time slot, and secure your booking with instant sms/email confirmation.'
    },
    bookingSectionImage: {
        type: String,
        default: ''
    },
    bookingPageTitle: {
        type: String,
        default: 'Reserve Your Experience'
    },
    bookingPageSubtitle: {
        type: String,
        default: 'Select services, pick a specialist, and choose your time'
    },
    whyChooseTitle: {
        type: String,
        default: 'Why Discerning Clients Choose Us'
    },
    whyChooseSubtitle: {
        type: String,
        default: 'We blend high fashion aesthetic precision with holistic organic wellness to redefine beauty care.'
    },
    testimonialsTitle: {
        type: String,
        default: 'What Our Clients Say'
    },
    testimonialsSubtitle: {
        type: String,
        default: 'Read real stories from our community of over 12,000 satisfied guests and shoppers.'
    },
    footerMessage: {
        type: String,
        default: 'Experience ultimate luxury, bespoke hair design, glowing skin treatments, and premium organic self-care products delivered straight to your door.'
    },
    footerCopyrightText: {
        type: String,
        default: 'All rights reserved. Premium Salon Management & Storefront.'
    },
    // AI Settings
    aiEnabled: {
        type: Boolean,
        default: false
    },
    openaiApiKey: {
        type: String,
        default: ''
    },
    openaiModel: {
        type: String,
        default: 'gpt-4o'
    }
}, {
    timestamps: true
});

// Settings should be a singleton, but we'll handle that in the API logic
// by always fetching/updating the first document
const Settings = mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);

export default Settings;
