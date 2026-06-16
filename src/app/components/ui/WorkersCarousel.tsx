import React, { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, animate } from "framer-motion";
import { WorkerCard } from "./WorkerCard";

const WORKER_CATEGORIES = [
  { id: "painter", title: "Painter", iconName: "Paintbrush", rating: 4.8, bgColor: "bg-rose-500/10", iconColor: "text-rose-600", glowColor: "rgba(244, 63, 94, 0.15)" },
  { id: "kitchen-cleaner", title: "Kitchen Cleaner", iconName: "Sparkles", rating: 4.9, bgColor: "bg-teal-500/10", iconColor: "text-teal-600", glowColor: "rgba(13, 148, 136, 0.15)" },
  { id: "gardener", title: "Gardener", iconName: "Sprout", rating: 4.7, bgColor: "bg-emerald-500/10", iconColor: "text-emerald-600", glowColor: "rgba(16, 185, 129, 0.15)" },
  { id: "electrician", title: "Electrician", iconName: "Zap", rating: 4.8, bgColor: "bg-amber-500/10", iconColor: "text-amber-600", glowColor: "rgba(245, 158, 11, 0.15)" },
  { id: "plumber", title: "Plumber", iconName: "Droplets", rating: 4.8, bgColor: "bg-blue-500/10", iconColor: "text-blue-600", glowColor: "rgba(59, 130, 246, 0.15)" },
  { id: "ac-technician", title: "AC Technician", iconName: "Snowflake", rating: 4.9, bgColor: "bg-cyan-500/10", iconColor: "text-cyan-600", glowColor: "rgba(6, 182, 212, 0.15)" },
  { id: "carpenter", title: "Carpenter", iconName: "Hammer", rating: 4.8, bgColor: "bg-orange-500/10", iconColor: "text-orange-600", glowColor: "rgba(249, 115, 22, 0.15)" },
  { id: "construction-worker", title: "Construction Worker", iconName: "HardHat", rating: 4.7, bgColor: "bg-yellow-500/10", iconColor: "text-yellow-600", glowColor: "rgba(234, 179, 8, 0.15)" },
  { id: "house-cleaner", title: "House Cleaner", iconName: "Brush", rating: 4.8, bgColor: "bg-indigo-500/10", iconColor: "text-indigo-600", glowColor: "rgba(99, 102, 241, 0.15)" },
  { id: "mechanic", title: "Mechanic", iconName: "Wrench", rating: 4.9, bgColor: "bg-slate-500/10", iconColor: "text-slate-600", glowColor: "rgba(100, 116, 139, 0.15)" },
  { id: "cctv-technician", title: "CCTV Technician", iconName: "Cctv", rating: 4.8, bgColor: "bg-purple-500/10", iconColor: "text-purple-600", glowColor: "rgba(168, 85, 247, 0.15)" },
  { id: "ro-technician", title: "RO Technician", iconName: "Filter", rating: 4.7, bgColor: "bg-sky-500/10", iconColor: "text-sky-600", glowColor: "rgba(14, 165, 233, 0.15)" },
  { id: "tile-worker", title: "Tile Worker", iconName: "LayoutGrid", rating: 4.8, bgColor: "bg-green-500/10", iconColor: "text-green-600", glowColor: "rgba(34, 197, 94, 0.15)" },
  { id: "welder", title: "Welder", iconName: "Flame", rating: 4.7, bgColor: "bg-red-500/10", iconColor: "text-red-600", glowColor: "rgba(239, 68, 68, 0.15)" },
  { id: "mason", title: "Mason", iconName: "Blocks", rating: 4.8, bgColor: "bg-zinc-500/10", iconColor: "text-zinc-600", glowColor: "rgba(113, 113, 122, 0.15)" },
  { id: "driver", title: "Driver", iconName: "Car", rating: 4.9, bgColor: "bg-blue-500/10", iconColor: "text-blue-500", glowColor: "rgba(59, 130, 246, 0.15)" },
  { id: "pest-control", title: "Pest Control Expert", iconName: "Bug", rating: 4.8, bgColor: "bg-lime-500/10", iconColor: "text-lime-600", glowColor: "rgba(132, 204, 22, 0.15)" },
  { id: "interior-designer", title: "Interior Designer", iconName: "Palette", rating: 4.9, bgColor: "bg-pink-500/10", iconColor: "text-pink-600", glowColor: "rgba(236, 72, 153, 0.15)" },
  { id: "furniture-repair", title: "Furniture Repair Expert", iconName: "Sofa", rating: 4.8, bgColor: "bg-amber-600/10", iconColor: "text-amber-700", glowColor: "rgba(180, 83, 9, 0.15)" },
  { id: "appliance-repair", title: "Appliance Repair Technician", iconName: "Tv", rating: 4.8, bgColor: "bg-violet-500/10", iconColor: "text-violet-600", glowColor: "rgba(139, 92, 246, 0.15)" }
];

interface WorkersCarouselProps {
  onCategoryClick: (categoryName: string) => void;
  onHeadingClick?: () => void;
}

export const WorkersCarousel: React.FC<WorkersCarouselProps> = ({ onCategoryClick, onHeadingClick }) => {
  const [width, setWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const xTranslation = useMotionValue(0);
  const controlsRef = useRef<any>(null);
  const [mustPause, setMustPause] = useState(false);

  // We repeat the category list twice to allow seamless infinite scrolling
  const duplicatedCategories = [...WORKER_CATEGORIES, ...WORKER_CATEGORIES];

  useEffect(() => {
    if (!containerRef.current) return;

    const handleResize = () => {
      if (containerRef.current) {
        // One complete set is exactly half the total scrollable width
        setWidth(containerRef.current.scrollWidth / 2);
      }
    };

    // Calculate dimensions after mount and initial render
    const timer = setTimeout(handleResize, 150);

    window.addEventListener("resize", handleResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    if (width === 0) return;

    // Linear animation from x=0 to x=-width (the size of one set of cards)
    // Adjust speed: width / pixels_per_second. Let's use 60px/s for a smooth scroll speed.
    const duration = width / 60;

    controlsRef.current = animate(xTranslation, [0, -width], {
      ease: "linear",
      duration: duration,
      repeat: Infinity,
      repeatType: "loop",
      repeatDelay: 0,
    });

    if (mustPause) {
      controlsRef.current.pause();
    }

    return () => {
      if (controlsRef.current) {
        controlsRef.current.stop();
      }
    };
  }, [width, xTranslation]);

  // Handle play/pause state dynamically
  useEffect(() => {
    if (!controlsRef.current) return;

    if (mustPause) {
      controlsRef.current.pause();
    } else {
      controlsRef.current.play();
    }
  }, [mustPause]);

  return (
    <section
      id="popular-workers"
      className="relative w-full py-16 bg-gradient-to-b from-[#FFFDF5] to-[#FFF9E6] overflow-hidden"
    >
      {/* Decorative blurred gradient circles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-25">
        <div className="absolute -top-12 -left-12 w-72 h-72 rounded-full bg-amber-400/30 blur-[80px]" />
        <div className="absolute -bottom-16 -right-16 w-80 h-80 rounded-full bg-orange-400/20 blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6 mb-10 text-center relative z-10">
        {/* Entrance animations for headers */}
        <motion.h2
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          onClick={onHeadingClick}
          className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight cursor-pointer hover:text-amber-700 transition-colors"
        >
          Explore Local Workers
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
          className="text-slate-600 text-sm sm:text-base mt-2 max-w-xl mx-auto font-medium"
        >
          Find trusted professionals for every household and business need.
        </motion.p>
      </div>

      {/* Infinite Carousel Container */}
      <div
        className="relative w-full overflow-hidden select-none"
        onMouseEnter={() => setMustPause(true)}
        onMouseLeave={() => setMustPause(false)}
        onTouchStart={() => setMustPause(true)}
        onTouchEnd={() => setMustPause(false)}
      >
        {/* Modern Blur Side Overlays */}
        <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-r from-[#FFFDF5] via-[#FFFDF5]/80 to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-l from-[#FFF9E6] via-[#FFF9E6]/80 to-transparent z-10 pointer-events-none" />

        {/* Scrolling Track */}
        <motion.div
          ref={containerRef}
          style={{ x: xTranslation }}
          className="flex gap-5 sm:gap-6 px-4 py-4 w-max will-change-transform"
        >
          {duplicatedCategories.map((category, index) => (
            <WorkerCard
              key={`${category.id}-${index}`}
              title={category.title}
              iconName={category.iconName}
              rating={category.rating}
              bgColor={category.bgColor}
              iconColor={category.iconColor}
              glowColor={category.glowColor}
              onClick={() => onCategoryClick(category.title)}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
};
