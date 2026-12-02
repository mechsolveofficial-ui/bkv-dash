import React, { useMemo, useState } from 'react';
import { BkvData } from '../types';
import {
  computeQuartileMatrix,
  MetricKey,
  QuartileCell,
  QuartileLabel,
  TIMEFRAMES,
} from '../utils/quartileAnalysis';
import { Info, Layers } from 'lucide-react';

interface Props {
  data: BkvData | null;
}

const QUARTILE_STYLES: Record<
  QuartileLabel,
  { badge: string; label: string }
> = {
  Q0Q1: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    label: 'چارک اول (کمترین ۰–۲۵٪)',
  },
  Q1Q2: {
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    label: 'چارک دوم (۲۵–۵۰٪)',
  },
  Q2Q3: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    label: 'چارک سوم (۵۰–۷۵٪)',
  },
  Q3Q4: {
    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/35',
    label: 'چارک چهارم (بیشترین ۷۵–۱۰۰٪)',
  },
};

const METRIC_GROUPS: Array<{
  key: MetricKey;
  title: string;
  subtitle: string;
  headerBg: string;
  headerText: string;
  borderAccent: string;
}> = [
  {
    key: 'usd',
    title: 'وضعیت نسبت به دلار',
    subtitle: 'قیمت دلاری داخلی در بورس کالا',
    headerBg: 'bg-blue-500/10',
    headerText: 'text-blue-300',
    borderAccent: 'border-r border-slate-700/80',
  },
  {
    key: 'gold',
    title: 'وضعیت نسبت به طلا',
    subtitle: 'نسبت قیمت داخلی به طلای ۲۴ عیار',
    headerBg: 'bg-amber-500/10',
    headerText: 'text-amber-300',
    borderAccent: 'border-r border-slate-700/80',
  },
  {
    key: 'bubble',
    title: 'وضعیت حباب داخل',
    subtitle: 'درصد حباب قیمت داخلی به جهانی ریالی',
    headerBg: 'bg-emerald-500/10',
    headerText: 'text-emerald-300',
    borderAccent: 'border-r border-slate-700/80',
  },
];

function formatNumber(val: number, metric: MetricKey): string {
  if (!Number.isFinite(val)) return '—';
  if (metric === 'bubble') return `${val > 0 ? '+' : ''}${val.toFixed(2)}%`;
  if (metric === 'gold') return val < 0.01 ? val.toFixed(6) : val.toFixed(4);
  return val >= 1000
    ? val.toLocaleString('en-US', { maximumFractionDigits: 1 })
    : val.toFixed(2);
}

function buildCellTooltip(cell: QuartileCell, metric: MetricKey): string {
  if (cell.isConstantSelf) {
    return `طلای ۲۴ عیار نسبت به خودش همیشه برابر ۱ است.\nبازه: ${cell.startDate} تا ${cell.endDate} (${cell.count} روز)`;
  }
  return [
    `چارک: ${cell.q} | موقعیت نسبی (X): ${(cell.x * 100).toFixed(1)}%`,
    `بازه واقعی: ${cell.startDate} تا ${cell.endDate} (${cell.count} روز)`,
    `فعلی: ${formatNumber(cell.current, metric)}`,
    `کمینه: ${formatNumber(cell.min, metric)} | بیشینه: ${formatNumber(cell.max, metric)}`,
    `مرزها ← Q1: ${formatNumber(cell.q1, metric)} | Q2: ${formatNumber(cell.q2, metric)} | Q3: ${formatNumber(cell.q3, metric)}`,
  ].join('\n');
}

export function QuartileMatrixTab({ data }: Props) {
  const [showX, setShowX] = useState(true);

  const rows = useMemo(() => computeQuartileMatrix(data), [data]);

  if (!data || rows.length === 0) {
    return (
      <div className="bg-[#0d1117] border border-[#1f2937] rounded-xl p-8 flex flex-col items-center justify-center min-h-[420px] text-center gap-3">
        <Layers className="w-8 h-8 text-slate-600" />
        <p className="text-slate-400 text-sm">
          هنوز داده‌ای بارگذاری نشده است. منتظر دریافت خودکار بمانید یا فایل JSON را آپلود کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 flex-1">
      {/* Top Info & Controls Bar */}
      <div className="bg-[#0d1117] border border-[#1f2937] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-500/15 p-2 rounded-lg border border-emerald-500/25">
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              ماتریس چارک‌های نمادها (بورس کالا)
            </h2>
            <p className="text-[11px] text-slate-400">
              سنجش موقعیت فعلی هر نماد در بازه‌های ۱ ماه، ۳ ماه، ۱ سال و کل تاریخچه موجود بر اساس سری بورس کالا
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            {(Object.keys(QUARTILE_STYLES) as QuartileLabel[]).map((q) => (
              <span
                key={q}
                title={QUARTILE_STYLES[q].label}
                className={`px-2 py-0.5 rounded border font-mono ${QUARTILE_STYLES[q].badge}`}
              >
                {q}
              </span>
            ))}
          </div>

          <button
            onClick={() => setShowX((prev) => !prev)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              showX
                ? 'bg-slate-800 text-slate-200 border-slate-600'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {showX ? 'مخفی کردن درصد X' : 'نمایش درصد X'}
          </button>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-[#0d1117] border border-[#1f2937] rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse text-right min-w-[1050px]">
            <thead>
              {/* Group Header Row */}
              <tr className="border-b border-slate-800 bg-slate-900/70">
                <th
                  rowSpan={2}
                  className="px-4 py-3 text-xs font-bold text-slate-200 align-middle sticky right-0 bg-[#0f141c] z-10 border-l border-slate-800 min-w-[175px]"
                >
                  نماد / بازه زمانی
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2.5 text-center align-middle bg-purple-500/10 border-r border-slate-700/80 min-w-[105px]"
                  title="میانگین X های ۱ ماه، ۳ ماه و ۱ سال در هر ۳ شاخص (۹ عدد؛ و برای طلا ۶ عدد)"
                >
                  <div className="text-xs font-bold text-purple-300">شاخص نهایی</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                    میانگین X (۱م/۳م/۱س)
                  </div>
                </th>
                {METRIC_GROUPS.map((group) => (
                  <th
                    key={group.key}
                    colSpan={TIMEFRAMES.length}
                    className={`px-3 py-2.5 text-center ${group.headerBg} ${group.borderAccent}`}
                  >
                    <div className={`text-xs font-bold ${group.headerText}`}>
                      {group.title}
                    </div>
                    <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                      {group.subtitle}
                    </div>
                  </th>
                ))}
              </tr>

              {/* Timeframe Sub-header Row */}
              <tr className="border-b border-slate-800 bg-slate-900/40 text-[11px] text-slate-400">
                {METRIC_GROUPS.map((group) =>
                  TIMEFRAMES.map((tf, idx) => (
                    <th
                      key={`${group.key}-${tf.key}`}
                      className={`px-2 py-2 text-center font-medium whitespace-nowrap ${
                        idx === 0 ? group.borderAccent : 'border-r border-slate-800/50'
                      }`}
                    >
                      {tf.label}
                    </th>
                  ))
                )}
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-slate-800/60 last:border-b-0 hover:bg-slate-800/30 transition-colors"
                >
                  {/* Symbol Column */}
                  <td className="px-4 py-3 sticky right-0 bg-[#0d1117] z-10 border-l border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-slate-100">
                          {row.name}
                        </span>
                        <span
                          className="text-[10px] text-slate-400 font-mono"
                          title={`بازه کل تاریخچه: ${row.firstDate} تا ${row.latestDate} (${row.totalPoints} روز معاملاتی مشترک با بازار جهانی)`}
                        >
                          {row.firstDate} تا {row.latestDate}
                        </span>
                        <span className="text-[9px] text-slate-500">
                          {row.totalPoints} روز معاملاتی
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Composite Index Column (First data column from right) */}
                  <td
                    className="px-2.5 py-2.5 text-center border-r border-slate-700/80 bg-purple-500/[0.03] cursor-help"
                    title={
                      row.compositeIndexX !== null
                        ? `میانگین ${row.compositeCount} مقدار X (بازه‌های ۱ ماه، ۳ ماه و ۱ سال): ${(row.compositeIndexX * 100).toFixed(2)}%`
                        : 'داده کافی موجود نیست'
                    }
                  >
                    {row.compositeIndexX !== null ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          dir="ltr"
                          className={`inline-block px-2.5 py-0.5 rounded border text-xs font-mono font-bold ${
                            row.compositeIndexX <= 0.25
                              ? QUARTILE_STYLES.Q0Q1.badge
                              : row.compositeIndexX <= 0.5
                              ? QUARTILE_STYLES.Q1Q2.badge
                              : row.compositeIndexX <= 0.75
                              ? QUARTILE_STYLES.Q2Q3.badge
                              : QUARTILE_STYLES.Q3Q4.badge
                          }`}
                        >
                          {(row.compositeIndexX * 100).toFixed(1)}%
                        </span>
                        <span className="text-[9px] text-slate-500">
                          از {row.compositeCount} شاخص
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-600 text-xs">—</span>
                    )}
                  </td>

                  {/* Metric x Timeframe Cells */}
                  {METRIC_GROUPS.map((group) =>
                    TIMEFRAMES.map((tf, idx) => {
                      const cell = row.metrics[group.key][tf.key];
                      const cellBorder =
                        idx === 0
                          ? group.borderAccent
                          : 'border-r border-slate-800/40';

                      if (!cell) {
                        return (
                          <td
                            key={`${row.id}-${group.key}-${tf.key}`}
                            className={`px-2 py-2.5 text-center text-slate-600 text-xs ${cellBorder}`}
                          >
                            —
                          </td>
                        );
                      }

                      if (cell.isConstantSelf) {
                        return (
                          <td
                            key={`${row.id}-${group.key}-${tf.key}`}
                            title={buildCellTooltip(cell, group.key)}
                            className={`px-2 py-2.5 text-center ${cellBorder}`}
                          >
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/70 text-slate-400 border border-slate-700/70">
                              ۱.۰۰ ثابت
                            </span>
                          </td>
                        );
                      }

                      const style = QUARTILE_STYLES[cell.q];

                      return (
                        <td
                          key={`${row.id}-${group.key}-${tf.key}`}
                          title={buildCellTooltip(cell, group.key)}
                          className={`px-1.5 py-2 text-center cursor-help ${cellBorder}`}
                        >
                          <div className="flex flex-col items-center gap-0.5">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[11px] font-mono font-semibold ${style.badge}`}
                            >
                              {cell.q}
                            </span>
                            {showX && (
                              <span
                                className="text-[10px] font-mono text-slate-400"
                                dir="ltr"
                              >
                                {(cell.x * 100).toFixed(0)}%
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Note */}
      <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
        <Info className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        <span>
          با نگه داشتن موس روی هر خانه، جزئیات بازه تاریخ واقعی، تعداد روزها، مقدار فعلی، کمینه/بیشینه و مرزهای Q1 تا Q3 نمایش داده می‌شود. اگر سابقه نمادی کمتر از ۱ سال باشد، بازه «۱ سال» و «کل» روی کل تاریخچه موجود آن نماد محاسبه می‌گردد.
        </span>
      </div>
    </div>
  );
}
