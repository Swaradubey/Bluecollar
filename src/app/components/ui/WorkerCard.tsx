import React from "react";
import { motion } from "framer-motion";
import { Check, Star, Wrench, Paintbrush, Sparkles, Sprout, Zap, Droplets, Snowflake, Hammer, HardHat, Brush, Cctv, Filter, LayoutGrid, Flame, Blocks, Car, Bug, Palette, Sofa, Tv } from "lucide-react";

export const ICON_MAP: Record<string, React.ComponentType<any>> = {
  Paintbrush,
  Sparkles,
  Sprout,
  Zap,
  Droplets,
  Snowflake,
  Hammer,
  HardHat,
  Brush,
  Wrench,
  Cctv,
  Filter,
  LayoutGrid,
  Flame,
  Blocks,
  Car,
  Bug,
  Palette,
  Sofa,
  Tv
};

export interface WorkerCardProps {
  title: string;
  iconName: string;
  rating?: number;
  glowColor?: string;
  bgColor?: string;
  iconColor?: string;
  onClick?: () => void;
}

export const WorkerCard: React.FC<WorkerCardProps> = ({
  title,
  iconName,
  rating = 4.8,
  glowColor = "rgba(245, 158, 11, 0.15)",
  bgColor = "bg-amber-50",
  iconColor = "text-amber-600",
  onClick
}) => {
  const Icon = ICON_MAP[iconName] || Wrench;

  return (
    <motion.div
      whileHover={{
        y: -10,
        scale: 1.03,
        boxShadow: `0 20px 40px ${glowColor}`,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      onClick={onClick}
      className="flex flex-col items-center p-6 rounded-[24px] bg-white/40 backdrop-blur-md border border-white/40 bg-gradient-to-br from-white/90 via-amber-50/20 to-orange-50/10 shadow-sm cursor-pointer select-none w-[170px] sm:w-[190px] md:w-[210px] shrink-0 transition-shadow duration-300"
    >
      {/* Icon Wrapper with Dynamic Glowing Background */}
      <div className={`p-4 rounded-2xl ${bgColor} ${iconColor} mb-4 relative flex items-center justify-center shadow-sm`}>
        <Icon className="w-8 h-8 sm:w-9 sm:h-9" />
        <div className="absolute inset-0 rounded-2xl bg-current opacity-10 blur-sm animate-pulse" />
      </div>

      {/* Worker Title */}
      <h3 className="font-bold text-sm sm:text-base text-slate-800 text-center tracking-tight mb-2 truncate w-full">
        {title}
      </h3>

      {/* Verified Badge */}
      <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full mb-3">
        <Check className="w-3 h-3 text-amber-600 stroke-[3]" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Verified</span>
      </div>

      {/* Rating and Description */}
      <div className="flex items-center gap-1.5 justify-center mb-1">
        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
        <span className="text-xs font-extrabold text-slate-700">{rating.toFixed(1)}</span>
      </div>
      
      <span className="text-[10px] sm:text-xs text-slate-400 font-medium tracking-tight">
        Verified Professional
      </span>
    </motion.div>
  );
};
