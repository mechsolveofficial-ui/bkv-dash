import { MarketData, ChartDataPoint } from '../types';

export const MOCK_MARKET_DATA: MarketData = {
  currencies: {
    derham: 19250,
    dinar: 45,
    dollarStd: 70650,
    tether: 70800,
    tetherBubble: 0.21,
  },
  gold: {
    ounce: 2650,
    gram18: 4500000,
    mazaneh: 19500000,
    mazanehBubble: 1.5,
  },
  coins: {
    rob: 18500000,
    emami: 52000000,
    robBubble: 25.5,
    emamiBubble: 18.2,
  },
  metals: {
    gold24Std: 5970000,
    silverGram: 85000,
    copperKg: 450000,
  },
};

export const generateMockChartData = (): ChartDataPoint[] => {
  const data: ChartDataPoint[] = [];
  for (let year = 1393; year <= 1403; year++) {
    for (let i = 1; i <= 2; i++) {
      data.push({
        date: `${year}`,
        gold: 1800 + (year - 1393) * 100 + Math.random() * 200,
        silverRatio: 85 + Math.random() * 15 - (year % 2 === 0 ? 5 : -5),
        copperRatio: 400 + Math.random() * 50 + (year - 1393) * 10,
        silverCopperRatio: 0, 
      });
    }
  }
  // Calculate ratios after generation
  return data.map(d => ({
      ...d,
      silverCopperRatio: d.silverRatio && d.copperRatio ? d.silverRatio / d.copperRatio : 0
  }));
};

export const getApiUrl = () => localStorage.getItem("PYTHON_API_URL");

export const saveApiUrl = (url: string) => {
  let cleanUrl = url.trim().replace(/\/$/, "");
  if (!/^https?:\/\//i.test(cleanUrl)) {
    if (cleanUrl.includes("localhost") || cleanUrl.includes("127.0.0.1")) {
      cleanUrl = `http://${cleanUrl}`;
    } else {
      cleanUrl = `https://${cleanUrl}`;
    }
  }
  localStorage.setItem("PYTHON_API_URL", cleanUrl);
};

export const fetchMarketData = async (): Promise<MarketData> => {
  const url = getApiUrl();
  if (!url) return MOCK_MARKET_DATA;

  try {
    const endpoint = `${url}/api/market-data`;
    const finalUrl = new URL(endpoint);
    finalUrl.searchParams.append("_t", Date.now().toString());

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(finalUrl.toString(), {
      method: "GET",
      headers: {
        "ngrok-skip-browser-warning": "true",
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    
    // Fallback if userInputs are missing in API response
    if (!json.userInputs) {
        // Just return the market data structure part
        return json;
    }
    return json;
  } catch (error) {
    console.warn("Backend unavailable, switching to mock data.");
    return MOCK_MARKET_DATA;
  }
};

export const fetchChartData = async (): Promise<ChartDataPoint[]> => {
  const url = getApiUrl();
  if (!url) return generateMockChartData();

  try {
    const endpoint = `${url}/api/chart-data`;
    const finalUrl = new URL(endpoint);
    finalUrl.searchParams.append("_t", Date.now().toString());

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(finalUrl.toString(), {
      method: "GET",
      headers: {
        "ngrok-skip-browser-warning": "true",
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn("Chart backend unavailable, switching to mock data.");
    return generateMockChartData();
  }
};
