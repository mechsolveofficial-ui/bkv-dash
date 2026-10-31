export interface Currencies {
  derham: number;
  dinar: number;
  dollarStd: number;
  tether: number;
  tetherBubble: number;
}

export interface Gold {
  ounce: number;
  gram18: number;
  mazaneh: number;
  mazanehBubble: number;
}

export interface Coins {
  rob: number;
  emami: number;
  robBubble: number;
  emamiBubble: number;
}

export interface Metals {
  gold24Std: number;
  silverGram: number;
  copperKg: number;
}

export interface MarketData {
  currencies: Currencies;
  gold: Gold;
  coins: Coins;
  metals: Metals;
}

export interface ChartDataPoint {
  date: string;
  gold: number;
  silverRatio?: number;
  copperRatio?: number;
  silverCopperRatio?: number;
  [key: string]: any;
}

export interface UserInputs {
  gold24Bourse: number;
  silverBourse: number;
  copperBourse: number;
}

export interface ImportedData extends Partial<MarketData> {
  marketData?: MarketData;
  chartData?: ChartDataPoint[];
  currencies?: Currencies;
  gold?: Gold;
  coins?: Coins;
  metals?: Metals;
  meta?: {
    generated_at_utc?: string;
    source?: string;
    status?: string;
  };
}
