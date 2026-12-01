"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    Users,
    Settings,
    X,
    LogOut,
    Truck,
    RefreshCw,
    DollarSign,
    ClipboardList,
    Tag,
    FolderTree,
    Monitor,
    BarChart3,
    Warehouse,
    ArrowRightLeft,
    Shield,
    Sparkles,
    UserCircle,
    FileText,
    History,
    Globe,
    ShoppingBasket,
    ShoppingBag,
    Clock,
    Activity,
    TrendingUp,
    Scissors,
    ChevronDown,
    ChevronRight,
    Gift,
    FileSpreadsheet,
    Receipt,
    Layers
} from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { useSettings } from "@/components/providers/SettingsProvider";
import { signOut } from "next-auth/react";

interface SidebarProps {
    isSidebarOpen: boolean;
    isSidebarCollapsed: boolean;
    toggleSidebar: () => void;
}

interface SidebarMenuItem {
    name: string;
    href: string;
    icon: any;
    submenu?: SidebarMenuItem[];
}

interface SidebarSection {
    title: string;
    items: SidebarMenuItem[];
}

// Organized menu structure with sections
const menuSections: SidebarSection[] = [
    {
        title: "Main",
        items: [
            { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
            { name: "POS", href: "/pos", icon: ShoppingCart },
        ]
    },
    {
        title: "Management",
        items: [
            {
                name: "Sales",
                href: "/sales",
                icon: ShoppingCart,
                submenu: [
                    { name: "Orders", href: "/orders", icon: ShoppingBag },
                    { name: "Invoices", href: "/invoices", icon: FileText },
                    { name: "Returns", href: "/returns", icon: ArrowRightLeft },
                ]
            },
            {
                name: "Appointments",
                href: "/appointments",
                icon: ClipboardList,
                submenu: [
                    { name: "Appointments", href: "/appointments", icon: ClipboardList },
                    { name: "Calendar", href: "/appointments/calendar", icon: Clock },
                    { name: "Treatment Plans", href: "/treatment-plans", icon: Sparkles },
                ]
            },
            {
                name: "Inventory",
                href: "/inventory",
                icon: Warehouse,
                submenu: [
                    { name: "Products", href: "/products", icon: Package },
                    { name: "Services", href: "/services", icon: Tag },
                    { name: "Service Packages", href: "/service-packages", icon: Gift },
                    { name: "Purchases", href: "/purchases", icon: ShoppingBasket },
                    { name: "Usage Logs", href: "/usage-logs", icon: History },
                ]
            },
            {
                name: "People",
                href: "/people",
                icon: Users,
                submenu: [
                    { name: "Customers", href: "/customers", icon: Users },
                    { name: "Suppliers", href: "/suppliers", icon: Truck },
                    { name: "Staff", href: "/staff", icon: UserCircle },
                    { name: "Staff Slots", href: "/staff-slots", icon: Clock },
                ]
            }
        ]
    },
    {
        title: "Finance",
        items: [
            { name: "Payroll", href: "/payroll", icon: DollarSign },
            { name: "Expenses", href: "/expenses", icon: DollarSign },
        ]
    },
    {
        title: "Reports",
        items: [
            {
                name: "Reports",
                href: "/reports",
                icon: BarChart3,
                submenu: [
                    { name: "Daily Work Sheet", href: "/reports/daily-work-sheet", icon: FileSpreadsheet },
                    { name: "Daily Closing Sheet", href: "/reports/daily-closing-sheet", icon: FileSpreadsheet },
                    { name: "Daily Expense Sheet", href: "/reports/daily-expense-sheet", icon: Receipt },
                    { name: "Financial Report", href: "/reports/financial", icon: DollarSign },
                    { name: "Sales Report", href: "/reports/sales", icon: TrendingUp },
                    { name: "Expense Report", href: "/reports/expense-report", icon: ShoppingBag },
                    { name: "Inventory Report", href: "/reports/inventory", icon: Package },
                    { name: "Service Analytics", href: "/reports/service-analytics", icon: Scissors },
                    { name: "Staff Performance", href: "/reports/staff-performance", icon: Users },
                ]
            },
            { name: "AI Reports", href: "/ai-reports", icon: Sparkles },
        ]
    },
    {
        title: "Admin",
        items: [
            { name: "Users", href: "/users", icon: Users },
            { name: "Roles", href: "/roles", icon: Shield },
            { name: "Activity Log", href: "/reports/activity-log", icon: Activity },
            { name: "Settings", href: "/settings", icon: Settings },
            { name: "Website Settings", href: "/website-settings", icon: Globe },
        ]
    }
];

export default function Sidebar({ isSidebarOpen, isSidebarCollapsed, toggleSidebar }: SidebarProps) {
    const pathname = usePathname();
    const { canView } = usePermission();
    
    let settingsContext: any = null;
    try {
        settingsContext = useSettings();
    } catch (e) {
        // Fallback if not inside SettingsProvider
    }
    const settings = settingsContext?.settings;

    const [storeName, setStoreName] = useState(settings?.storeName || "SalonNext");
    const [logoUrl, setLogoUrl] = useState(settings?.logoUrl || "");
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (settings?.storeName) {
            setStoreName(settings.storeName);
        }
        if (settings?.logoUrl !== undefined) {
            setLogoUrl(settings.logoUrl || "");
        }
    }, [settings?.storeName, settings?.logoUrl]);

    useEffect(() => {
        // Find which menu item needs to be expanded on path change
        const newExpanded: Record<string, boolean> = {};
        menuSections.forEach(section => {
            section.items.forEach(item => {
                const hasSub = Array.isArray(item.submenu) && item.submenu.length > 0;
                if (hasSub) {
                    const isSubActive = item.submenu?.some(subItem => 
                        pathname === subItem.href || pathname.startsWith(subItem.href + '/')
                    );
                    if (isSubActive) {
                        newExpanded[item.name] = true;
                    }
                }
            });
        });
        setExpandedMenus(prev => ({ ...prev, ...newExpanded }));
    }, [pathname]);

    const toggleMenu = (name: string) => {
        setExpandedMenus(prev => ({
            ...prev,
            [name]: !prev[name]
        }));
    };

    useEffect(() => {
        if (!settingsContext) {
            fetchSettings();
        }
    }, [settingsContext]);

    const fetchSettings = async () => {
        try {
            const res = await fetch("/api/settings");
            const data = await res.json();
            if (data.success && data.data) {
                if (data.data.storeName) setStoreName(data.data.storeName);
                if (data.data.logoUrl !== undefined) setLogoUrl(data.data.logoUrl || "");
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        }
    };

    // Map menu items to their resource keys for permission checking
    const getResourceKey = (name: string): string | null => {
        const map: Record<string, string> = {
            'Dashboard': 'dashboard',
            'Orders': 'invoices',
            'Appointments': 'appointments',
            'POS': 'pos',
            'Services': 'services',
            'Products': 'products',
            'Purchases': 'purchases',
            'Returns': 'returns',
            'Usage Logs': 'usageLogs',
            'Staff': 'staff',
            'Staff Slots': 'staffSlots', // Use staffSlots permission for staff slots
            'Customers': 'customers',
            'Suppliers': 'suppliers',
            'Payroll': 'payroll',
            'Expenses': 'expenses',
            'Reports': 'reports',
            'Users': 'users',
            'Roles': 'roles',
            'Settings': 'settings',
            'Website Settings': 'websiteSettings',
            'Invoices': 'invoices',
            'AI Reports': 'aiReports',
            'Activity Log': 'activityLogs',
            'Calendar': 'calendarView',
            'Treatment Plans': 'treatmentPlans',
            'Service Packages': 'servicePackages'
        };
        return map[name] || null;
    };

    const isPathActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

    // Filter sections and their items based on permissions
    const filteredSections = menuSections.map(section => ({
        ...section,
        items: section.items.filter(item => {
            const resource = getResourceKey(item.name);
            if (!resource) return true;
            return canView(resource);
        })
    })).filter(section => section.items.length > 0);

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-40 bg-white border-r border-gray-200 transition-all duration-300 transform flex flex-col shadow-xl
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} 
        md:translate-x-0 
        ${isSidebarCollapsed ? "w-20" : "w-64"}
      `}
        >
            {/* Premium Header */}
            <div className={`relative h-20 border-b border-gray-100 ${isSidebarCollapsed ? "px-2" : "px-5"}`}>
                <div className={`relative h-full flex items-center ${isSidebarCollapsed ? "justify-center" : "justify-between"}`}>
                    {!isSidebarCollapsed ? (
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                                {logoUrl ? (
                                    <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white border border-gray-200 shadow-sm">
                                        <img
                                            src={logoUrl}
                                            alt={storeName || "Store logo"}
                                            className="w-full h-full object-contain p-1"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                                        <Sparkles className="w-5 h-5 text-white" />
                                    </div>
                                )}
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-lg font-bold text-gray-900 tracking-tight truncate">{storeName}</h1>
                                <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Business Suite</p>
                            </div>
                        </div>
                    ) : (
                        logoUrl ? (
                            <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white border border-gray-200 shadow-sm">
                                <img
                                    src={logoUrl}
                                    alt={storeName || "Store logo"}
                                    className="w-full h-full object-contain p-1"
                                />
                            </div>
                        ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                        )
                    )}

                    {/* Mobile Close Button */}
                    <button onClick={toggleSidebar} className="md:hidden p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                {filteredSections.map((section, sectionIndex) => (
                    <div key={section.title} className={sectionIndex > 0 ? "mt-6" : ""}>
                        {/* Section Title */}
                        {!isSidebarCollapsed && (
                            <div className="px-3 mb-2">
                                <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                                    {section.title}
                                </h2>
                            </div>
                        )}
                        {isSidebarCollapsed && sectionIndex > 0 && (
                            <div className="my-3 mx-2 border-t border-slate-700/50"></div>
                        )}

                        <ul className="space-y-1">
                            {section.items.map((item) => {
                                const isActive = isPathActive(item.href);
                                const hasSubmenu = Array.isArray(item.submenu) && item.submenu.length > 0;
                                const isSubmenuActive = hasSubmenu && item.submenu?.some(subItem => isPathActive(subItem.href));
                                const showParentHighlight = isActive && (!hasSubmenu || !isSubmenuActive);
                                const showSubmenu = hasSubmenu && !!expandedMenus[item.name];

                                const parentLinkClass = `group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                                    isSidebarCollapsed ? "justify-center" : ""
                                } ${
                                    showParentHighlight
                                        ? "bg-[#f0f4fd] text-[#2b4c8f] shadow-xs"
                                        : isSubmenuActive
                                        ? "text-slate-800 font-semibold"
                                        : "text-[#5e6d82] hover:bg-slate-50 hover:text-slate-900"
                                }`;

                                const parentIconClass = `w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                                    isSidebarCollapsed ? "" : "mr-3"
                                } ${
                                    showParentHighlight
                                        ? "text-[#2b4c8f]"
                                        : isSubmenuActive
                                        ? "text-slate-700"
                                        : "text-slate-400 group-hover:text-slate-600"
                                }`;

                                return (
                                    <li key={item.name}>
                                        <div>
                                            {hasSubmenu ? (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleMenu(item.name)}
                                                    title={isSidebarCollapsed ? item.name : ""}
                                                    className={`w-full text-left cursor-pointer ${parentLinkClass}`}
                                                >
                                                    <item.icon className={parentIconClass} />
                                                    {!isSidebarCollapsed && (
                                                        <span className="truncate">{item.name}</span>
                                                    )}
                                                    {!isSidebarCollapsed && (
                                                        showSubmenu ? (
                                                            <ChevronDown className={`ml-auto w-4 h-4 transition-transform duration-200 ${isActive || isSubmenuActive ? "text-[#2b4c8f]" : "text-slate-400"}`} />
                                                        ) : (
                                                            <ChevronRight className="ml-auto w-4 h-4 text-slate-400 transition-transform duration-200 group-hover:text-slate-600" />
                                                        )
                                                    )}
                                                </button>
                                            ) : (
                                                <Link
                                                    href={item.href}
                                                    title={isSidebarCollapsed ? item.name : ""}
                                                    className={parentLinkClass}
                                                >
                                                    <item.icon className={parentIconClass} />
                                                    {!isSidebarCollapsed && (
                                                        <span className="truncate">{item.name}</span>
                                                    )}
                                                    {!isSidebarCollapsed && showParentHighlight && (
                                                        <span className="ml-auto w-1.5 h-1.5 bg-[#2b4c8f] rounded-full"></span>
                                                    )}
                                                </Link>
                                            )}

                                            {!isSidebarCollapsed && hasSubmenu && showSubmenu && item.submenu && (
                                                <ul className="mt-1 space-y-1 pl-9">
                                                    {item.submenu.map((subItem: any) => {
                                                        const isSubActive = pathname === subItem.href || pathname.startsWith(subItem.href + '/');
                                                        return (
                                                            <li key={subItem.name}>
                                                                <Link
                                                                    href={subItem.href}
                                                                    className={`group flex items-center rounded-lg py-2 px-3 text-sm transition-all duration-150 ${
                                                                        isSubActive
                                                                            ? "bg-[#f4f7fe] text-[#2b4c8f] font-semibold"
                                                                            : "text-[#5e6d82] hover:bg-slate-50 hover:text-slate-900 font-medium"
                                                                    }`}
                                                                >
                                                                    <span className={`w-1.5 h-1.5 rounded-full mr-2.5 flex-shrink-0 transition-colors ${
                                                                        isSubActive 
                                                                            ? "bg-[#2b4c8f]" 
                                                                            : "bg-slate-300 group-hover:bg-slate-400"
                                                                    }`} />
                                                                    <span>{subItem.name}</span>
                                                                </Link>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            {/* Footer with Logout */}
            <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                <button
                    onClick={() => signOut({ callbackUrl: '/login' })}
                    className={`flex items-center w-full px-3 py-2.5 text-sm font-medium text-red-500 rounded-xl hover:bg-red-50 hover:text-red-700 transition-all duration-200 ${isSidebarCollapsed ? "justify-center" : ""}`}
                    title={isSidebarCollapsed ? "Logout" : ""}
                >
                    <LogOut className={`w-5 h-5 ${isSidebarCollapsed ? "" : "mr-3"}`} />
                    {!isSidebarCollapsed && <span>Logout</span>}
                </button>
            </div>
        </aside>
    );
}
