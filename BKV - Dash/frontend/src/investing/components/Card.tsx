import React from 'react';

interface CardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children, className = "", icon }) => {
  return (
    <div className={`relative group overflow-hidden rounded-2xl bg-[#0d1117] border border-[#1f2937] shadow-xl transition-all duration-300 hover:border-amber-500/30 hover:shadow-amber-500/5 ${className}`}>
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/40 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
      <div className="p-4 md:p-6">
        <div className="flex items-center gap-2.5 mb-5 pb-2 border-b border-slate-800/80">
          {icon && <div className="text-amber-400 opacity-90">{icon}</div>}
          <h2 className="text-lg md:text-xl font-bold text-slate-100">
            {title}
          </h2>
        </div>
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};

export default Card;
