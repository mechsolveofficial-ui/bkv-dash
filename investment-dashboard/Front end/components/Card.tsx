import React from 'react';

interface CardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children, className = "", icon }) => {
  return (
    <div className={`relative group overflow-hidden rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl transition-all duration-300 hover:border-white/20 hover:shadow-amber-500/5 ${className}`}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent opacity-50 group-hover:opacity-100 transition-opacity" />
      <div className="p-5 md:p-7">
        <div className="flex items-center gap-3 mb-6">
          {icon && <div className="text-amber-400 opacity-80">{icon}</div>}
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-l from-slate-100 to-slate-400">
            {title}
          </h2>
        </div>
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};

export default Card;
