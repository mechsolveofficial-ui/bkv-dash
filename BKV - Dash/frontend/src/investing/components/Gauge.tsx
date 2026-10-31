import React from 'react';

interface GaugeProps {
  value: number;
  min: number;
  max: number;
  lowThreshold: number;
  highThreshold: number;
}

const Gauge: React.FC<GaugeProps> = ({ value, min, max, lowThreshold, highThreshold }) => {
  const getPercentage = (val: number) => {
    return ((Math.min(Math.max(val, min), max) - min) / (max - min)) * 100;
  };

  const lowPercent = getPercentage(lowThreshold);
  const highPercent = getPercentage(highThreshold);
  const valuePercent = getPercentage(value);

  const formatLabel = (val: number) => (val > 0 ? `+${val}` : `${val}`);

  let indicatorClass = "bg-amber-400 border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.8)]";
  if (value < lowThreshold) {
    indicatorClass = "bg-emerald-500 border-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.8)]";
  } else if (value > highThreshold) {
    indicatorClass = "bg-rose-500 border-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.8)]";
  }

  return (
    <div className="h-60 w-full relative flex flex-col justify-between py-1 select-none">
      <div className="w-full text-right text-xs font-bold text-slate-400 border-b border-white/5 pb-0.5 dir-ltr font-mono">
        {formatLabel(max)}
      </div>
      <div className="relative flex-1 w-full my-1">
        {/* Background Track */}
        <div className="absolute left-[30%] top-0 bottom-0 w-0.5 bg-slate-700/80 rounded-full"></div>
        
        {/* Safe/Normal Range Bar */}
        <div 
          className="absolute left-[30%] transform -translate-x-1/2 w-4 bg-slate-600/40 border border-slate-500/60 rounded-sm backdrop-blur-sm z-10 transition-all duration-500"
          style={{ bottom: `${lowPercent}%`, height: `${Math.max(highPercent - lowPercent, 0)}%` }}
        ></div>

        {/* High Threshold Marker */}
        <div className="absolute w-full flex items-center z-0" style={{ bottom: `${highPercent}%`, transform: "translateY(50%)" }}>
          <div className="w-[30%] border-t border-slate-500/40"></div>
          <span className="flex-1 pl-1 text-[10px] font-mono text-slate-500 text-left dir-ltr">
            {formatLabel(highThreshold)}
          </span>
        </div>

        {/* Low Threshold Marker */}
        <div className="absolute w-full flex items-center z-0" style={{ bottom: `${lowPercent}%`, transform: "translateY(50%)" }}>
          <div className="w-[30%] border-t border-slate-500/40"></div>
          <span className="flex-1 pl-1 text-[10px] font-mono text-slate-500 text-left dir-ltr">
            {formatLabel(lowThreshold)}
          </span>
        </div>

        {/* Value Indicator Dot */}
        <div 
          className={`absolute left-[30%] transform -translate-x-1/2 translate-y-1/2 w-2.5 h-2.5 rounded-full border-[1.5px] z-20 transition-all duration-700 ${indicatorClass}`}
          style={{ bottom: `${valuePercent}%` }}
        ></div>
      </div>
      <div className="w-full text-right text-xs font-bold text-slate-400 border-t border-white/5 pt-0.5 dir-ltr font-mono">
        {formatLabel(min)}
      </div>
    </div>
  );
};

export default Gauge;
