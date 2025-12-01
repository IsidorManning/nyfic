"use client";

import React, { useMemo } from "react";
import { useTheme } from "@mui/material/styles";
import { Line, LineChart, ResponsiveContainer } from "recharts";

interface MiniSparklineProps {
  values: number[];
  height?: number;
}

const MiniSparkline: React.FC<MiniSparklineProps> = ({ values, height = 40 }) => {
  const theme = useTheme();

  const chartData = useMemo(() => {
    if (!values.length) return [{ index: 0, value: 0 }];
    return values.map((value, index) => ({ index, value: Number.isFinite(value) ? value : 0 }));
  }, [values]);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 0, bottom: 0, left: 0, right: 0 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={theme.palette.primary.main}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MiniSparkline;
