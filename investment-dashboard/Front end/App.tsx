import React, { useState, useEffect, useMemo } from 'react';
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
  ExternalLink
} from 'lucide-react';

import { MarketData, ChartDataPoint, ImportedData } from './types';
import { fetchMarketData, fetchChartData, getApiUrl, saveApiUrl } from './services/api';
import { getTetherBubbleColor, getTetherBubbleText } from './utils/format';

import Card from './components/Card';
import StatCard from './components/StatCard';
import Gauge from './components/Gauge';
import ChartComponent from './components/ChartComponent';
import FileUploader from './components/FileUploader';

const App = () => {
  const [marketData, setMarketData] = useState<MarketData | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiUrl, setApiUrl] = useState("");
  const [dataSource, setDataSource] = useState<'api' | 'file'>('api');
  

  useEffect(() => {
    const savedUrl = getApiUrl();
    if (savedUrl) {
      setApiUrl(savedUrl);
      loadData();
    } else {
      setShowSettings(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = () => {
    if (apiUrl) {
      saveApiUrl(apiUrl);
      setDataSource('api');
      setShowSettings(false);
      loadData();
    }
  };

  const handleFileLoad = (data: ImportedData) => {
    // Determine structure (flattened or nested)
    let parsedMarketData: MarketData | null = null;
    let parsedChartData: ChartDataPoint[] = [];

    // Check if it has the nested structure
    if (data.marketData) {
      parsedMarketData = data.marketData;
    } else if (data.currencies && data.gold && data.coins && data.metals) {
      // It has the flattened structure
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
      setShowSettings(false);
      setError(null);
    } else {
      setError("فرمت فایل نامعتبر است. اطلاعات مارکت یافت نشد.");
    }
  };

  const loadData = async () => {
    // If we are in file mode, we don't fetch from API unless user explicitly saved a URL recently
    if (dataSource === 'file' && !getApiUrl()) {
        return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [m, c] = await Promise.all([fetchMarketData(), fetchChartData()]);
      setMarketData(m);
      setChartData(c);
      setDataSource('api');
    } catch (err) {
      console.warn("Data load issue:", err);
      // Only show settings if we have absolutely no data to show
      if (!marketData) setShowSettings(true);
    } finally {
      setIsLoading(false);
    }
  };

  const processedChartData = useMemo(() => {
    return chartData.map((point) => {
      // Logic from original code: prioritize backend provided ratio, else calc on fly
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

  // Loading State
  if (!marketData && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-amber-400 relative">
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-0"></div>
        <div className="z-10 flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-amber-500" />
            </div>
          </div>
          <span className="text-xl font-medium tracking-wide">در حال بارگذاری اطلاعات بازار...</span>
        </div>
      </div>
    );
  }

  // Initial Empty State / First Load with no URL
  if (showSettings && !marketData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-amber-600/20 rounded-full blur-[100px]"></div>
        <div className="bg-slate-900/80 backdrop-blur-xl p-8 rounded-3xl border border-white/10 shadow-2xl max-w-md w-full relative z-10">
          <div className="flex flex-col items-center mb-6">
            <div className="p-4 bg-amber-500/10 rounded-full mb-4 ring-1 ring-amber-500/30">
              <Settings className="w-8 h-8 text-amber-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">اتصال به داده‌ها</h2>
            <p className="text-slate-400 text-sm mt-2 text-center leading-relaxed">
              لطفاً آدرس API را وارد کنید یا فایل داده‌های JSON را بارگذاری نمایید.
            </p>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">آدرس سرور (API)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://xxxx.ngrok-free.app"
                  className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-left font-mono text-sm text-white focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none transition-all placeholder:text-slate-600"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                />
                <button
                  onClick={handleSaveSettings}
                  disabled={!apiUrl}
                  className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 rounded-xl transition-colors"
                >
                  <Save className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-white/10"></div>
              <span className="flex-shrink-0 mx-4 text-slate-500 text-xs font-medium">یا بارگذاری فایل</span>
              <div className="flex-grow border-t border-white/10"></div>
            </div>

            <div>
              <FileUploader onFileLoaded={handleFileLoad} />
              
              <a 
                href="https://colab.research.google.com/drive/17MisKcCAmXWvCpXpy3v-6l_9ue8eMh2i?usp=sharing" 
                target="_blank" 
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-dashed border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 hover:text-indigo-200 transition-all text-xs font-medium"
              >
                <ExternalLink className="w-4 h-4" />
                دریافت فایل JSON از گوگل کولب
              </a>
            </div>
            
            {error && (
              <div className="text-rose-400 text-sm text-center bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Calculations
  const coinGoldRatio = marketData && marketData.gold.gram18 > 0 
    ? marketData.coins.emami / marketData.gold.gram18 
    : 0;
  
  let coinRatioStatus = "خنثی";
  let coinRatioColor = "text-slate-400";
  if (coinGoldRatio <= 9.5) {
    coinRatioStatus = "خرید سکه";
    coinRatioColor = "text-emerald-400";
  } else if (coinGoldRatio >= 11.5) {
    coinRatioStatus = "فروش سکه";
    coinRatioColor = "text-rose-400";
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
    <div className="min-h-screen text-slate-200 pb-20 relative font-['Vazirmatn']">
      
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-800 p-6 rounded-2xl border border-white/10 w-full max-w-md shadow-2xl relative">
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-white"
            >
              ✕
            </button>
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Settings className="w-5 h-5 text-amber-400" />
              تنظیمات داده
            </h3>
            
            <div className="space-y-6">
               <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">اتصال به API</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    dir="ltr" 
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 font-mono text-sm text-white focus:border-amber-500 focus:outline-none"
                    value={apiUrl}
                    placeholder="https://..."
                    onChange={(e) => setApiUrl(e.target.value)}
                  />
                  <button 
                    onClick={handleSaveSettings} 
                    className="bg-amber-600 hover:bg-amber-500 px-4 rounded-xl text-white transition-colors"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                </div>
               </div>

               <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-white/10"></div>
                  <span className="flex-shrink-0 mx-3 text-slate-500 text-xs">یا</span>
                  <div className="flex-grow border-t border-white/10"></div>
               </div>

               <div>
                 <label className="block text-xs font-bold text-slate-500 mb-2">حالت آفلاین (JSON)</label>
                 <FileUploader onFileLoaded={handleFileLoad} />
                 
                 <a 
                   href="https://colab.research.google.com/drive/17MisKcCAmXWvCpXpy3v-6l_9ue8eMh2i?usp=sharing" 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="mt-3 flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-dashed border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 hover:text-indigo-200 transition-all text-xs font-medium"
                 >
                   <ExternalLink className="w-4 h-4" />
                   دریافت فایل JSON از گوگل کولب
                 </a>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-950/70 backdrop-blur-xl border-b border-white/5 shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-orange-600 p-3 rounded-xl shadow-lg shadow-orange-500/20">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-100">داشبورد سرمایه‌گذاری</h1>
              <div className="flex items-center gap-2">
                <p className="text-xs text-slate-500 font-mono hidden md:block">REAL-TIME MARKET ANALYSIS</p>
                {dataSource === 'file' && (
                  <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded border border-blue-500/20 flex items-center gap-1">
                    <Database className="w-3 h-3" />
                    Offline View
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowSettings(true)} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-slate-400 hover:text-white transition-all">
              <Settings className="w-6 h-6" />
            </button>
            <button 
              onClick={loadData} 
              disabled={isLoading || (dataSource === 'file' && !getApiUrl())} 
              className={`flex items-center gap-2 px-5 py-2 rounded-xl transition-all border
                ${dataSource === 'file' && !getApiUrl() 
                  ? "bg-slate-800/50 text-slate-500 border-slate-700 cursor-not-allowed" 
                  : "bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-amber-500/20"
                }
              `}
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
              <span className="hidden md:inline font-medium text-base">بروزرسانی</span>
            </button>
          </div>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="mx-4 mt-4 bg-rose-500/10 border border-rose-500/20 text-rose-200 p-4 rounded-xl text-center text-base flex items-center justify-center gap-2 backdrop-blur-sm">
          <CircleAlert className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Main Content */}
      {marketData && (
        <main className="container mx-auto p-4 md:p-6 space-y-8 mt-2">
          
          {/* Currencies */}
          <Card title="بازار ارزها" icon={<DollarSign className="w-6 h-6" />}>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard label="درهم امارات" value={marketData.currencies.derham} unit="تومان" />
              <StatCard label="دینار عراق" value={marketData.currencies.dinar} unit="تومان" />
              <StatCard label="دلار (استاندارد)" value={marketData.currencies.dollarStd} unit="تومان" />
              <StatCard label="دلار الان" value={marketData.currencies.tether} unit="تومان" />
              <div className="col-span-2 lg:col-span-1 p-5 rounded-xl border flex flex-col items-center justify-center text-center relative overflow-hidden transition-all bg-gradient-to-br from-amber-500/10 to-amber-900/10 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                <span className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-2">سیگنال دلار</span>
                <span className={`font-black text-xl ${getTetherBubbleColor(marketData.currencies.tetherBubble).replace('yellow', 'amber')}`}>
                  {getTetherBubbleText(marketData.currencies.tetherBubble)}
                </span>
                <div className="mt-3 px-3 py-1 bg-black/20 rounded-lg text-sm font-mono text-slate-300 border border-white/5">
                  Bub: {marketData.currencies.tetherBubble === 0 ? "-" : `${marketData.currencies.tetherBubble.toFixed(2)}%`}
                </div>
              </div>
            </div>
          </Card>

          {/* Gold */}
          <Card title="طلا" icon={<Gem className="w-6 h-6" />}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              <StatCard label="انس جهانی" value={marketData.gold.ounce} unit="دلار" centered />
              <StatCard label="طلای ۱۸ عیار" value={marketData.gold.gram18} unit="تومان" centered />
              <StatCard label="مظنه بازار" value={marketData.gold.mazaneh} unit="تومان" centered />
              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 group bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-white/5 pl-2">
                  <span className="text-slate-400 text-sm font-medium tracking-wide mb-2">حباب سنج مظنه</span>
                  <span className="text-2xl font-bold text-white mb-2">
                    {marketData.gold.mazanehBubble === 0 ? "-" : `${marketData.gold.mazanehBubble.toFixed(2)}%`}
                  </span>
                  <div className={`text-xs font-bold px-3 py-1.5 rounded bg-black/20 ${
                    marketData.gold.mazanehBubble > 2 ? "text-rose-400" :
                    marketData.gold.mazanehBubble <= -2 ? "text-emerald-400" : "text-slate-400"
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

          {/* Coins */}
          <Card title="سکه" icon={<Coins className="w-6 h-6" />}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="ربع سکه" value={marketData.coins.rob} unit="تومان" centered />
              <StatCard label="سکه امامی" value={marketData.coins.emami} unit="تومان" centered />
              
              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-white/5 pl-2">
                  <span className="text-slate-400 text-sm font-medium mb-1">حباب ربع سکه</span>
                  <span className="text-2xl font-bold text-white">
                    {marketData.coins.robBubble === 0 ? "-" : `${marketData.coins.robBubble.toFixed(1)}%`}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">حد خرید: 25%</span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center">
                  <Gauge value={marketData.coins.robBubble} min={0} max={100} lowThreshold={25} highThreshold={80} />
                </div>
              </div>

              <div className="flex flex-row items-stretch p-3 rounded-xl transition-all duration-300 bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-white/5 pl-2">
                  <span className="text-slate-400 text-sm font-medium mb-1">حباب سکه تمام</span>
                  <span className="text-2xl font-bold text-white">
                    {marketData.coins.emamiBubble === 0 ? "-" : `${marketData.coins.emamiBubble.toFixed(1)}%`}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">حد خرید: 5%</span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center">
                  <Gauge value={marketData.coins.emamiBubble} min={0} max={50} lowThreshold={5} highThreshold={35} />
                </div>
              </div>
            </div>
          </Card>

          {/* Ratios */}
          <Card title="نسبت های ترکیبی (ورود به معامله)" icon={<Activity className="w-6 h-6" />}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="flex flex-row items-stretch bg-slate-900/40 p-3 rounded-2xl border border-white/5 relative overflow-hidden">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-white/5 pl-2 z-10">
                  <span className="text-slate-400 text-sm font-bold uppercase mb-2">نسبت سکه به طلا</span>
                  <span className="text-3xl font-black text-slate-100 font-mono tracking-tighter mb-2">
                    {coinGoldRatio === 0 ? "-" : coinGoldRatio.toFixed(2)}
                  </span>
                  <span className={`text-xs font-bold px-3 py-1 rounded border border-white/5 bg-slate-800 ${coinRatioColor}`}>
                    {coinRatioStatus}
                  </span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center z-10">
                  <Gauge value={coinGoldRatio} min={8} max={13} lowThreshold={9.5} highThreshold={11.5} />
                </div>
                <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-500/10 rounded-full blur-xl z-0"></div>
              </div>

              <div className="flex flex-row items-stretch bg-slate-900/40 p-3 rounded-2xl border border-white/5 relative overflow-hidden">
                <div className="flex-1 flex flex-col justify-center items-center text-center border-l border-white/5 pl-2 z-10">
                  <span className="text-slate-400 text-sm font-bold uppercase mb-2">وضعیت حباب مظنه</span>
                  <span className="text-3xl font-bold text-white mb-2">
                    {marketData.gold.mazanehBubble === 0 ? "-" : `${marketData.gold.mazanehBubble.toFixed(2)}%`}
                  </span>
                  <span className={`text-xs font-bold px-3 py-1 rounded border border-white/5 bg-slate-800 ${marketData.gold.mazanehBubble <= -2 ? "text-emerald-400" : "text-slate-400"}`}>
                    {marketData.gold.mazanehBubble === 0 ? "-" : marketData.gold.mazanehBubble <= -2 ? "سیگنال خرید" : "عادی"}
                  </span>
                </div>
                <div className="w-20 ml-2 flex items-center justify-center z-10">
                  <Gauge value={marketData.gold.mazanehBubble} min={-5} max={5} lowThreshold={-2} highThreshold={2} />
                </div>
                <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl z-0"></div>
              </div>

              <div className="bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 p-5 rounded-2xl flex flex-col justify-between shadow-[0_0_15px_rgba(245,158,11,0.05)]">
                <span className="text-amber-500/80 text-sm font-bold uppercase mb-2 text-center">بهترین گزینه خرید</span>
                <div className="text-center flex-1 flex flex-col justify-center">
                  <div className="text-2xl font-bold text-white my-2">{bestBuyOption || "-"}</div>
                  <div className="text-xs text-amber-200/60 uppercase tracking-widest">بر اساس حباب کمتر</div>
                  <div className="mt-5 relative h-2 bg-slate-800 rounded-full overflow-hidden ring-1 ring-white/10">
                    <div className="absolute inset-0 flex">
                      <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: robDiff < emamiDiff ? "75%" : "25%" }}></div>
                      <div className="h-full bg-indigo-500 flex-1"></div>
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 mt-2 font-mono">
                    <span>ربع ({marketData.coins.robBubble === 0 ? "-" : marketData.coins.robBubble.toFixed(0)}%)</span>
                    <span>تمام ({marketData.coins.emamiBubble === 0 ? "-" : marketData.coins.emamiBubble.toFixed(0)}%)</span>
                  </div>
                </div>
              </div>

            </div>
          </Card>

          {/* Metals Standard */}
          <Card title="استاندارد فلزات گرانبها" icon={<Layers className="w-6 h-6" />}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="طلای ۱۸ عیار (750)" value={marketData.gold.gram18} unit="تومان" />
              <StatCard label="طلای ۲۴ عیار (995)" value={marketData.metals.gold24Std} unit="تومان" highlight subValue={<span className="text-xs text-amber-500/80">مبنای بورس کالا</span>} />
              <StatCard label="نقره (گرم)" value={marketData.metals.silverGram} unit="تومان" />
              <StatCard label="مس (کیلوگرم)" value={marketData.metals.copperKg} unit="تومان" />
            </div>
          </Card>

          {/* Charts */}
          <Card title="نمودارهای نسبت (Ratio)" icon={<ChartColumn className="w-6 h-6" />}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                color="#9f1239" 
              />
            </div>
          </Card>

        </main>
      )}
    </div>
  );
};

export default App;