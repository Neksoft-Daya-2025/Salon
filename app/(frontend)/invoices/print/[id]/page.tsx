"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { Printer, ArrowLeft, Scissors, Mail, Check } from "lucide-react";
import { FormButton } from "@/components/dashboard/FormInput";
import { getCurrencySymbol } from "@/lib/currency";

export default function PrintInvoicePage() {
    const { id } = useParams();
    const router = useRouter();
    const [invoice, setInvoice] = useState<any>(null);
    const [settings, setSettings] = useState<any>(null);
    const [deposits, setDeposits] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [sendingEmail, setSendingEmail] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [invRes, settingsRes, depositsRes] = await Promise.all([
                    fetch(`/api/invoices/${id}`),
                    fetch("/api/settings"),
                    fetch(`/api/deposits?invoiceId=${id}`)
                ]);
                const invData = await invRes.json();
                const settingsData = await settingsRes.json();
                const depositsData = await depositsRes.json();

                if (invData.success) setInvoice(invData.data);
                if (settingsData.success) setSettings(settingsData.data);
                if (depositsData.success) setDeposits(depositsData.data);
            } catch (error) {
                console.error("Error fetching print data:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const handleSendEmail = async () => {
        setSendingEmail(true);
        try {
            const res = await fetch(`/api/invoices/${id}/send-email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            });
            const data = await res.json();
            if (data.success) {
                setEmailSent(true);
                setTimeout(() => setEmailSent(false), 3000);
            } else {
                alert(data.error || "Failed to send email");
            }
        } catch (err: any) {
            alert(err?.message || "Failed to send email");
        } finally {
            setSendingEmail(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) return <div className="p-8 text-center">Loading receipt...</div>;
    if (!invoice) return <div className="p-8 text-center text-red-500">Invoice not found</div>;

    const currencySymbol = getCurrencySymbol(settings?.currency || 'USD');

    return (
        <div className="min-h-screen bg-gray-100 p-4 md:p-8 print:p-0 print:bg-white print:min-h-auto text-black">
            {/* Header / Controls */}
            <div className="max-w-[400px] mx-auto flex justify-between items-center mb-6 print:hidden">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                </button>
                <div className="flex items-center gap-2">
                    {invoice?.customer?.email && (
                        <button
                            onClick={handleSendEmail}
                            disabled={sendingEmail}
                            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-blue-900 bg-white hover:bg-blue-50 rounded-lg transition-colors border border-gray-300 shadow-sm disabled:opacity-50"
                            title={`Email to ${invoice.customer.email}`}
                        >
                            {emailSent ? <Check className="w-4 h-4 text-green-600" /> : <Mail className="w-4 h-4" />}
                            {sendingEmail ? "Sending..." : emailSent ? "Sent!" : "Email"}
                        </button>
                    )}
                    <FormButton
                        onClick={handlePrint}
                        icon={<Printer className="w-4 h-4" />}
                    >
                        Print
                    </FormButton>
                </div>
            </div>

            <div className="invoice-page max-w-[340px] mx-auto bg-white p-4 shadow-xl print:shadow-none print:border-none font-mono text-[11px] leading-6 border border-gray-200 print:border-none">
                <div className="text-center mb-5">
                    <h1 className="text-lg font-black uppercase tracking-[0.2em] mb-1">{settings?.storeName || "SALON POS"}</h1>
                    <p className="text-sm text-gray-700 uppercase">{settings?.address || "123 Beauty Lane, Salon City"}</p>
                    <p className="text-sm text-gray-700">TEL: {settings?.phone || "000-000-0000"}</p>
                    <div className="mt-4 border-t border-gray-200 pt-3">
                        <p className="font-black text-base uppercase tracking-[0.15em]">Tax Receipt</p>
                    </div>
                </div>

                {/* Info Block */}
                <div className="space-y-1 mb-5 text-[10px]">
                    <div className="flex justify-between">
                        <span className="text-gray-600">Receipt No:</span>
                        <span className="font-bold">{invoice.invoiceNumber}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Date:</span>
                        <span>{format(new Date(invoice.date), "dd/MM/yyyy HH:mm")}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Customer:</span>
                        <span className="font-bold">{invoice.customer?.name || "Walk-in"}</span>
                    </div>
                    {invoice.appointment && (
                        <div className="flex justify-between">
                            <span className="text-gray-600">Type:</span>
                            <span className="font-bold uppercase">Appointment</span>
                        </div>
                    )}
                </div>

                {/* Items Table */}
                <table className="w-full mb-6 border-collapse text-[10px]">
                    <thead>
                        <tr className="border-b border-gray-900/40 text-left text-gray-900 uppercase tracking-[0.05em] text-[10px]">
                            <th className="py-2 font-semibold">Item</th>
                            <th className="py-2 font-semibold text-center">Qty</th>
                            <th className="py-2 font-semibold text-right">Price</th>
                            <th className="py-2 font-semibold text-right">Total</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {invoice.items.map((item: any, idx: number) => (
                            <tr key={idx} className="text-[10px]">
                                <td className="py-3 align-top">
                                    <p className="font-bold text-gray-900">{item.name}</p>
                                    <div className="mt-1 space-y-0.5">
                                        {item.itemModel === 'Service' && (
                                            <span className="inline-block px-1 py-0.5 bg-slate-100 text-slate-800 text-[8px] uppercase rounded">Service</span>
                                        )}
                                        {item.itemModel === 'Product' && (
                                            <span className="inline-block px-1 py-0.5 bg-slate-100 text-slate-800 text-[8px] uppercase rounded">Product</span>
                                        )}
                                        {item.itemModel === 'ServicePackage' && (
                                            <div className="space-y-0.5">
                                                <span className="inline-block px-1 py-0.5 bg-purple-100 text-purple-900 text-[8px] font-bold uppercase rounded">Package Bundle</span>
                                                {Array.isArray(item.packageItems) && item.packageItems.length > 0 && (
                                                    <div className="pl-1 border-l-2 border-gray-200 text-[8px] text-gray-600 space-y-0.5 mt-0.5">
                                                        {item.packageItems.map((pi: any, pidx: number) => (
                                                            <p key={pidx}>• {pi.quantity > 1 ? `${pi.quantity}x ` : ''}{pi.name}</p>
                                                        ))}
                                                    </div>
                                                )}
                                                {item.validUntil && (
                                                    <p className="text-[8px] text-gray-500 font-semibold">
                                                        Valid until: {format(new Date(item.validUntil), "dd/MM/yyyy")}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                        {item.discount > 0 && (
                                            <p className="text-[9px] text-red-700 font-medium italic">
                                                -{currencySymbol}{item.discount.toFixed(2)} discount
                                            </p>
                                        )}
                                    </div>
                                </td>
                                <td className="py-3 text-center align-top font-semibold">{item.quantity}</td>
                                <td className="py-3 text-right align-top">{currencySymbol}{item.price.toFixed(2)}</td>
                                <td className="py-3 text-right align-top font-bold">{currencySymbol}{item.total.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Summary Section */}
                <div className="border-t border-gray-900/40 pt-4 space-y-2 text-[10px]">
                    <div className="flex justify-between text-gray-700">
                        <span>Subtotal</span>
                        <span className="font-semibold">{currencySymbol}{invoice.subtotal.toFixed(2)}</span>
                    </div>
                    {invoice.discount > 0 && (
                        <div className="flex justify-between text-red-700">
                            <span>Discount</span>
                            <span className="font-semibold">-{currencySymbol}{invoice.discount.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-gray-700">
                        <span>Tax</span>
                        <span className="font-semibold">{currencySymbol}{invoice.tax.toFixed(2)}</span>
                    </div>
                    {invoice.tips > 0 && (
                        <div className="flex justify-between text-gray-700">
                            <span>Tips</span>
                            <span className="font-semibold">{currencySymbol}{invoice.tips.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between border-t border-gray-900/40 pt-3 text-[12px] font-black uppercase">
                        <span>Total</span>
                        <span>{currencySymbol}{invoice.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-green-700 font-semibold">
                        <span>Paid</span>
                        <span>{currencySymbol}{invoice.amountPaid.toFixed(2)}</span>
                    </div>
                    {invoice.totalAmount - invoice.amountPaid > 0 && (
                        <div className="flex justify-between text-red-700 font-semibold">
                            <span>Balance</span>
                            <span>{currencySymbol}{(invoice.totalAmount - invoice.amountPaid).toFixed(2)}</span>
                        </div>
                    )}
                </div>

                {/* Payment History */}
                {deposits.length > 0 && (
                    <div className="mt-5 border-t border-gray-900/40 pt-4 text-[10px]">
                        <p className="font-semibold uppercase tracking-[0.1em] mb-2">Payment History</p>
                        <div className="space-y-2">
                            {deposits.map((dep, idx) => (
                                <div key={idx} className="flex justify-between">
                                    <span className="text-gray-600">{format(new Date(dep.date), "dd/MM/yy HH:mm")}</span>
                                    <span className="font-semibold">{currencySymbol}{dep.amount.toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Footer Section */}
                <div className="mt-6 text-center space-y-3 text-[9px] text-gray-600 uppercase tracking-[0.08em]">
                    <p>{invoice.paymentMethod || 'Cash'}</p>
                    <div className="border-t border-gray-900/40 pt-3">
                        <p className="font-bold text-[12px]">THANK YOU</p>
                        <p className="mt-1">Visit Again</p>
                    </div>
                    <p className="mt-2 text-[8px] tracking-[0.2em] text-gray-400">{invoice.invoiceNumber}</p>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    body {
                        background: white !important;
                        margin: 0;
                        padding: 0;
                    }
                    .no-print,
                    .print\\:hidden {
                        display: none !important;
                    }
                    .invoice-page {
                        max-width: 80mm;
                        width: 100%;
                        margin: 0 auto;
                        page-break-inside: avoid;
                        padding: 8px;
                    }
                    header,
                    footer {
                        display: none !important;
                    }
                    @page {
                        size: 80mm auto;
                        margin: 2mm;
                    }
                }
            `}</style>
        </div>
    );
}
