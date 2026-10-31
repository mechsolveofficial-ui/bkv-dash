import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Line,
  ReferenceDot,
} from 'recharts';
import { ChartDataPoint } from '../types';

interface ChartComponentProps {
  data: ChartDataPoint[];
  dataKey: string;
  title: string;
  color: string;
}

const ChartComponent: React.FC<ChartComponentProps> = ({ data, dataKey, title, color }) => {
  const { minPoint, maxPoint, currentPoint } = useMemo(() => {
    if (!data || data.length === 0) return { minPoint: null, maxPoint: null, currentPoint: null };
    let min = data[0];
    let max = data[0];
    const current = data[data.length - 1];

    data.forEach((item) => {
      const val = item[dataKey];
      const minVal = min[dataKey];
      const maxVal = max[dataKey];

      if (val < minVal) min = item;
      if (val > maxVal) max = item;
    });

    return { minPoint: min, maxPoint: max, currentPoint: current };
  }, [data, dataKey]);

  const formatValue = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return "-";
    if (val > 100) return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return val.toFixed(4);
  };

  const getTicks = () => {
    if (!data.length) return [];
    const years = new Set<string>();
    const ticks: string[] = [];
    data.forEach((d) => {
      const year = d.date.split("-")[0];
      if (!years.has(year)) {
        years.add(year);
        ticks.push(d.date);
      }
    });
    return ticks;
  };

  return (
    <div className="h-80 w-full bg-[#0b0e14] rounded-xl p-3 border border-slate-800 shadow-xl relative overflow-hidden text-slate-200">
      <div className="text-center mb-1">
        <h3 className="text-sm md:text-base font-bold text-slate-200">{title}</h3>
      </div>

      <div className="absolute top-8 left-10 z-10 bg-slate-950/90 border border-slate-700/60 rounded-lg shadow-lg p-2 text-xs font-mono backdrop-blur-sm pointer-events-none">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]"></div>
          <span className="text-slate-300">Max: {maxPoint ? formatValue(maxPoint[dataKey]) : "-"}</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></div>
          <span className="text-slate-300">Min: {minPoint ? formatValue(minPoint[dataKey]) : "-"}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
          <span className="text-slate-300">Now: {currentPoint ? formatValue(currentPoint[dataKey]) : "-"}</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height="90%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 20, left: 10, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={true} horizontal={true} strokeOpacity={0.6} />
          <XAxis
            dataKey="date"
            tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: 500 }}
            tickLine={false}
            axisLine={{ stroke: "#374151" }}
            ticks={getTicks()}
            tickFormatter={(val) => val.split("-")[0]}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={["auto", "auto"]}
            stroke="#94a3b8"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => (val > 1000 ? val.toLocaleString() : val)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0d1117",
              border: "1px solid #374151",
              borderRadius: "8px",
              color: "#f1f5f9",
            }}
            itemStyle={{ color: "#cbd5e1", fontSize: "12px" }}
            labelStyle={{ color: "#94a3b8", fontSize: "11px", marginBottom: "4px" }}
            cursor={{ stroke: "#4b5563", strokeWidth: 1 }}
            formatter={(value: any) => [formatValue(Number(value)), title]}
            labelFormatter={(label) => label}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5, fill: "#f8fafc", stroke: color }}
            animationDuration={800}
          />
          {maxPoint && (
            <ReferenceDot
              x={maxPoint.date}
              y={maxPoint[dataKey]}
              r={4}
              fill="#ef4444"
              stroke="#fff"
              strokeWidth={1}
            />
          )}
          {minPoint && (
            <ReferenceDot
              x={minPoint.date}
              y={minPoint[dataKey]}
              r={4}
              fill="#10b981"
              stroke="#fff"
              strokeWidth={1}
            />
          )}
          {currentPoint && (
            <ReferenceDot
              x={currentPoint.date}
              y={currentPoint[dataKey]}
              r={4}
              fill="#3b82f6"
              stroke="#fff"
              strokeWidth={1}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ChartComponent;
