import { MarketData, ChartDataPoint, ImportedData } from '../types';

export const DATA_BASE_URL = 'https://raw.githubusercontent.com/mechsolveofficial-ui/bkv-data/data';

export const MOCK_MARKET_DATA: MarketData = {
  currencies: {
    derham: 72830,
    dinar: 168200,
    dollarStd: 267286.1,
    tether: 267500,
    tetherBubble: 0.08,
  },
  gold: {
    ounce: 4047.88,
    gram18: 26351630,
    mazaneh: 114150000,
    mazanehBubble: 0.93,
  },
  coins: {
    rob: 76000000,
    emami: 268000000,
    robBubble: 17.94,
    emamiBubble: 4.27,
  },
  metals: {
    gold24Std: 34959829.13,
    silverGram: 462998.13,
    copperKg: 3923746.19,
  },
};

export const getApiUrl = () => localStorage.getItem("INVESTING_API_URL") || "";

export const saveApiUrl = (url: string) => {
  let cleanUrl = url.trim().replace(/\/$/, "");
  if (cleanUrl) {
    if (!/^https?:\/\//i.test(cleanUrl)) {
      if (cleanUrl.includes("localhost") || cleanUrl.includes("127.0.0.1")) {
        cleanUrl = `http://${cleanUrl}`;
      } else {
        cleanUrl = `https://${cleanUrl}`;
      }
    }
    localStorage.setItem("INVESTING_API_URL", cleanUrl);
  } else {
    localStorage.removeItem("INVESTING_API_URL");
  }
};

export interface FetchResult {
  marketData: MarketData;
  chartData: ChartDataPoint[];
  generatedAt: string | null;
}

export const fetchAllInvestingData = async (): Promise<FetchResult> => {
  const customUrl = getApiUrl();
  const bust = `?_t=${Date.now()}`;

  // 1. اگر آدرس سفارشی سرور تنظیم شده بود
  if (customUrl) {
    try {
      const endpoint = `${customUrl}/api/market-data${bust}`;
      const response = await fetch(endpoint, {
        headers: { "ngrok-skip-browser-warning": "true", Accept: "application/json" }
      });
      if (response.ok) {
        const json = await response.json();
        let chartPoints: ChartDataPoint[] = [];
        try {
          const chartRes = await fetch(`${customUrl}/api/chart-data${bust}`);
          if (chartRes.ok) chartPoints = await chartRes.json();
        } catch {}
        return {
          marketData: json.marketData || json,
          chartData: chartPoints,
          generatedAt: json.meta?.generated_at_utc || null,
        };
      }
    } catch (err) {
      console.warn("Custom API failed, falling back to data repo:", err);
    }
  }

  // 2. دریافت از برنچ data مخزن گیت‌هاب (پیش‌فرض تولیدشده توسط Actions)
  try {
    const res = await fetch(`${DATA_BASE_URL}/market_data.json${bust}`);
    if (res.ok) {
      const json: ImportedData = await res.json();
      const mData: MarketData = {
        currencies: json.currencies || MOCK_MARKET_DATA.currencies,
        gold: json.gold || MOCK_MARKET_DATA.gold,
        coins: json.coins || MOCK_MARKET_DATA.coins,
        metals: json.metals || MOCK_MARKET_DATA.metals,
      };
      return {
        marketData: mData,
        chartData: json.chartData || [],
        generatedAt: json.meta?.generated_at_utc || null,
      };
    }
  } catch (err) {
    console.warn("GitHub data branch fetch error:", err);
  }

  // 3. دریافت از فایل استاتیک لوکال پابلیک
  try {
    const localRes = await fetch(`/market_data.json${bust}`);
    if (localRes.ok) {
      const json: ImportedData = await localRes.json();
      return {
        marketData: {
          currencies: json.currencies || MOCK_MARKET_DATA.currencies,
          gold: json.gold || MOCK_MARKET_DATA.gold,
          coins: json.coins || MOCK_MARKET_DATA.coins,
          metals: json.metals || MOCK_MARKET_DATA.metals,
        },
        chartData: json.chartData || [],
        generatedAt: json.meta?.generated_at_utc || null,
      };
    }
  } catch {}

  // 4. فال‌بک نهایی
  return {
    marketData: MOCK_MARKET_DATA,
    chartData: [],
    generatedAt: null,
  };
};
