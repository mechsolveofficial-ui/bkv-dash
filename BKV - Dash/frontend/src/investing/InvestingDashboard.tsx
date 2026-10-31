import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Activity, 
  ChartColumn, 
  CircleAlert, 
  Coins, 
  DollarSign, 
  Gem, 
  Layers, 
  RefreshCw, 
  Save, 
  Settings, 
  TrendingUp,
  Database,
  ExternalLink,
  X
} from 'lucide-react';

import { MarketData, ChartDataPoint, ImportedData } from './types';
import { fetchAllInvestingData, getApiUrl, saveApiUrl, MOCK_MARKET_DATA } from './services/api';
import { getTetherBubbleColor, getTetherBubbleText } from './utils/format';

import Card from './components/Card';
import StatCard from './components/StatCard';
import Gauge from './components/Gauge';
import ChartComponent from './components/ChartComponent';
import FileUploader from './components/FileUploader';

// تابع نمایش زمان به وقت تهران
const formatTehranTime = (iso: string): string => {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export const InvestingDashboard: React.FC = () => {
  const [marketData, setMarketData] = useState<MarketData | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiUrl, setApiUrl] = useState("");
  const [dataSource, setDataSource] = useState<'auto' | 'api' | 'file'>('auto');
  const [lastUpdateIso, setLastUpdateIso] = useState<string | null>(null);


  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchAllInvestingData();
      setMarketData(res.marketData);
      setChartData(res.chartData);
      if (res.generatedAt) {
        setLastUpdateIso(res.generatedAt);
      }
      setDataSource(getApiUrl() ? 'api' : 'auto');
    } catch (err: any) {
      console.warn("Error loading investing data:", err);
      setError("خطا در بارگذاری داده‌ها. از داده‌های پشتیبان استفاده شد.");
      if (!marketData) {
        setMarketData(MOCK_MARKET_DATA);
      }
    } finally {
      setIsLoading(false);
    }
  }, [marketData]);

  useEffect(() => {
    const savedUrl = getApiUrl();
    if (savedUrl) setApiUrl(savedUrl);
    loadData();

    // همگام با پایپ‌لاین: بروزرسانی خودکار هر ۵ دقیقه
    const timer = setInterval(() => {
      if (dataSource !== 'file') {
        loadData();
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [loadData, dataSource]);

  const handleSaveSettings = () => {
    saveApiUrl(apiUrl);
    setDataSource(apiUrl ? 'api' : 'auto');
    setShowSettings(false);
    loadData();
  };

  const handleFileLoad = (data: ImportedData) => {
    let parsedMarketData: MarketData | null = null;
    let parsedChartData: ChartDataPoint[] = [];

    if (data.marketData) {
      parsedMarketData = data.marketData;
    } else if (data.currencies && data.gold && data.coins && data.metals) {
      parsedMarketData = {
        currencies: data.currencies,
        gold: data.gold,
        coins: data.coins,
        metals: data.metals
      };
    }

    if (data.chartData) {
      parsedChartData = data.chartData;
    }

    if (parsedMarketData) {
      setMarketData(parsedMarketData);
      setChartData(parsedChartData);
      setDataSource('file');
      if (data.meta?.generated_at_utc) {
        setLastUpdateIso(data.meta.generated_at_utc);
      } else {
        setLastUpdateIso(null);
      }
      setShowSettings(false);
      setError(null);
    } else {
      setError("فرمت فایل نامعتبر است. ساختار market_data.json یافت نشد.");
    }
  };

  const processedChartData = useMemo(() => {
    return chartData.map((point) => {
      const scRatio = point.silverCopperRatio;
      let calculatedRatio = 0;
      if (scRatio) {
        calculatedRatio = scRatio;
      } else if (point.silverRatio && point.copperRatio) {
        calculatedRatio = point.silverRatio / point.copperRatio;
      }
      return {
        ...point,
        silverCopperRatio: calculatedRatio
      };
    });
  }, [chartData]);

  // محاسبات سیگنال‌ها و نسبت‌ها
  const coinGoldRatio = marketData && marketData.gold.gram18 > 0 
    ? marketData.coins.emami / marketData.gold.gram18 
    : 0;
  
  let coinRatioStatus = "خنثی";
  let coinRatioColor = "text-slate-400";
  if (coinGoldRatio > 0) {
    if (coinGoldRatio <= 9.5) {
      coinRatioStatus = "خرید سکه";
      coinRatioColor = "text-emerald-400";
    } else if (coinGoldRatio >= 11.5) {
      coinRatioStatus = "فروش سکه";
      coinRatioColor = "text-rose-400";
    }
  }

  const robBubbleBuyLimit = 25;
  const emamiBubbleBuyLimit = 5;
  const robDiff = marketData ? marketData.coins.robBubble - robBubbleBuyLimit : 999;
  const emamiDiff = marketData ? marketData.coins.emamiBubble - emamiBubbleBuyLimit : 999;
  
  let bestBuyOption = "";
  if (marketData) {
    bestBuyOption = robDiff < emamiDiff ? "ربع سکه (فیزیکی)" : "تمام سکه (بورس کالا)";
  }

  return (
    <div className="w-full text-slate-200 pb-16 flex flex-col gap-5">
      
      {/* ساب‌هدر اختصاصی داشبورد سرمایه‌گذاری */}
      <div className="flex flex-row justify-between items-center bg-[#0d1117] border border-[#1f2937] px-4 py-2.5 rounded-xl gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500/20 border border-amber-500/40 p-2 rounded-lg text-amber-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>تحلیل جامع بازار سرمایه‌گذاری</span>
              <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded font-mono">
                INVESTING
              </span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>ارز، طلا، سکه، فلزات گرانبها و نسبت‌های تاریخی</span>
              {dataSource === 'file' && (
                <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded border border-blue-500/20 flex items-center gap-1 font-mono">
                  <Database className="w-3 h-3" />
                  داده دستی / فایل
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastUpdateIso && (
            <div className="text-xs text-emerald-400 font-medium bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-500/20">
              بروزرسانی داده: {formatTehranTime(lastUpdateIso)}
            </div>
          )}

          <button 
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-1.5 p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 text-slate-300 hover:text-white transition-all text-xs"
            title="تنظیمات منبع داده و آپلود JSON"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">تنظیمات داده</span>
          </button>

          <button 
            onClick={loadData} 
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition-all text-xs font-medium disabled:opacity-50"
            title="بروزرسانی مجدد اطلاعات"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>بروزرسانی</span>
          </button>
        </div>
      </div>

      {/* پیام خطا در صورت وجود */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 p-3 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CircleAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* محتوای اصلی داشبورد */}
      {marketData && (
        <div className="space-y-6">
          
          {/* ۱. ارزها */}
          <Card title="بازار ارزها" icon={<DollarSign className="w-5 h-5" />}>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              <StatCard label="درهم امارات" value={marketData.currencies.derham} unit="تومان" />
              <StatCard label="دینار عراق (۱۰۰۰)" value={marketData.currencies.dinar} unit="تومان" />
              <StatCard label="دلار استاندارد (درهم×۳.۶۷)" value={marketData.currencies.dollarStd} unit="تومان" />
              <StatCard label="دلار بازار آزاد / تتر" value={marketData.currencies.tether} unit="تومان" />
              <div className="col-span-2 lg:col-span-1 p-4 rounded-xl border flex flex-col items-center justify-center text-center relative overflow-hidden transition-all bg-gradient-to-br from-amber-500/10 to-amber-900/15 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.08)]">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1.5">سیگنال حباب دلار</span>
                <span className={`font-extrabold text-lg ${getTetherBubbleColor(marketData.currencies.tetherBubble)}`}>
                  {getTetherBubbleText(marketData.currencies.tetherBubble)}
                </span>
                <div className="mt-2 px-2.5 py-0.5 bg-black/40 rounded text-xs font-mono text-slate-300 border border-white/5" dir="ltr">
                  حباب: {marketData.currencies.tetherBubble === 0 ? "-" : `${marketData.currencies.tetherBubble.toFixed(2)}%`}
                </div>
              </div>
            </div>
          </Card>

          {/* ۲. طلا */}
          <Card title="بازار طلا و مظنه" icon={<Gem className="w-5 h-5" />}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
              <StatCard label="انس جهانی طلا" value={marketData.gold.ounce} unit="دلار" centered />
              <StatCard label="طلای ۱۸ عیار" value={marketData.gold.gram18} unit="تومان" centered />
              <StatCard label="مظنه آبشده (مثقال)" value={marketData.gold.mazaneh} unit="تومان" centered />
              
              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 bg-gradient-to-br from-amber-500/10 to-amber-900/15 border border-amber-500/30">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-slate-800 pl-2">
                  <span className="text-slate-400 text-xs font-medium mb-1.5">حباب‌سنج مظنه</span>
                  <span className="text-xl font-bold text-white mb-1.5 font-mono" dir="ltr">
                    {marketData.gold.mazanehBubble === 0 ? "-" : `${marketData.gold.mazanehBubble.toFixed(2)}%`}
                  </span>
                  <div className={`text-[11px] font-bold px-2.5 py-1 rounded bg-black/40 ${
                    marketData.gold.mazanehBubble > 2 ? "text-rose-400" :
                    marketData.gold.mazanehBubble <= -2 ? "text-emerald-400" : "text-slate-300"
                  }`}>
                    {marketData.gold.mazanehBubble === 0 ? "-" : 
                     marketData.gold.mazanehBubble > 2 ? "فروش شدید" : 
                     marketData.gold.mazanehBubble <= -2 ? "فرصت خرید" : "محدوده نوسان"}
                  </div>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center">
                  <Gauge value={marketData.gold.mazanehBubble} min={-5} max={5} lowThreshold={-2} highThreshold={2} />
                </div>
              </div>
            </div>
          </Card>

          {/* ۳. سکه */}
          <Card title="بازار سکه" icon={<Coins className="w-5 h-5" />}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <StatCard label="ربع سکه بهار آزادی" value={marketData.coins.rob} unit="تومان" centered />
              <StatCard label="سکه تمام طرح جدید (امامی)" value={marketData.coins.emami} unit="تومان" centered />
              
              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 bg-gradient-to-br from-amber-500/10 to-amber-900/15 border border-amber-500/30">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-slate-800 pl-2">
                  <span className="text-slate-400 text-xs font-medium mb-1">حباب ربع سکه</span>
                  <span className="text-xl font-bold text-white font-mono" dir="ltr">
                    {marketData.coins.robBubble === 0 ? "-" : `${marketData.coins.robBubble.toFixed(1)}%`}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 font-mono">حد خرید: ۲۵٪</span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center">
                  <Gauge value={marketData.coins.robBubble} min={0} max={100} lowThreshold={25} highThreshold={80} />
                </div>
              </div>

              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 bg-gradient-to-br from-amber-500/10 to-amber-900/15 border border-amber-500/30">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-slate-800 pl-2">
                  <span className="text-slate-400 text-xs font-medium mb-1">حباب سکه تمام</span>
                  <span className="text-xl font-bold text-white font-mono" dir="ltr">
                    {marketData.coins.emamiBubble === 0 ? "-" : `${marketData.coins.emamiBubble.toFixed(1)}%`}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 font-mono">حد خرید: ۵٪</span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center">
                  <Gauge value={marketData.coins.emamiBubble} min={0} max={50} lowThreshold={5} highThreshold={35} />
                </div>
              </div>
            </div>
          </Card>

          {/* ۴. نسبت‌های ترکیبی */}
          <Card title="نسبت‌های ترکیبی (ورود به معامله)" icon={<Activity className="w-5 h-5" />}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="flex flex-row items-stretch bg-slate-900/40 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-slate-800 pl-2 z-10">
                  <span className="text-slate-400 text-xs font-bold uppercase mb-1.5">نسبت سکه به طلا</span>
                  <span className="text-2xl font-black text-slate-100 font-mono tracking-tight mb-1.5">
                    {coinGoldRatio === 0 ? "-" : coinGoldRatio.toFixed(2)}
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded border border-slate-700 bg-slate-800 ${coinRatioColor}`}>
                    {coinRatioStatus}
                  </span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center z-10">
                  <Gauge value={coinGoldRatio} min={8} max={13} lowThreshold={9.5} highThreshold={11.5} />
                </div>
              </div>

              <div className="flex flex-row items-stretch bg-slate-900/40 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-slate-800 pl-2 z-10">
                  <span className="text-slate-400 text-xs font-bold uppercase mb-1.5">وضعیت حباب مظنه</span>
                  <span className="text-2xl font-bold text-white mb-1.5 font-mono" dir="ltr">
                    {marketData.gold.mazanehBubble === 0 ? "-" : `${marketData.gold.mazanehBubble.toFixed(2)}%`}
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded border border-slate-700 bg-slate-800 ${marketData.gold.mazanehBubble <= -2 ? "text-emerald-400" : "text-slate-300"}`}>
                    {marketData.gold.mazanehBubble === 0 ? "-" : marketData.gold.mazanehBubble <= -2 ? "سیگنال خرید" : "عادی"}
                  </span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center z-10">
                  <Gauge value={marketData.gold.mazanehBubble} min={-5} max={5} lowThreshold={-2} highThreshold={2} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-500/10 to-amber-900/15 border border-amber-500/30 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-amber-400 text-xs font-bold uppercase mb-1 text-center">بهترین گزینه خرید</span>
                <div className="text-center flex-1 flex flex-col justify-center">
                  <div className="text-xl font-bold text-white my-1">{bestBuyOption || "-"}</div>
                  <div className="text-[11px] text-amber-200/60">بر اساس انحراف کمتر از حد خرید حباب</div>
                  <div className="mt-3 relative h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                    <div className="absolute inset-0 flex">
                      <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: robDiff < emamiDiff ? "75%" : "25%" }}></div>
                      <div className="h-full bg-indigo-500 flex-1"></div>
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-mono">
                    <span>ربع ({marketData.coins.robBubble === 0 ? "-" : marketData.coins.robBubble.toFixed(0)}%)</span>
                    <span>تمام ({marketData.coins.emamiBubble === 0 ? "-" : marketData.coins.emamiBubble.toFixed(0)}%)</span>
                  </div>
                </div>
              </div>

            </div>
          </Card>

          {/* ۵. استاندارد فلزات گرانبها */}
          <Card title="استاندارد فلزات گرانبها" icon={<Layers className="w-5 h-5" />}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <StatCard label="طلای ۱۸ عیار (750)" value={marketData.gold.gram18} unit="تومان" />
              <StatCard 
                label="طلای ۲۴ عیار استاندارد (995)" 
                value={marketData.metals.gold24Std} 
                unit="تومان" 
                highlight 
                subValue={<span className="text-[11px] text-amber-400/90 font-medium">مبنای ارزش‌گذاری بورس کالا</span>} 
              />
              <StatCard label="نقره جهانی بر حسب گرم" value={marketData.metals.silverGram} unit="تومان" />
              <StatCard label="مس جهانی بر حسب کیلوگرم" value={marketData.metals.copperKg} unit="تومان" />
            </div>
          </Card>


          {/* ۶. نمودارهای نسبت (Ratio) */}
          <Card title="نمودارهای نسبت (Ratio) — تاریخچه ۱۰ ساله" icon={<ChartColumn className="w-5 h-5" />}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <ChartComponent 
                data={processedChartData} 
                dataKey="copperRatio" 
                title="Copper / Gold Ratio" 
                color="#f97316" 
              />
              <ChartComponent 
                data={processedChartData} 
                dataKey="silverRatio" 
                title="Silver / Gold Ratio" 
                color="#a855f7" 
              />
              <ChartComponent 
                data={processedChartData} 
                dataKey="silverCopperRatio" 
                title="Silver / Copper Ratio" 
                color="#f43f5e" 
              />
            </div>
          </Card>
        </div>
      )}

      {/* مدال تنظیمات داده و آپلود JSON */}
      {showSettings && (
        <div 
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowSettings(false)}
        >
          <div 
            className="bg-[#0d1117] border border-amber-500/30 p-6 rounded-2xl w-full max-w-md shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
              <Settings className="w-5 h-5 text-amber-400" />
              تنظیمات دیتای داشبورد سرمایه‌گذاری
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2">اتصال به API سفارشی (اختیاری)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    dir="ltr" 
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 font-mono text-xs text-white focus:border-amber-500 focus:outline-none"
                    value={apiUrl}
                    placeholder="https://... یا خالی برای اتصال خودکار"
                    onChange={(e) => setApiUrl(e.target.value)}
                  />
                  <button 
                    onClick={handleSaveSettings} 
                    className="bg-amber-600 hover:bg-amber-500 px-3.5 rounded-xl text-white transition-colors"
                  >
                    <Save className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  به‌صورت پیش‌فرض، داده‌ها مستقیماً از خروجی گیت‌هاب اکشنز (برنچ data) دریافت می‌شوند.
                </p>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink-0 mx-3 text-slate-500 text-xs">یا بارگذاری آفلاین</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              <div>
                <FileUploader onFileLoaded={handleFileLoad} />
                
                <a 
                  href="https://colab.research.google.com/drive/17MisKcCAmXWvCpXpy3v-6l_9ue8eMh2i?usp=sharing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-dashed border-indigo-500/30 text-indigo-300 hover:text-indigo-200 transition-all text-xs font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  مشاهده نوت‌بوک گوگل کولب
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default InvestingDashboard;
