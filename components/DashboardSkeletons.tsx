import React from "react";

const SkeletonBlock: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse bg-slate-200/80 dark:bg-white/10 ${className}`}
  />
);

export const NetWorthCardSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading net worth summary"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full min-h-[500px] xl:min-h-[540px] flex flex-col justify-between shadow-xl dark:shadow-black/40"
  >
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-3">
        <SkeletonBlock className="h-3.5 w-36 rounded-md" />
        <SkeletonBlock className="h-12 w-72 max-w-full rounded-xl" />
        <div className="flex items-center gap-3 pt-1">
          <SkeletonBlock className="h-4 w-28 rounded-md" />
          <SkeletonBlock className="h-4 w-32 rounded-md" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SkeletonBlock className="h-10 w-10 rounded-xl" />
        <SkeletonBlock className="h-10 w-28 rounded-xl" />
      </div>
    </div>

    <div className="my-6 flex-1 min-h-[190px] flex flex-col justify-end gap-3">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-40 rounded-md" />
        <div className="flex gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-7 w-10 rounded-lg" />
          ))}
        </div>
      </div>
      <SkeletonBlock className="h-44 w-full rounded-2xl" />
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
      {Array.from({ length: 4 }).map((_, i) => (
        <SkeletonBlock key={i} className="h-12 w-full rounded-2xl" />
      ))}
    </div>
  </div>
);

export const HistoricalNetWorthSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading historical net worth"
    className="bank-widget-card flex flex-col h-full justify-between p-6 rounded-3xl bg-surface-card border border-stroke-DEFAULT shadow-widget"
  >
    <div className="flex items-center justify-between gap-3">
      <div className="space-y-2">
        <SkeletonBlock className="h-3 w-28 rounded-md" />
        <SkeletonBlock className="h-7 w-40 rounded-lg" />
      </div>
      <div className="flex gap-1.5">
        <SkeletonBlock className="h-7 w-10 rounded-lg" />
        <SkeletonBlock className="h-7 w-10 rounded-lg" />
        <SkeletonBlock className="h-7 w-10 rounded-lg" />
      </div>
    </div>
    <SkeletonBlock className="h-32 w-full rounded-2xl my-4" />
    <div className="flex items-center justify-between">
      <SkeletonBlock className="h-3.5 w-24 rounded-md" />
      <SkeletonBlock className="h-3.5 w-20 rounded-md" />
    </div>
  </div>
);

export const SpendingAnalyticsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading spending analytics"
    className="bank-widget-card flex flex-col h-full justify-between p-6 rounded-3xl bg-surface-card border border-stroke-DEFAULT shadow-widget"
  >
    <div className="flex items-center justify-between gap-3">
      <div className="space-y-2">
        <SkeletonBlock className="h-3 w-32 rounded-md" />
        <SkeletonBlock className="h-6 w-36 rounded-lg" />
      </div>
      <SkeletonBlock className="h-8 w-24 rounded-xl" />
    </div>
    <div className="flex items-center gap-5 my-4">
      <SkeletonBlock className="h-28 w-28 rounded-full shrink-0" />
      <div className="flex-1 space-y-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <SkeletonBlock className="h-3.5 w-24 rounded-md" />
            <SkeletonBlock className="h-3.5 w-14 rounded-md" />
          </div>
        ))}
      </div>
    </div>
    <SkeletonBlock className="h-3.5 w-44 rounded-md" />
  </div>
);

export const USBankingRailsHubSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading US banking rails hub"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-xl dark:shadow-black/40 space-y-6"
  >
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-64 rounded-lg" />
        <SkeletonBlock className="h-3.5 w-80 max-w-full rounded-md" />
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-9 w-28 rounded-xl" />
        ))}
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <SkeletonBlock className="h-48 w-full rounded-2xl lg:col-span-2" />
      <SkeletonBlock className="h-48 w-full rounded-2xl" />
    </div>
  </div>
);

export const AccountsWidgetSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading accounts"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full min-h-[400px] flex flex-col justify-between shadow-xl dark:shadow-black/40"
  >
    <div className="flex items-center justify-between mb-6">
      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-40 rounded-lg" />
        <SkeletonBlock className="h-3 w-28 rounded-md" />
      </div>
      <SkeletonBlock className="h-9 w-24 rounded-xl" />
    </div>
    <div className="space-y-3.5 flex-1">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-2xl border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <SkeletonBlock className="h-11 w-11 rounded-xl shrink-0" />
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-36 rounded-md" />
              <SkeletonBlock className="h-3 w-24 rounded-md" />
            </div>
          </div>
          <div className="space-y-2 text-right">
            <SkeletonBlock className="h-4 w-24 rounded-md ml-auto" />
            <SkeletonBlock className="h-3 w-14 rounded-md ml-auto" />
          </div>
        </div>
      ))}
    </div>
    <SkeletonBlock className="h-10 w-full rounded-xl mt-4" />
  </div>
);

export const MyCardsWidgetSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading cards"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full min-h-[400px] flex flex-col justify-between shadow-xl dark:shadow-black/40"
  >
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <SkeletonBlock className="h-7 w-36 rounded-lg" />
        <SkeletonBlock className="h-3 w-32 rounded-md" />
      </div>
      <div className="flex gap-2">
        <SkeletonBlock className="h-9 w-9 rounded-full" />
        <SkeletonBlock className="h-9 w-9 rounded-full" />
      </div>
    </div>
    <div className="my-6 flex flex-col md:flex-row items-center gap-6">
      <SkeletonBlock className="h-52 w-full max-w-[340px] rounded-2xl shrink-0" />
      <div className="flex-1 w-full space-y-3">
        <SkeletonBlock className="h-4 w-32 rounded-md" />
        <SkeletonBlock className="h-10 w-full rounded-xl" />
        <SkeletonBlock className="h-10 w-full rounded-xl" />
        <SkeletonBlock className="h-10 w-full rounded-xl" />
      </div>
    </div>
    <div className="flex gap-3">
      <SkeletonBlock className="h-10 flex-1 rounded-xl" />
      <SkeletonBlock className="h-10 flex-1 rounded-xl" />
    </div>
  </div>
);

export const SavingsVaultsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading savings vaults"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full min-h-[280px] flex flex-col justify-between shadow-xl dark:shadow-black/40"
  >
    <div className="flex items-center justify-between mb-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-36 rounded-lg" />
        <SkeletonBlock className="h-3 w-28 rounded-md" />
      </div>
      <SkeletonBlock className="h-9 w-9 rounded-xl" />
    </div>
    <div className="space-y-4 flex-1">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="flex justify-between">
            <SkeletonBlock className="h-4 w-36 rounded-md" />
            <SkeletonBlock className="h-4 w-20 rounded-md" />
          </div>
          <SkeletonBlock className="h-2.5 w-full rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

export const LinkedExternalAccountsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading linked external accounts"
    className="bank-widget-card rounded-3xl bg-surface-card border border-stroke-DEFAULT p-8 min-h-[300px] shadow-widget space-y-6"
  >
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-6 w-56 rounded-lg" />
        <SkeletonBlock className="h-3.5 w-72 max-w-full rounded-md" />
      </div>
      <SkeletonBlock className="h-10 w-40 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="p-5 rounded-2xl border border-slate-200/70 dark:border-white/10 space-y-3"
        >
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-10 w-10 rounded-xl" />
            <SkeletonBlock className="h-4 w-16 rounded-md" />
          </div>
          <SkeletonBlock className="h-4 w-36 rounded-md" />
          <SkeletonBlock className="h-6 w-28 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

export const RecentActivityWidgetSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading recent activity"
    className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 min-h-[300px] flex flex-col shadow-xl dark:shadow-black/40"
  >
    <div className="flex items-center justify-between mb-6">
      <SkeletonBlock className="h-6 w-40 rounded-lg" />
      <SkeletonBlock className="h-4 w-24 rounded-md" />
    </div>
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between p-4 rounded-xl border border-slate-200/70 dark:border-white/10"
        >
          <div className="flex items-center gap-4">
            <SkeletonBlock className="h-11 w-11 rounded-xl shrink-0" />
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-48 max-w-[45vw] rounded-md" />
              <SkeletonBlock className="h-3 w-28 rounded-md" />
            </div>
          </div>
          <div className="space-y-2 text-right">
            <SkeletonBlock className="h-4 w-24 rounded-md ml-auto" />
            <SkeletonBlock className="h-3 w-16 rounded-md ml-auto" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
