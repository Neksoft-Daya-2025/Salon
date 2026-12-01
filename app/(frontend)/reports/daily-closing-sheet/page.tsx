"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
    Users,
    Clock,
    FileSpreadsheet,
    Wallet,
    Save,
    RotateCcw,
    Scissors,
} from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

interface WorkRow {
    id: string;
    sl: number;
    startTime: string;
    endTime: string;
    expertName: string;
    workDetails: string;
    offPercent: string;
    amount: number;
    remark: string;
    isCustom?: boolean;
}

interface ExpenseRow {
    id: string;
    sl: number;
    expensesDetails: string;
    amount: number;
    sign: string;
    remark: string;
    isCustom?: boolean;
}

interface ExpertRow {
    id: string;
    expertName: string;
    clientCount: number;
    todaySale: number;
    totalSale: number;
    remarks: string;
}

const pad = (n: number) => n.toString().padStart(2, "0");

const toDateString = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const DEFAULT_DENOMINATIONS: { label: string; rate: number }[] = [
    { label: "1000", rate: 1000 },
    { label: "500", rate: 500 },
    { label: "200", rate: 200 },
    { label: "100", rate: 100 },
    { label: "50", rate: 50 },
    { label: "20", rate: 20 },
    { label: "10", rate: 10 },
    { label: "5", rate: 5 },
];

function DailyClosingSheetContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { settings } = useSettings();

    const initialDate = searchParams.get("date") || toDateString(new Date());

    // Query states
    const [selectedDate, setSelectedDate] = useState(initialDate);
    const [loading, setLoading] = useState(true);

    // Data states
    const [dayName, setDayName] = useState("");
    const [viewMode, setViewMode] = useState<"live" | "blank">("live");
    const [isEditing, setIsEditing] = useState(false);

    // Section 1: Work Sheet Rows (Dynamic)
    const [workRows, setWorkRows] = useState<WorkRow[]>([]);

    // Section 2: Expense Rows (Dynamic)
    const [expenseRows, setExpenseRows] = useState<ExpenseRow[]>([]);

    // Section 3: Expert Performance Rows (Dynamic)
    const [expertRows, setExpertRows] = useState<ExpertRow[]>([]);
    const [todayClientTotal, setTodayClientTotal] = useState(0);
    const [monthlyClientTotal, setMonthlyClientTotal] = useState(0);

    // Section 4: Today & Monthly summaries (Cash in Hand & Card)
    const [todaySummary, setTodaySummary] = useState({
        totalSale: 0,
        totalExpense: 0,
        cashInCard: 0,
        cashInHand: 0,
    });

    const [monthlySummary, setMonthlySummary] = useState({
        monthlySale: 0,
        monthlyExpense: 0,
        totalCard: 0,
        monthlyHandOver: 0,
    });

    // Section 5: Change Details & Cash Drawer
    const [denominations, setDenominations] = useState<{ [key: string]: number }>({
        "1000": 0,
        "500": 0,
        "200": 0,
        "100": 0,
        "50": 0,
        "20": 0,
        "10": 0,
        "5": 0,
    });
    const [cardDrawerAmount, setCardDrawerAmount] = useState(0);

    useEffect(() => {
        if (viewMode === "live") {
            fetchReportData();
        } else {
            generateBlankSheet();
        }
    }, [selectedDate, viewMode]);

    const fetchReportData = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/reports/daily-closing-sheet?date=${selectedDate}`);
            const json = await res.json();
            if (json.success && json.data) {
                const data = json.data;
                setDayName(data.day || "");
                setWorkRows(data.worksheet?.rows || []);
                setExpenseRows(data.expenses?.rows || []);
                
                // Only show active experts or experts with sales/clients
                const activeExperts = (data.experts?.rows || []).filter(
                    (r: ExpertRow) => r.expertName && (r.clientCount > 0 || r.todaySale > 0 || r.totalSale > 0)
                );
                setExpertRows(activeExperts.length > 0 ? activeExperts : (data.experts?.rows || []));

                setTodayClientTotal(data.experts?.todayClientTotal || 0);
                setMonthlyClientTotal(data.experts?.monthlyClientTotal || 0);
                setTodaySummary(
                    data.summary?.today || {
                        totalSale: 0,
                        totalExpense: 0,
                        cashInCard: 0,
                        cashInHand: 0,
                    }
                );
                setMonthlySummary(
                    data.summary?.monthly || {
                        monthlySale: 0,
                        monthlyExpense: 0,
                        totalCard: 0,
                        monthlyHandOver: 0,
                    }
                );
                setCardDrawerAmount(data.changeDetails?.cardAmount || 0);
            }
        } catch (err) {
            console.error("Daily closing report fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const generateBlankSheet = () => {
        const d = new Date(`${selectedDate}T00:00:00`);
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        setDayName(days[d.getDay()]);

        setWorkRows([
            {
                id: `blank-work-1`,
                sl: 1,
                startTime: "",
                endTime: "",
                expertName: "",
                workDetails: "",
                offPercent: "",
                amount: 0,
                remark: "",
                isCustom: true,
            }
        ]);

        setExpenseRows([
            {
                id: `blank-exp-1`,
                sl: 1,
                expensesDetails: "",
                amount: 0,
                sign: "",
                remark: "",
                isCustom: true,
            }
        ]);

        setExpertRows([
            {
                id: `blank-exp-staff-1`,
                expertName: "",
                clientCount: 0,
                todaySale: 0,
                totalSale: 0,
                remarks: "",
            }
        ]);

        setTodayClientTotal(0);
        setMonthlyClientTotal(0);
        setTodaySummary({
            totalSale: 0,
            totalExpense: 0,
            cashInCard: 0,
            cashInHand: 0,
        });
        setMonthlySummary({
            monthlySale: 0,
            monthlyExpense: 0,
            totalCard: 0,
            monthlyHandOver: 0,
        });
        setCardDrawerAmount(0);
        setDenominations({
            "1000": 0,
            "500": 0,
            "200": 0,
            "100": 0,
            "50": 0,
            "20": 0,
            "10": 0,
            "5": 0,
        });
        setLoading(false);
    };

    const handleDateShift = (deltaDays: number) => {
        const d = new Date(`${selectedDate}T00:00:00`);
        d.setDate(d.getDate() + deltaDays);
        setSelectedDate(toDateString(d));
    };

    // Work Row Modifiers
    const handleAddWorkRow = () => {
        const newRow: WorkRow = {
            id: `custom-work-${Date.now()}`,
            sl: workRows.length + 1,
            startTime: "",
            endTime: "",
            expertName: "",
            workDetails: "",
            offPercent: "",
            amount: 0,
            remark: "",
            isCustom: true,
        };
        setWorkRows((prev) => [...prev, newRow]);
        setIsEditing(true);
    };

    const handleUpdateWorkRow = (index: number, field: keyof WorkRow, value: any) => {
        setWorkRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
        );
    };

    const handleDeleteWorkRow = (index: number) => {
        setWorkRows((prev) =>
            prev
                .filter((_, i) => i !== index)
                .map((r, i) => ({ ...r, sl: i + 1 }))
        );
    };

    // Expense Row Modifiers
    const handleAddExpenseRow = () => {
        const newRow: ExpenseRow = {
            id: `custom-exp-${Date.now()}`,
            sl: expenseRows.length + 1,
            expensesDetails: "",
            amount: 0,
            sign: "",
            remark: "",
            isCustom: true,
        };
        setExpenseRows((prev) => [...prev, newRow]);
        setIsEditing(true);
    };

    const handleUpdateExpenseRow = (index: number, field: keyof ExpenseRow, value: any) => {
        setExpenseRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
        );
    };

    const handleDeleteExpenseRow = (index: number) => {
        setExpenseRows((prev) =>
            prev
                .filter((_, i) => i !== index)
                .map((r, i) => ({ ...r, sl: i + 1 }))
        );
    };

    // Expert Row Modifiers
    const handleAddExpertRow = () => {
        const newRow: ExpertRow = {
            id: `custom-staff-${Date.now()}`,
            expertName: "",
            clientCount: 0,
            todaySale: 0,
            totalSale: 0,
            remarks: "",
        };
        setExpertRows((prev) => [...prev, newRow]);
        setIsEditing(true);
    };

    const handleUpdateExpertRow = (index: number, field: keyof ExpertRow, value: any) => {
        setExpertRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
        );
    };

    const handleDeleteExpertRow = (index: number) => {
        setExpertRows((prev) => prev.filter((_, i) => i !== index));
    };

    // Change Denominations Count Modifier
    const handleDenominationChange = (key: string, count: number) => {
        setDenominations((prev) => ({
            ...prev,
            [key]: Math.max(0, count),
        }));
    };

    // Computations
    const totalWorkSum = workRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const totalExpenseSum = expenseRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    // Calculate Change Drawer Total
    const cashNotesTotal = DEFAULT_DENOMINATIONS.reduce((sum, d) => {
        const count = denominations[d.label] || 0;
        return sum + count * d.rate;
    }, 0);
    const totalChangeDetailsSum = cashNotesTotal + (Number(cardDrawerAmount) || 0);

    const handlePrint = () => {
        window.print();
    };

    const handleExportCSV = () => {
        let csvContent = `DAILY CLOSING & WORK SHEET - ${selectedDate} (${dayName})\n\n`;

        // Work Sheet section
        csvContent += "DAILY WORK SHEET (SERVICES & APPOINTMENTS)\n";
        csvContent += "SL,Start Time,End Time,Expert Name,Work Details,Off%,Amount,Remark\n";
        workRows.forEach((r) => {
            if (r.workDetails || r.amount > 0 || r.expertName) {
                csvContent += `${r.sl},"${r.startTime}","${r.endTime}","${r.expertName}","${r.workDetails.replace(/"/g, '""')}","${r.offPercent}",${r.amount},"${r.remark}"\n`;
            }
        });
        csvContent += `,"Total Work =",,,,,${totalWorkSum},\n\n`;

        // Expenses section
        csvContent += "EXPENSES DETAILS\n";
        csvContent += "SL,Expenses Details,Amount,Sign,Remark\n";
        expenseRows.forEach((r) => {
            if (r.expensesDetails || r.amount > 0) {
                csvContent += `${r.sl},"${r.expensesDetails.replace(/"/g, '""')}",${r.amount},"${r.sign}","${r.remark}"\n`;
            }
        });
        csvContent += `,"Total Expenses =",${totalExpenseSum},,\n\n`;

        // Expert sales section
        csvContent += "EXPERT SALES BREAKDOWN\n";
        csvContent += "Expert Name,Client,Today Sale,Total Sale,Remarks\n";
        expertRows.forEach((r) => {
            if (r.expertName || r.todaySale > 0 || r.totalSale > 0) {
                csvContent += `"${r.expertName}",${r.clientCount},${r.todaySale},${r.totalSale},"${r.remarks}"\n`;
            }
        });
        csvContent += `Today Client,${todayClientTotal},,Monthly Client,${monthlyClientTotal}\n\n`;

        // Summaries
        csvContent += "TODAY SUMMARY\n";
        csvContent += `Total Sale,${todaySummary.totalSale}\n`;
        csvContent += `Total Expense,${todaySummary.totalExpense}\n`;
        csvContent += `Cash in Card,${todaySummary.cashInCard}\n`;
        csvContent += `Cash in Hand,${todaySummary.cashInHand}\n\n`;

        csvContent += "MONTHLY SUMMARY\n";
        csvContent += `Monthly Sale,${monthlySummary.monthlySale}\n`;
        csvContent += `Monthly Expense,${monthlySummary.monthlyExpense}\n`;
        csvContent += `Total Card,${monthlySummary.totalCard}\n`;
        csvContent += `Monthly Hand Over,${monthlySummary.monthlyHandOver}\n\n`;

        // Change details
        csvContent += "CHANGE DETAILS (DENOMINATIONS)\n";
        csvContent += "Denomination,Count,Amount\n";
        DEFAULT_DENOMINATIONS.forEach((d) => {
            const cnt = denominations[d.label] || 0;
            csvContent += `${d.label},${cnt},${cnt * d.rate}\n`;
        });
        csvContent += `Visa/Card,,${cardDrawerAmount}\n`;
        csvContent += `Total =,,${totalChangeDetailsSum}\n`;

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Daily_Closing_Sheet_${selectedDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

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
                    .printable-closing-sheet {
                        box-shadow: none !important;
                        border: none !important;
                        margin: 0 !important;
                        width: 100% !important;
                        padding: 0 !important;
                        overflow: visible !important;
                    }
                    .report-section {
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                        margin-bottom: 12px !important;
                        width: 100% !important;
                    }
                    .closing-table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                        table-layout: auto !important;
                    }
                    .closing-table th, .closing-table td {
                        border: 1px solid black !important;
                        color: black !important;
                        padding: 3px 5px !important;
                        font-size: 10.5px !important;
                        line-height: 1.25 !important;
                    }
                    .closing-table th {
                        font-weight: bold !important;
                        background: #f0f0f0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                }
            `}</style>

            <div className="max-w-5xl mx-auto space-y-5">
                {/* Header & Control Bar */}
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
                                    <span className="p-1.5 bg-blue-100 text-blue-900 rounded-[5px]">
                                        <FileSpreadsheet className="w-5 h-5" />
                                    </span>
                                    <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                                        Daily Closing Sheet
                                    </h1>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Complete daily ledger: Work Sheet, Daily Expenses, Expert Performance, Financial Summary & Cash Drawer
                                </p>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={`/reports/daily-work-sheet?date=${selectedDate}`}
                                className="px-3 py-2 bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200 rounded-[5px] text-xs font-bold transition-all flex items-center gap-1.5"
                            >
                                <Scissors className="w-3.5 h-3.5" />
                                Work Sheet Only View
                            </Link>

                            <Link
                                href={`/reports/daily-expense-sheet?date=${selectedDate}`}
                                className="px-3 py-2 bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200 rounded-[5px] text-xs font-bold transition-all flex items-center gap-1.5"
                            >
                                <Receipt className="w-3.5 h-3.5" />
                                Expense Only View
                            </Link>

                            <button
                                onClick={handlePrint}
                                className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-[5px] text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                Print Closing Sheet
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
                                {isEditing ? "Exit Edit Mode" : "Edit Values"}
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
                                <span className="text-xs font-black text-blue-900 bg-blue-50 px-2 py-0.5 rounded-[5px] border border-blue-100">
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
                </div>

                {/* THE COMPLETE SEQUENTIAL CLOSING REPORT (One table after another below, completely dynamic) */}
                <div className="printable-closing-sheet space-y-4 text-black">
                    {/* Top Sheet Header */}
                    <div className="bg-white border-2 border-black rounded-[5px] p-3 flex justify-between items-center shadow-xs">
                        <div>
                            <h2 className="text-base font-black tracking-tight uppercase text-black">
                                Daily Closing Sheet
                            </h2>
                            <p className="text-[11px] text-gray-500 font-medium">Daily work sheet, expenses, staff revenue, accounts summaries & drawer audit</p>
                        </div>
                        <div className="flex items-center gap-6 text-xs font-bold">
                            <div><span className="font-bold">Date:</span> <span className="font-normal">{selectedDate}</span></div>
                            <div><span className="font-bold">Day:</span> <span className="font-normal">{dayName}</span></div>
                        </div>
                    </div>

                    {/* TABLE 1: DAILY WORK SHEET (APPOINTMENTS & SERVICES) - DYNAMIC ROWS */}
                    <div className="report-section bg-white border-2 border-black rounded-[5px] shadow-xs overflow-hidden">
                        <div className="bg-gray-100 border-b border-black px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between">
                            <span>1. Daily Work Sheet (Appointments & Services Ledger)</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-normal text-gray-600">
                                    {workRows.length} Service {workRows.length === 1 ? "Record" : "Records"}
                                </span>
                                {isEditing && (
                                    <button
                                        onClick={handleAddWorkRow}
                                        className="no-print px-2 py-0.5 bg-blue-900 text-white rounded-[4px] text-[10px] font-bold flex items-center gap-1 hover:bg-blue-800"
                                    >
                                        <Plus className="w-3 h-3" /> Add Service Row
                                    </button>
                                )}
                            </div>
                        </div>
                        <table className="closing-table min-w-full border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-black bg-gray-50 text-center font-bold text-[11px] uppercase tracking-wider text-black">
                                    <th className="border-r border-black px-2 py-1.5 w-[40px]">SL</th>
                                    <th className="border-r border-black px-2 py-1.5 w-[85px]">Start</th>
                                    <th className="border-r border-black px-2 py-1.5 w-[85px]">End</th>
                                    <th className="border-r border-black px-2 py-1.5 w-[130px] text-left">Experts Name</th>
                                    <th className="border-r border-black px-3 py-1.5 text-left">Work Details</th>
                                    <th className="border-r border-black px-2 py-1.5 w-[65px] text-center">Off%</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[120px] text-right">Amount</th>
                                    <th className="px-3 py-1.5 text-left w-[130px]">Remark</th>
                                    {isEditing && <th className="no-print px-2 py-1.5 w-[40px] text-center">Act</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black font-sans text-xs">
                                {workRows.length === 0 ? (
                                    <tr className="border-b border-black h-[28px]">
                                        <td colSpan={isEditing ? 9 : 8} className="px-3 py-2 text-center text-gray-500 italic text-xs">
                                            No work sheet / service records found for this date.
                                        </td>
                                    </tr>
                                ) : (
                                    workRows.map((row, idx) => (
                                        <tr key={row.id || idx} className="border-b border-black h-[26px]">
                                            <td className="border-r border-black px-2 py-1 text-center font-semibold text-gray-700">
                                                {row.sl || idx + 1}
                                            </td>
                                            <td className="border-r border-black px-2 py-1 text-center font-medium text-gray-800">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.startTime}
                                                        placeholder="--:--"
                                                        onChange={(e) => handleUpdateWorkRow(idx, "startTime", e.target.value)}
                                                        className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.startTime || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-2 py-1 text-center font-medium text-gray-800">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.endTime}
                                                        placeholder="--:--"
                                                        onChange={(e) => handleUpdateWorkRow(idx, "endTime", e.target.value)}
                                                        className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.endTime || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-2 py-1 font-semibold text-gray-900">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.expertName}
                                                        placeholder="Expert Name"
                                                        onChange={(e) => handleUpdateWorkRow(idx, "expertName", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.expertName || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 font-medium text-gray-900">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.workDetails}
                                                        placeholder="Service details..."
                                                        onChange={(e) => handleUpdateWorkRow(idx, "workDetails", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.workDetails || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-2 py-1 text-center font-semibold text-gray-800">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.offPercent}
                                                        placeholder="0%"
                                                        onChange={(e) => handleUpdateWorkRow(idx, "offPercent", e.target.value)}
                                                        className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.offPercent || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={row.amount || ""}
                                                        placeholder="0.00"
                                                        onChange={(e) =>
                                                            handleUpdateWorkRow(idx, "amount", parseFloat(e.target.value) || 0)
                                                        }
                                                        className="w-full text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black"
                                                    />
                                                ) : row.amount > 0 ? (
                                                    `${settings.symbol}${Number(row.amount).toFixed(2)}`
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-gray-600 text-xs">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.remark}
                                                        placeholder="Remark"
                                                        onChange={(e) => handleUpdateWorkRow(idx, "remark", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none text-xs"
                                                    />
                                                ) : (
                                                    row.remark || "—"
                                                )}
                                            </td>
                                            {isEditing && (
                                                <td className="no-print px-2 py-1 text-center">
                                                    <button
                                                        onClick={() => handleDeleteWorkRow(idx)}
                                                        className="text-red-500 hover:text-red-700 p-0.5"
                                                        title="Delete Row"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-black font-bold bg-white text-xs">
                                    <td colSpan={6} className="border-r border-black px-3 py-1.5 text-right font-bold uppercase tracking-wider">
                                        Total Work Revenue =
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-sm text-black whitespace-nowrap">
                                        {settings.symbol}{totalWorkSum.toFixed(2)}
                                    </td>
                                    <td colSpan={isEditing ? 2 : 1} className="px-3 py-1.5 text-gray-600 text-xs font-normal">
                                        {workRows.length} services completed
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* TABLE 2: DAILY EXPENSES LEDGER - DYNAMIC ROWS */}
                    <div className="report-section bg-white border-2 border-black rounded-[5px] shadow-xs overflow-hidden">
                        <div className="bg-gray-100 border-b border-black px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between">
                            <span>2. Expenses Details</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-normal text-gray-600">
                                    {expenseRows.length} {expenseRows.length === 1 ? "Item" : "Items"}
                                </span>
                                {isEditing && (
                                    <button
                                        onClick={handleAddExpenseRow}
                                        className="no-print px-2 py-0.5 bg-rose-900 text-white rounded-[4px] text-[10px] font-bold flex items-center gap-1 hover:bg-rose-800"
                                    >
                                        <Plus className="w-3 h-3" /> Add Expense Row
                                    </button>
                                )}
                            </div>
                        </div>
                        <table className="closing-table min-w-full border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-black bg-gray-50 text-center font-bold text-[11px] uppercase tracking-wider text-black">
                                    <th className="border-r border-black px-2 py-1.5 w-[40px]">SL</th>
                                    <th className="border-r border-black px-3 py-1.5 text-left">Expenses Details</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[140px] text-right">Amount</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[140px] text-center">Sign</th>
                                    <th className="px-3 py-1.5 text-left w-[180px]">Remark</th>
                                    {isEditing && <th className="no-print px-2 py-1.5 w-[40px] text-center">Act</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black font-sans text-xs">
                                {expenseRows.length === 0 ? (
                                    <tr className="border-b border-black h-[28px]">
                                        <td colSpan={isEditing ? 6 : 5} className="px-3 py-2 text-center text-gray-500 italic text-xs">
                                            No daily expenses recorded for this date.
                                        </td>
                                    </tr>
                                ) : (
                                    expenseRows.map((row, idx) => (
                                        <tr key={row.id || idx} className="border-b border-black h-[26px]">
                                            <td className="border-r border-black px-2 py-1 text-center font-semibold text-gray-700">
                                                {row.sl || idx + 1}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 font-medium text-gray-900">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.expensesDetails}
                                                        placeholder="Expense description..."
                                                        onChange={(e) =>
                                                            handleUpdateExpenseRow(idx, "expensesDetails", e.target.value)
                                                        }
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.expensesDetails || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-right font-black text-rose-700 whitespace-nowrap">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={row.amount || ""}
                                                        placeholder="0.00"
                                                        onChange={(e) =>
                                                            handleUpdateExpenseRow(idx, "amount", parseFloat(e.target.value) || 0)
                                                        }
                                                        className="w-full text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black"
                                                    />
                                                ) : row.amount > 0 ? (
                                                    `${settings.symbol}${Number(row.amount).toFixed(2)}`
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-center text-gray-700 font-medium">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.sign}
                                                        placeholder="Signee"
                                                        onChange={(e) => handleUpdateExpenseRow(idx, "sign", e.target.value)}
                                                        className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : (
                                                    row.sign || "—"
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-gray-600 text-xs">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={row.remark}
                                                        placeholder="Remark"
                                                        onChange={(e) => handleUpdateExpenseRow(idx, "remark", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none text-xs"
                                                    />
                                                ) : (
                                                    row.remark || "—"
                                                )}
                                            </td>
                                            {isEditing && (
                                                <td className="no-print px-2 py-1 text-center">
                                                    <button
                                                        onClick={() => handleDeleteExpenseRow(idx)}
                                                        className="text-red-500 hover:text-red-700 p-0.5"
                                                        title="Delete Row"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-black font-bold bg-white text-xs">
                                    <td colSpan={2} className="border-r border-black px-3 py-1.5 text-right font-bold uppercase tracking-wider">
                                        Total Expenses =
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-sm text-rose-700 whitespace-nowrap">
                                        {settings.symbol}{totalExpenseSum.toFixed(2)}
                                    </td>
                                    <td colSpan={isEditing ? 3 : 2} className="px-3 py-1.5 text-gray-600 text-xs font-normal">
                                        {expenseRows.length} items logged
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* TABLE 3: EXPERT SALES BREAKDOWN - DYNAMIC ROWS */}
                    <div className="report-section bg-white border-2 border-black rounded-[5px] shadow-xs overflow-hidden">
                        <div className="bg-gray-100 border-b border-black px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between">
                            <span>3. Expert Sales & Performance Breakdown</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-normal text-gray-600">
                                    {expertRows.length} {expertRows.length === 1 ? "Staff" : "Staff Members"}
                                </span>
                                {isEditing && (
                                    <button
                                        onClick={handleAddExpertRow}
                                        className="no-print px-2 py-0.5 bg-blue-900 text-white rounded-[4px] text-[10px] font-bold flex items-center gap-1 hover:bg-blue-800"
                                    >
                                        <Plus className="w-3 h-3" /> Add Staff Row
                                    </button>
                                )}
                            </div>
                        </div>
                        <table className="closing-table min-w-full border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-black bg-gray-50 text-center font-bold text-[11px] uppercase tracking-wider text-black">
                                    <th className="border-r border-black px-2 py-1.5 w-[40px]">SL</th>
                                    <th className="border-r border-black px-3 py-1.5 text-left">Expert Name</th>
                                    <th className="border-r border-black px-2 py-1.5 w-[110px] text-center">Today Clients</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[140px] text-right">Today Sale</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[150px] text-right">Total / Monthly Sale</th>
                                    <th className="px-3 py-1.5 text-left w-[140px]">Remarks</th>
                                    {isEditing && <th className="no-print px-2 py-1.5 w-[40px] text-center">Act</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black font-sans text-xs">
                                {expertRows.length === 0 ? (
                                    <tr className="border-b border-black h-[28px]">
                                        <td colSpan={isEditing ? 7 : 6} className="px-3 py-2 text-center text-gray-500 italic text-xs">
                                            No expert staff records found.
                                        </td>
                                    </tr>
                                ) : (
                                    expertRows.map((staff, sIdx) => (
                                        <tr key={staff.id || sIdx} className="border-b border-black h-[26px]">
                                            <td className="border-r border-black px-2 py-1 text-center font-semibold text-gray-700">
                                                {sIdx + 1}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 font-semibold text-gray-900">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={staff.expertName}
                                                        placeholder="Staff Name"
                                                        onChange={(e) => handleUpdateExpertRow(sIdx, "expertName", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none font-semibold"
                                                    />
                                                ) : (
                                                    staff.expertName || "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-2 py-1 text-center font-bold text-gray-800">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={staff.clientCount || ""}
                                                        placeholder="0"
                                                        onChange={(e) =>
                                                            handleUpdateExpertRow(sIdx, "clientCount", parseInt(e.target.value) || 0)
                                                        }
                                                        className="w-full text-center bg-transparent border-b border-dotted border-gray-400 outline-none"
                                                    />
                                                ) : staff.clientCount > 0 ? (
                                                    staff.clientCount
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={staff.todaySale || ""}
                                                        placeholder="0.00"
                                                        onChange={(e) =>
                                                            handleUpdateExpertRow(sIdx, "todaySale", parseFloat(e.target.value) || 0)
                                                        }
                                                        className="w-full text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black"
                                                    />
                                                ) : staff.todaySale > 0 ? (
                                                    `${settings.symbol}${staff.todaySale.toFixed(2)}`
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={staff.totalSale || ""}
                                                        placeholder="0.00"
                                                        onChange={(e) =>
                                                            handleUpdateExpertRow(sIdx, "totalSale", parseFloat(e.target.value) || 0)
                                                        }
                                                        className="w-full text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black"
                                                    />
                                                ) : staff.totalSale > 0 ? (
                                                    `${settings.symbol}${staff.totalSale.toFixed(2)}`
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-gray-600 text-xs">
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={staff.remarks}
                                                        placeholder="Remarks"
                                                        onChange={(e) => handleUpdateExpertRow(sIdx, "remarks", e.target.value)}
                                                        className="w-full bg-transparent border-b border-dotted border-gray-400 outline-none text-xs"
                                                    />
                                                ) : (
                                                    staff.remarks || "—"
                                                )}
                                            </td>
                                            {isEditing && (
                                                <td className="no-print px-2 py-1 text-center">
                                                    <button
                                                        onClick={() => handleDeleteExpertRow(sIdx)}
                                                        className="text-red-500 hover:text-red-700 p-0.5"
                                                        title="Delete Staff"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-black font-bold bg-white text-xs">
                                    <td colSpan={2} className="border-r border-black px-3 py-1.5 font-bold text-left">
                                        <span className="font-bold mr-1">Today Client:</span>
                                        <span className="font-black text-black">{todayClientTotal}</span>
                                    </td>
                                    <td colSpan={2} className="border-r border-black px-3 py-1.5 font-bold text-left">
                                        <span className="font-bold mr-1">Monthly Client:</span>
                                        <span className="font-black text-black">{monthlyClientTotal}</span>
                                    </td>
                                    <td colSpan={isEditing ? 3 : 2} className="px-3 py-1.5 text-right font-bold">
                                        <span className="mr-2">Today Total Sales:</span>
                                        <span className="font-black text-sm text-green-700">
                                            {settings.symbol}{todaySummary.totalSale.toFixed(2)}
                                        </span>
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* TABLE 4: FINANCIAL ACCOUNTS SUMMARY (TODAY VS MONTHLY) */}
                    <div className="report-section bg-white border-2 border-black rounded-[5px] shadow-xs overflow-hidden">
                        <div className="bg-gray-100 border-b border-black px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between">
                            <span>4. Financial Accounts Summary (Today vs Monthly)</span>
                            <span className="text-[11px] font-normal text-gray-600">Sales, Expenses, Payment Methods & Net Hand Over</span>
                        </div>
                        <table className="closing-table min-w-full border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-black text-center font-bold text-xs uppercase tracking-wider text-black">
                                    <th colSpan={2} className="border-r border-black px-3 py-1.5 bg-blue-50/50 w-1/2">
                                        Today Summary
                                    </th>
                                    <th colSpan={2} className="px-3 py-1.5 bg-purple-50/50 w-1/2">
                                        Monthly Summary
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black font-sans text-xs">
                                <tr className="border-b border-black h-[26px]">
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800 w-[30%]">Total Sale</td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-gray-900 w-[20%] whitespace-nowrap">
                                        {settings.symbol}{todaySummary.totalSale.toFixed(2)}
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800 w-[30%]">Monthly Sale</td>
                                    <td className="px-3 py-1.5 text-right font-black text-gray-900 w-[20%] whitespace-nowrap">
                                        {settings.symbol}{monthlySummary.monthlySale.toFixed(2)}
                                    </td>
                                </tr>
                                <tr className="border-b border-black h-[26px]">
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800">Total Expense</td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-rose-700 whitespace-nowrap">
                                        {settings.symbol}{todaySummary.totalExpense.toFixed(2)}
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800">Monthly Expense</td>
                                    <td className="px-3 py-1.5 text-right font-black text-rose-700 whitespace-nowrap">
                                        {settings.symbol}{monthlySummary.monthlyExpense.toFixed(2)}
                                    </td>
                                </tr>
                                <tr className="border-b border-black h-[26px]">
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800">Cash in Hand</td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-green-700 whitespace-nowrap">
                                        {settings.symbol}{todaySummary.cashInHand.toFixed(2)}
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800">Total Card</td>
                                    <td className="px-3 py-1.5 text-right font-black text-gray-900 whitespace-nowrap">
                                        {settings.symbol}{monthlySummary.totalCard.toFixed(2)}
                                    </td>
                                </tr>
                                <tr className="h-[28px] bg-gray-50/50">
                                    <td className="border-r border-black px-3 py-1.5 font-semibold text-gray-800">Cash in Card</td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-gray-900 whitespace-nowrap">
                                        {settings.symbol}{todaySummary.cashInCard.toFixed(2)}
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 font-black text-gray-900">Monthly Hand Over</td>
                                    <td className="px-3 py-1.5 text-right font-black text-purple-700 whitespace-nowrap text-sm">
                                        {settings.symbol}{monthlySummary.monthlyHandOver.toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* TABLE 5: CHANGE DETAILS & CASH DRAWER RECONCILIATION */}
                    <div className="report-section bg-white border-2 border-black rounded-[5px] shadow-xs overflow-hidden">
                        <div className="bg-gray-100 border-b border-black px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between">
                            <span>5. Change Details & Cash Drawer Denominations</span>
                            <span className="text-[11px] font-normal text-gray-600">Physical currency notes count and closing drawer balance</span>
                        </div>
                        <table className="closing-table min-w-full border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-black bg-gray-50 text-center font-bold text-[11px] uppercase tracking-wider text-black">
                                    <th className="border-r border-black px-3 py-1.5 w-[180px]">Denomination / Type</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[140px] text-center">Note / Slip Count</th>
                                    <th className="border-r border-black px-3 py-1.5 w-[180px] text-right">Calculated Amount</th>
                                    <th className="px-3 py-1.5 text-left">Drawer Audit Notes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black font-sans text-xs">
                                {DEFAULT_DENOMINATIONS.map((d) => {
                                    const count = denominations[d.label] || 0;
                                    const rowTotal = count * d.rate;
                                    return (
                                        <tr key={d.label} className="border-b border-black h-[25px]">
                                            <td className="border-r border-black px-3 py-1 font-bold text-gray-900">
                                                {settings.symbol}{d.label} Note
                                            </td>
                                            <td className="border-r border-black px-2 py-1 text-center">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={count || ""}
                                                    placeholder="0"
                                                    onChange={(e) =>
                                                        handleDenominationChange(d.label, parseInt(e.target.value) || 0)
                                                    }
                                                    className="w-24 text-center bg-transparent border-b border-dotted border-gray-400 outline-none font-semibold text-xs py-0.5"
                                                />
                                            </td>
                                            <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                                {rowTotal > 0 ? `${settings.symbol}${rowTotal.toFixed(2)}` : "—"}
                                            </td>
                                            <td className="px-3 py-1 text-gray-500 text-xs">
                                                {count > 0 ? `${count} × ${settings.symbol}${d.label}` : ""}
                                            </td>
                                        </tr>
                                    );
                                })}

                                {/* Digital Visa / Card Summary in drawer */}
                                <tr className="border-b border-black h-[25px] bg-blue-50/20">
                                    <td className="border-r border-black px-3 py-1 font-bold text-gray-900">
                                        Visa / Card (POS Machine)
                                    </td>
                                    <td className="border-r border-black px-2 py-1 text-center text-gray-500 text-xs">
                                        Card Slips
                                    </td>
                                    <td className="border-r border-black px-3 py-1 text-right font-black text-gray-900 whitespace-nowrap">
                                        {isEditing ? (
                                            <input
                                                type="number"
                                                value={cardDrawerAmount || ""}
                                                placeholder="0.00"
                                                onChange={(e) => setCardDrawerAmount(parseFloat(e.target.value) || 0)}
                                                className="w-28 text-right bg-transparent border-b border-dotted border-gray-400 outline-none font-black text-xs"
                                            />
                                        ) : (
                                            `${settings.symbol}${Number(cardDrawerAmount || 0).toFixed(2)}`
                                        )}
                                    </td>
                                    <td className="px-3 py-1 text-gray-500 text-xs">Electronic card settlement</td>
                                </tr>
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-black font-bold bg-white text-xs">
                                    <td className="border-r border-black px-3 py-1.5 font-bold uppercase tracking-wider">
                                        Total Drawer Balance =
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 text-center font-black text-black">
                                        {Object.values(denominations).reduce((a, b) => a + (Number(b) || 0), 0)} Notes
                                    </td>
                                    <td className="border-r border-black px-3 py-1.5 text-right font-black text-sm text-black whitespace-nowrap">
                                        {settings.symbol}{totalChangeDetailsSum.toFixed(2)}
                                    </td>
                                    <td className="px-3 py-1.5 text-gray-600 text-xs">
                                        Cash ({settings.symbol}{cashNotesTotal.toFixed(2)}) + Card ({settings.symbol}{Number(cardDrawerAmount || 0).toFixed(2)})
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                {/* Print Hint */}
                <div className="no-print text-center text-xs text-gray-400 py-2">
                    💡 Click <b>&quot;Print Closing Sheet&quot;</b> to print all sequential tables on A4 paper or save as PDF.
                </div>
            </div>
        </div>
    );
}

export default function DailyClosingSheetPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-gray-500 font-medium">Loading Daily Closing Sheet...</div>}>
            <DailyClosingSheetContent />
        </Suspense>
    );
}
