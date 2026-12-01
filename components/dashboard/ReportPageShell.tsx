import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface ReportStat {
  label: string;
  value: string;
  detail?: string;
}

interface ReportPageShellProps {
  title: string;
  subtitle: string;
  description: string;
  icon: LucideIcon;
  stats?: ReportStat[];
  actionHref?: string;
  actionLabel?: string;
  children?: React.ReactNode;
}

export default function ReportPageShell({
  title,
  subtitle,
  description,
  icon: Icon,
  stats,
  actionHref = "/reports/financial",
  actionLabel = "Back to reports",
  children
}: ReportPageShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">{subtitle}</p>
                <h1 className="mt-1 text-2xl font-semibold text-slate-900">{title}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
              </div>
            </div>

            {actionHref && (
              <Link
                href={actionHref}
                className="inline-flex items-center rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                {actionLabel}
              </Link>
            )}
          </div>
        </div>

        {Array.isArray(stats) && stats.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{stat.value}</p>
                {stat.detail && <p className="mt-2 text-sm text-slate-500">{stat.detail}</p>}
              </div>
            ))}
          </div>
        )}

        {children && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
