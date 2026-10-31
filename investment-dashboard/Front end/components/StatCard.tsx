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
        ? "bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]" 
        : "bg-slate-800/40 hover:bg-slate-800/60 border border-white/5 hover:border-white/10"
      }
      ${centered ? "items-center text-center justify-center" : ""}
    `}>
      <div className={`flex items-start mb-2 ${centered ? "justify-center w-full" : "justify-between w-full"}`}>
        <span className="text-slate-400 text-sm font-medium tracking-wide">{label}</span>
        {icon && !centered && (
          <div className="text-slate-500 opacity-50 group-hover:opacity-100 transition-opacity scale-75">
            {icon}
          </div>
        )}
      </div>
      <div className={`flex items-baseline gap-1 mt-1 ${centered ? "justify-center" : ""}`}>
        <span className={`text-2xl md:text-3xl font-bold tracking-tight ${colorClass || "text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400"}`}>
          {displayValue}
        </span>
        {unit && displayValue !== "-" && (
          <span className="text-xs text-slate-500 font-medium">{unit}</span>
        )}
      </div>
      {subValue && (
        <div className={`mt-3 pt-3 border-t border-white/5 w-full ${centered ? "flex justify-center" : ""}`}>
          {subValue}
        </div>
      )}
    </div>
  );
};

export default StatCard;
