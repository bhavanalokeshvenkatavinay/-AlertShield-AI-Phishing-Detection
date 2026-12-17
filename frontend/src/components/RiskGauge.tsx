import React from 'react';
import { motion } from 'framer-motion';

interface RiskGaugeProps {
  score: number;
  level: string;
  confidence: number;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({ score, level, confidence }) => {
  let color = '#10B981'; // Green
  let glowClass = 'glow-cyan';
  
  if (level === 'High' || level === 'Critical') {
    color = '#EF4444'; // Red
    glowClass = 'glow-red';
  } else if (level === 'Medium') {
    color = '#F59E0B'; // Orange
  } else if (level === 'Low') {
    color = '#3B82F6'; // Blue
  }

  // Calculate stroke dashoffset for SVG circle meter
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className={`glass-card p-6 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden ${glowClass}`}>
      <div className="relative w-44 h-44 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="88"
            cy="88"
            r={radius}
            stroke="#1E293B"
            strokeWidth="12"
            fill="transparent"
          />
          <motion.circle
            cx="88"
            cy="88"
            r={radius}
            stroke={color}
            strokeWidth="12"
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-4xl font-extrabold tracking-tight" style={{ color }}>
            {score}
          </span>
          <span className="text-xs text-slate-400 font-medium">Risk Score</span>
        </div>
      </div>

      <div className="mt-4 text-center">
        <span
          className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg"
          style={{ backgroundColor: color, color: '#0F172A' }}
        >
          {level} Risk
        </span>
        <p className="text-xs text-slate-400 mt-2 font-medium">
          AI Confidence: <strong className="text-slate-200">{confidence}%</strong>
        </p>
      </div>
    </div>
  );
};
