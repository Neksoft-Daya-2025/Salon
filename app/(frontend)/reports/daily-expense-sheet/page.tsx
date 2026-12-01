"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Printer,
    Download,
    Plus,
    Trash2,
    Edit3,
    ArrowLeft,
    DollarSign,
    Receipt,
    UserCheck,
    Clock,
    FileSpreadsheet,
    FileText,
} from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

interface ExpenseRow {
    id: string;
    sl: number;
    expensesDetails: string;
    amount: number;
    sign: string;
    remark: string;
    isCustom?: boolean;
}

const MIN_PRINT_ROWS = 15;

const pad = (n: number) => n.toString().padStart(2, "0");

const toDateString = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function DailyExpenseSheetPage() {
    const router = useRouter();
    const { settings } = useSettings();

    // Query states
    const [selectedDate, setSelectedDate] = useState(() => toDateString(new Date()));
    const [loading, setLoading] = useState(true);

    // Data states
    const [dayName, setDayName] = useState("");
    const [rows, setRows] = useState<ExpenseRow[]>([]);
    const [viewMode, setViewMode] = useState<"live" | "blank">("live");
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (viewMode === "live") {
            fetchReportData();
        } else {
            generateBlankRows();
        }
    }, [selectedDate, viewMode]);

    const fetchReportData = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/reports/daily-closing-sheet?date=${selectedDate}`);
            const json = await res.json();
            if (json.success && json.data) {
                setDayName(json.data.day || "");
                setRows(json.data.expenses?.rows || []);
            }
        } catch (err) {
            console.error("Expense report fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const generateBlankRows = () => {
        const d = new Date(`${selectedDate}T00:00:00`);
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        setDayName(days[d.getDay()]);

        const blankRows: ExpenseRow[] = Array.from({ length: MIN_PRINT_ROWS }, (_, i) => ({
            id: `blank-exp-${i}`,
            sl: i + 1,
            expensesDetails: "",
            amount: 0,
            sign: "",
            remark: "",
            isCustom: true,
        }));
        setRows(blankRows);
        setLoading(false);
    };

    const handleDateShift = (deltaDays: number) => {
        const d = new Date(`${selectedDate}T00:00:00`);
        d.setDate(d.getDate() + deltaDays);
        setSelectedDate(toDateString(d));
    };

    const handleAddRow = () => {
        const newRow: ExpenseRow = {
            id: `custom-${Date.now()}`,
            sl: rows.length + 1,
            expensesDetails: "",
            amount: 0,
            sign: "",
            remark: "",
            isCustom: true,
        };
        setRows((prev) => [...prev, newRow]);
        setIsEditing(true);
    };

    const handleUpdateRow = (index: number, field: keyof ExpenseRow, value: any) => {
        setRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
        );
    };

    const handleDeleteRow = (index: number) => {
        setRows((prev) =>
            prev
                .filter((_, i) => i !== index)
                .map((r, i) => ({ ...r, sl: i + 1 }))
        );
    };

    const handlePrint = () => {
        window.print();
    };

    const handleExportCSV = () => {
        const headers = ["SL", "Expenses Details", "Amount", "Sign", "Remark"];
        const csvRows = rows
            .filter((r) => r.expensesDetails || r.amount > 0)
            .map((r) => [
                r.sl,
                `"${r.expensesDetails.replace(/"/g, '""')}"`,
                r.amount,
                `"${r.sign}"`,
                `"${r.remark}"`,
            ]);

        csvRows.push(["", "Total =", totalAmount, "", ""]);

        const csvContent = [headers.join(","), ...csvRows.map((e) => e.join(","))].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Daily_Expense_Report_${selectedDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Calculate sum of amount
    const totalAmount = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const populatedCount = rows.filter((r) => r.expensesDetails || r.amount > 0).length;
    const signedCount = rows.filter((r) => r.sign).length;

    // Pad rows for paper layout
    const paddedRows = [...rows];
    while (paddedRows.length < MIN_PRINT_ROWS) {
        paddedRows.push({
            id: `pad-${paddedRows.length}`,
            sl: paddedRows.length + 1,
            expensesDetails: "",
            amount: 0,
            sign: "",
            remark: "",
        });
    }

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 sm:p-6 lg:p-8 text-black">
            <style jsx global>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 6mm 6mm 6mm 6mm;
                    }
                    html, body {
                        background: white !important;
                        color: black !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .printable-sheet {
                        box-shadow: none !important;
                        border: 2px solid black !important;
                        margin: 0 !important;
                        width: 100% !important;
                        padding: 0 !important;
                        overflow: visible !important;
                    }
                    .sheet-table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                    }
                    .sheet-table th, .sheet-table td {
                        border: 1px solid black !important;
                        color: black !important;
                        padding: 2px 4px !important;
                        font-size: 10px !important;
                        line-height: 1.2 !important;
                    }
                    .sheet-table th {
                        font-weight: bold !important;
                        background: #f0f0f0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                }
            `}</style>

            <div className="max-w-5xl mx-auto space-y-5">
                {/* Header & Controls Bar */}
                <div className="no-print space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => router.push("/reports")}
                                className="p-2.5 rounded-[5px] bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all shadow-xs"
                                title="Back to Reports"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="p-1.5 bg-rose-100 text-rose-900 rounded-[5px]">
                                        <Receipt className="w-5 h-5" />
                                    </span>
                                    <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                                        Daily Expense Sheet
                                    </h1>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Official daily expense details, authorization sign & closing expense ledger
                                </p>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={`/reports/daily-closing-sheet?date=${selectedDate}`}
                                className="px-3 py-2 bg-indigo-50 text-indigo-900 hover:bg-indigo-100 border border-indigo-200 rounded-[5px] text-xs font-bold transition-all flex items-center gap-1.5"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                Full Closing Sheet
                            </Link>

                            <button
                                onClick={handlePrint}
                                className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-[5px] text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                Print Sheet
                            </button>

                            <button
                                onClick={handleExportCSV}
                                className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-[5px] text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
                            >
                                <Download className="w-3.5 h-3.5" />
                                Export CSV
                            </button>

                            <button
                                onClick={() => setIsEditing(!isEditing)}
                                className={`px-3.5 py-2 rounded-[5px] text-xs font-bold transition-all border shadow-xs flex items-center gap-1.5 ${
                                    isEditing
                                        ? "bg-amber-50 text-amber-900 border-amber-300 font-black"
                                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                                {isEditing ? "Exit Edit Mode" : "Edit Rows"}
                            </button>

                            <button
                                onClick={handleAddRow}
                                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[5px] text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add Row
                            </button>
                        </div>
                    </div>

                    {/* Date and View Mode Filter Bar */}
                    <div className="bg-white p-3.5 rounded-[5px] border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-[5px] p-0.5">
                                <button
                                    onClick={() => handleDateShift(-1)}
                                    className="p-1.5 hover:bg-white text-gray-600 hover:text-gray-900 rounded-[4px] transition-colors"
                                    title="Previous Day"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => setSelectedDate(toDateString(new Date()))}
                                    className="px-2 py-1 text-xs font-bold text-gray-700 hover:bg-white rounded-[4px] transition-colors"
                                >
                                    Today
                                </button>
                                <button
                                    onClick={() => handleDateShift(1)}
                                    className="p-1.5 hover:bg-white text-gray-600 hover:text-gray-900 rounded-[4px] transition-colors"
                                    title="Next Day"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-[5px] px-2.5 py-1.5">
                                <Calendar className="w-4 h-4 text-blue-900 shrink-0" />
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="text-xs font-bold text-gray-800 bg-transparent outline-none cursor-pointer"
                                />
                                <span className="text-xs font-black text-rose-900 bg-rose-50 px-2 py-0.5 rounded-[5px] border border-rose-100">
                                    {dayName || "—"}
                                </span>
                            </div>
                        </div>

                        {/* View Mode Toggle */}
                        <div className="flex items-center bg-gray-100 border border-gray-200 rounded-[5px] p-0.5 text-xs font-bold">
                            <button
                                onClick={() => setViewMode("live")}
                                className={`px-2.5 py-1 rounded-[4px] transition-all ${
                                    viewMode === "live"
                                        ? "bg-white text-blue-900 shadow-xs"
                                        : "text-gray-500 hover:text-gray-900"
                                }`}
                            >
                                Live Data
                            </button>
                            <button
                                onClick={() => setViewMode("blank")}
                                className={`px-2.5 py-1 rounded-[4px] transition-all ${
                                    viewMode === "blank"
                                        ? "bg-white text-blue-900 shadow-xs"
                                        : "text-gray-500 hover:text-gray-900"
                                }`}
                            >
                                Blank Sheet
                            </button>
                        </div>
                    </div>

                    {/* KPI Metric Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white p-3 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[5px] bg-rose-50 text-rose-700 flex items-center justify-center font-black shrink-0">
                                <DollarSign className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Expense</p>
                                <p className="text-lg font-black text-rose-700">
                                    {settings.symbol}{totalAmount.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="bg-white p-3 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[5px] bg-blue-50 text-blue-900 flex items-center justify-center font-black shrink-0">
                                <Receipt className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Expense Items</p>
                                <p className="text-lg font-black text-gray-900">{populatedCount}</p>
                            </div>
                        </div>

                        <div className="bg-white p-3 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[5px] bg-emerald-50 text-emerald-700 flex items-center justify-center font-black shrink-0">
                                <UserCheck className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Authorized</p>
                                <p className="text-lg font-black text-gray-900">{signedCount}</p>
                            </div>
                        </div>

                        <div className="bg-white p-3 rounded-[5px] border border-gray-200 shadow-xs flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[5px] bg-amber-50 text-amber-700 flex items-center justify-center font-black shrink-0">
                                <Clock className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Day of Week</p>
                                <p className="text-base font-black text-gray-900 truncate">{dayName || "—"}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* THE OFFICIAL DAILY EXPENSE REPORT SHEET */}
                <div className="printable-sheet bg-white border-2 border-black rounded-[5px] shadow-md overflow-hidden p-0 text-black">
                    <table className="sheet-table min-w-full border-collapse border border-black text-xs">
                        {/* Top Header Row: Date : ... | Day : ... */}
                        <thead>
                            <tr className="border-b border-black font-bold text-black bg-white">
                                <th
                                    colSpan={3}
                                    className="border-r border-black px-3 py-2 text-left font-bold text-xs"
                                >
                                    <span className="font-bold">Date : </span>
                                    <span className="font-normal">{selectedDate}</span>
                                </th>
                                <th
                                    colSpan={2}
                                    className="px-3 py-2 text-left font-bold text-xs"
                                >
                                    <span className="font-bold">Day : </span>
                                    <span className="font-normal">{dayName}</span>
                                </th>
                            </tr>

                            {/* Column Headers */}
                            <tr className="border-b border-black bg-gray-50 text-center font-bold text-[11px] uppercase tracking-wider text-black">
                                <th className="border-r border-black px-2 py-2 w-[50px]">SL</th>
                                <th className="border-r border-black px-4 py-2 text-left">Expenses Details</th>
                                <th className="border-r border-black px-3 py-2 w-[130px] text-right">Amount</th>
                                <th className="border-r border-black px-3 py-2 w-[130px] text-center">Sign</th>
                                <th className="px-3 py-2 w-[140px] text-left">Remark</th>
                            </tr>
                        </thead>

                        {/* Body Data Rows */}
                        <tbody className="divide-y divide-black font-sans text-xs">
                            {paddedRows.map((row, idx) => (
                                <tr
                                    key={row.id || idx}
                                    className="border-b border-black hover:bg-gray-50/50 transition-colors h-[28px]"
                                >
                                    {/* SL */}
                                    <td className="border-r border-black px-2 py-1 text-center font-semibold text-[11px] text-gray-800">
                                        {row.expensesDetails || row.amount > 0 || isEditing ? row.sl : idx + 1}
                                    </td>

                                    {/* Expenses Details */}
                                    <td className="border-r border-black px-4 py-1 text-gray-900 font-medium leading-tight">
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={row.expensesDetails}
                                                placeholder="Expense name or description"
                                                onChange={(e) => handleUpdateRow(idx, "expensesDetails", e.target.value)}
                                                className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none font-medium"
                                            />
                                        ) : (
                                            row.expensesDetails || ""
                                        )}
                                    </td>

                                    {/* Amount */}
                                    <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                        {isEditing ? (
                                            <input
                                                type="number"
                                                value={row.amount || ""}
                                                placeholder="0.00"
                                                onChange={(e) => handleUpdateRow(idx, "amount", parseFloat(e.target.value) || 0)}
                                                className="w-full text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black"
                                            />
                                        ) : row.amount > 0 ? (
                                            `${settings.symbol}${row.amount.toFixed(2)}`
                                        ) : (
                                            ""
                                        )}
                                    </td>

                                    {/* Sign */}
                                    <td className="border-r border-black px-3 py-1 text-center font-medium text-gray-700 whitespace-nowrap">
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={row.sign}
                                                placeholder="Sign / Initial"
                                                onChange={(e) => handleUpdateRow(idx, "sign", e.target.value)}
                                                className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                            />
                                        ) : (
                                            row.sign || ""
                                        )}
                                    </td>

                                    {/* Remark */}
                                    <td className="px-3 py-1 text-gray-600 text-[11px] truncate max-w-[140px] relative group">
                                        {isEditing ? (
                                            <div className="flex items-center justify-between gap-1">
                                                <input
                                                    type="text"
                                                    value={row.remark}
                                                    placeholder="Remarks"
                                                    onChange={(e) => handleUpdateRow(idx, "remark", e.target.value)}
                                                    className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                />
                                                <button
                                                    onClick={() => handleDeleteRow(idx)}
                                                    className="no-print text-gray-400 hover:text-red-600 p-0.5"
                                                    title="Remove row"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ) : (
                                            row.remark || ""
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                        {/* Footer: Total = [Amount] */}
                        <tfoot>
                            <tr className="border-t-2 border-black font-bold bg-white text-black">
                                <td colSpan={2} className="border-r border-black px-3 py-3 text-right">
                                    <span className="font-bold text-xs uppercase tracking-wider">Total =</span>
                                </td>

                                <td className="border-r border-black px-3 py-3 text-right font-black text-sm text-black whitespace-nowrap">
                                    {settings.symbol}{totalAmount.toFixed(2)}
                                </td>

                                <td className="border-r border-black px-3 py-3 bg-gray-50/50" />
                                <td className="px-3 py-3 bg-gray-50/50" />
                            </tr>
                        </tfoot>
                    </table>
                </div>

                {/* Print Hint for User */}
                <div className="no-print text-center text-xs text-gray-400 py-2">
                    💡 Click <b>&quot;Print Sheet&quot;</b> to print this exact Daily Expense Sheet on A4 paper or export as PDF.
                </div>
            </div>
        </div>
    );
}
