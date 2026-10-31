import React from 'react';
import { formatNumber } from '../utils/format';

interface StatCardProps {
  label: string;
  value: number | string;
  subValue?: React.ReactNode;
  unit?: string;
  highlight?: boolean;
  colorClass?: string;
  icon?: React.ReactNode;
  centered?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ 
  label, 
  value, 
  subValue, 
  unit, 
  highlight = false, 
  colorClass, 
  icon, 
  centered = false 
}) => {
  let displayValue = "-";
  
  if (typeof value === "number") {
    displayValue = value === 0 ? "-" : formatNumber(value);
  } else if (typeof value === "string") {
    displayValue = value === "0" || value === "" ? "-" : value;
  }

  return (
    <div className={`relative flex flex-col p-4 rounded-xl transition-all duration-300 group
      ${highlight 
        ? "bg-gradient-to-br from-amber-500/10 to-amber-900/15 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.08)]" 
        : "bg-slate-900/50 hover:bg-slate-900/80 border border-slate-800 hover:border-slate-700"
      }
      ${centered ? "items-center text-center justify-center" : ""}
    `}>
      <div className={`flex items-start mb-2 ${centered ? "justify-center w-full" : "justify-between w-full"}`}>
        <span className="text-slate-400 text-xs md:text-sm font-medium tracking-wide">{label}</span>
        {icon && !centered && (
          <div className="text-slate-500 opacity-60 group-hover:opacity-100 transition-opacity scale-75">
            {icon}
          </div>
        )}
      </div>
      <div className={`flex items-baseline gap-1 mt-1 ${centered ? "justify-center" : ""}`}>
        <span className={`text-xl md:text-2xl font-bold tracking-tight font-mono ${colorClass || "text-slate-100"}`}>
          {displayValue}
        </span>
        {unit && displayValue !== "-" && (
          <span className="text-[11px] text-slate-500 font-medium">{unit}</span>
        )}
      </div>
      {subValue && (
        <div className={`mt-2.5 pt-2 border-t border-slate-800/80 w-full ${centered ? "flex justify-center" : ""}`}>
          {subValue}
        </div>
      )}
    </div>
  );
};

export default StatCard;
