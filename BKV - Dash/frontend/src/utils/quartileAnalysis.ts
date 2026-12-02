import { BkvData, COMMODITIES_INFO, CommodityDataset, DataPoint } from '../types';

export type TimeframeKey = '1M' | '3M' | '1Y' | 'ALL';
export type MetricKey = 'usd' | 'gold' | 'bubble';
export type QuartileLabel = 'Q0Q1' | 'Q1Q2' | 'Q2Q3' | 'Q3Q4';

export interface TimeframeDef {
  key: TimeframeKey;
  label: string;
}

export const TIMEFRAMES: TimeframeDef[] = [
  { key: '1M', label: '۱ ماه' },
  { key: '3M', label: '۳ ماه' },
  { key: '1Y', label: '۱ سال' },
  { key: 'ALL', label: 'کل' },
];

export interface QuartileCell {
  q: QuartileLabel;
  x: number; // 0..1 relative position between min and max
  current: number;
  min: number;
  max: number;
  q1: number;
  q2: number;
  q3: number;
  count: number;
  startDate: string;
  endDate: string;
  isConstantSelf?: boolean;
}

export interface CommodityQuartileRow {
  id: string;
  name: string;
  unit: string;
  color: string;
  totalPoints: number;
  latestDate: string;
  firstDate: string;
  compositeIndexX: number | null; // میانگین x های ۱ ماهه، ۳ ماهه و ۱ ساله در هر ۳ شاخص (۹ عدد یا ۶ عدد برای طلا)
  compositeCount: number;
  metrics: Record<MetricKey, Record<TimeframeKey, QuartileCell | null>>;
}

/**
 * Extract the `main` (IME / بورس کالا) series from a CommodityDataset.
 */
function getMainSeries(dataset: CommodityDataset | undefined): DataPoint[] {
  if (!dataset) return [];
  if (Array.isArray(dataset)) return dataset;
  return Array.isArray(dataset.main) ? dataset.main : [];
}

/**
 * Subtract 1M, 3M, or 1Y from a Jalali date string ("YYYY/MM/DD") accurately.
 * Returns a zero-padded "YYYY/MM/DD" string suitable for lexicographical comparison.
 */
export function subtractJalaliTimeframe(dateStr: string, tf: Exclude<TimeframeKey, 'ALL'>): string {
  const parts = dateStr.split('/');
  if (parts.length !== 3) return dateStr;

  let year = parseInt(parts[0], 10);
  let month = parseInt(parts[1], 10);
  let day = parseInt(parts[2], 10);

  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return dateStr;

  if (tf === '1Y') {
    year -= 1;
  } else {
    const deltaMonths = tf === '1M' ? 1 : 3;
    month -= deltaMonths;
    while (month <= 0) {
      month += 12;
      year -= 1;
    }
  }

  // Clamp day to valid Jalali month length
  const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : 29;
  if (day > maxDay) day = maxDay;

  const yStr = String(year).padStart(4, '0');
  const mStr = String(month).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');
  return `${yStr}/${mStr}/${dStr}`;
}

/**
 * NumPy-compatible linear-interpolation percentile on a pre-sorted ascending array.
 */
function percentileSorted(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];

  const idx = (p / 100) * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/**
 * Compute Quartile label (Q0Q1..Q3Q4) and relative position x for the latest value
 * within the provided chronological series of { date, value }.
 */
export function computeQuartile(
  points: Array<{ date: string; value: number }>,
  options?: { isConstantSelf?: boolean }
): QuartileCell | null {
  if (!points || points.length === 0) return null;

  const valid = points.filter((p) => Number.isFinite(p.value));
  if (valid.length === 0) return null;

  const current = valid[valid.length - 1].value;
  const startDate = valid[0].date;
  const endDate = valid[valid.length - 1].date;

  const sorted = valid.map((p) => p.value).sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const q1 = percentileSorted(sorted, 25);
  const q2 = percentileSorted(sorted, 50);
  const q3 = percentileSorted(sorted, 75);

  let q: QuartileLabel;
  if (current <= q1) q = 'Q0Q1';
  else if (current <= q2) q = 'Q1Q2';
  else if (current <= q3) q = 'Q2Q3';
  else q = 'Q3Q4';

  const x = max > min ? (current - min) / (max - min) : 0.5;

  return {
    q,
    x,
    current,
    min,
    max,
    q1,
    q2,
    q3,
    count: valid.length,
    startDate,
    endDate,
    isConstantSelf: options?.isConstantSelf,
  };
}

/**
 * Build a sorted lookup of gold_995 IME prices for computing internal gold ratios.
 */
function buildGoldPriceLookup(data: BkvData): Array<{ date: string; price: number }> {
  const goldSeries = getMainSeries(data['gold_995']);
  return goldSeries
    .filter((d) => Number.isFinite(d.ime_price) && d.ime_price > 0)
    .map((d) => ({ date: d.date, price: d.ime_price }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * Find gold_995 IME price on `targetDate`, or latest available up to `targetDate` (as-of).
 */
function findAsOfGoldPrice(
  lookup: Array<{ date: string; price: number }>,
  targetDate: string
): number | null {
  if (lookup.length === 0) return null;
  let lo = 0;
  let hi = lookup.length - 1;
  let ans = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lookup[mid].date <= targetDate) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return ans >= 0 ? lookup[ans].price : null;
}

/**
 * Slice a chronological series by timeframe using the series' latest date as reference.
 */
function sliceByTimeframe<T extends { date: string }>(
  series: T[],
  tf: TimeframeKey
): T[] {
  if (series.length === 0 || tf === 'ALL') return series;
  const latestDate = series[series.length - 1].date;
  const cutoff = subtractJalaliTimeframe(latestDate, tf);
  return series.filter((item) => item.date >= cutoff);
}

/**
 * Compute the full Quartile Matrix across all commodities, metrics, and timeframes.
 */
export function computeQuartileMatrix(data: BkvData | null): CommodityQuartileRow[] {
  if (!data) return [];

  const goldLookup = buildGoldPriceLookup(data);

  return COMMODITIES_INFO.map((info) => {
    const main = getMainSeries(data[info.id])
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    const usdSeries: Array<{ date: string; value: number }> = [];
    const goldSeries: Array<{ date: string; value: number }> = [];
    const bubbleSeries: Array<{ date: string; value: number }> = [];

    for (const pt of main) {
      // ۱) نسبت به دلار (داخلی بورس کالا): (ime_price / global_rial) * global_usd
      // چون global_rial = global_usd * k * USD_Rate (با k ثابت برای هر کالا)،
      // این نسبت دقیقاً متناسب با (ime_price / USD_Rate) است و چارک و x آن کاملاً یکسان است.
      if (
        Number.isFinite(pt.ime_price) &&
        pt.ime_price > 0 &&
        Number.isFinite(pt.global_rial) &&
        pt.global_rial > 0 &&
        Number.isFinite(pt.global_usd) &&
        pt.global_usd > 0
      ) {
        usdSeries.push({
          date: pt.date,
          value: (pt.ime_price / pt.global_rial) * pt.global_usd,
        });
      }

      // ۲) نسبت به طلا (داخلی بورس کالا): ime_price / gold_995.ime_price
      if (Number.isFinite(pt.ime_price) && pt.ime_price > 0) {
        if (info.id === 'gold_995') {
          goldSeries.push({ date: pt.date, value: 1.0 });
        } else {
          const goldPrice = findAsOfGoldPrice(goldLookup, pt.date);
          if (goldPrice !== null && goldPrice > 0) {
            goldSeries.push({
              date: pt.date,
              value: pt.ime_price / goldPrice,
            });
          }
        }
      }

      // ۳) حباب داخل (با دقت کامل از روی قیمت‌ها)
      if (
        Number.isFinite(pt.ime_price) &&
        pt.ime_price > 0 &&
        Number.isFinite(pt.global_rial) &&
        pt.global_rial > 0
      ) {
        bubbleSeries.push({
          date: pt.date,
          value: (pt.ime_price / pt.global_rial - 1) * 100,
        });
      } else if (Number.isFinite(pt.bubble_pct)) {
        bubbleSeries.push({
          date: pt.date,
          value: pt.bubble_pct,
        });
      }
    }

    const metrics: CommodityQuartileRow['metrics'] = {
      usd: { '1M': null, '3M': null, '1Y': null, ALL: null },
      gold: { '1M': null, '3M': null, '1Y': null, ALL: null },
      bubble: { '1M': null, '3M': null, '1Y': null, ALL: null },
    };

    for (const tf of TIMEFRAMES) {
      metrics.usd[tf.key] = computeQuartile(sliceByTimeframe(usdSeries, tf.key));
      metrics.gold[tf.key] = computeQuartile(sliceByTimeframe(goldSeries, tf.key), {
        isConstantSelf: info.id === 'gold_995',
      });
      metrics.bubble[tf.key] = computeQuartile(sliceByTimeframe(bubbleSeries, tf.key));
    }

    const compositeTimeframes: Array<Exclude<TimeframeKey, 'ALL'>> = ['1M', '3M', '1Y'];
    const compositeMetrics: MetricKey[] = ['usd', 'gold', 'bubble'];
    const xValues: number[] = [];

    for (const m of compositeMetrics) {
      for (const tfKey of compositeTimeframes) {
        const cell = metrics[m][tfKey];
        if (cell && !cell.isConstantSelf && Number.isFinite(cell.x)) {
          xValues.push(cell.x);
        }
      }
    }

    const compositeCount = xValues.length;
    const compositeIndexX =
      compositeCount > 0
        ? xValues.reduce((sum, val) => sum + val, 0) / compositeCount
        : null;

    return {
      id: info.id,
      name: info.name,
      unit: info.unit,
      color: info.color,
      totalPoints: main.length,
      latestDate: main.length > 0 ? main[main.length - 1].date : '—',
      firstDate: main.length > 0 ? main[0].date : '—',
      compositeIndexX,
      compositeCount,
      metrics,
    };
  });
}
