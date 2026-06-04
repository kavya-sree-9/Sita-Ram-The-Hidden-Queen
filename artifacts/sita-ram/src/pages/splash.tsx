import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";

const BG = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1920&q=80";

export default function Splash() {
  const [, setLocation] = useLocation();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const increment = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(increment);
          return 100;
        }
        return p + 2;
      });
    }, 50);
    const nav = setTimeout(() => setLocation("/login"), 3200);
    return () => { clearTimeout(nav); clearInterval(increment); };
  }, [setLocation]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 transition-transform duration-[10s] ease-out"
        style={{ backgroundImage: `url(${BG})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050810]/80 via-[#050810]/60 to-[#050810]/90" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.06)_0%,transparent_70%)]" />

      <div className="particles-bg">
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${(i * 4.17) % 100}%`,
            animationDelay: `${(i * 0.4) % 5}s`,
            animationDuration: `${6 + (i % 5)}s`,
            width: `${(i % 3) + 2}px`,
            height: `${(i % 3) + 2}px`,
            opacity: 0.6 + (i % 4) * 0.1,
          }} />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
        className="text-center z-10 px-4"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 1 }}
          className="text-xs text-gold/60 tracking-[0.5em] uppercase mb-6 font-light"
        >
          A Multiplayer Deduction Game
        </motion.div>

        <motion.h1
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-7xl md:text-9xl font-black font-heading tracking-tight leading-none"
          style={{
            background: "linear-gradient(135deg, #FBBF24 0%, #F59E0B 40%, #FDE68A 70%, #FBBF24 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            filter: "drop-shadow(0 0 40px rgba(251,191,36,0.4))",
          }}
        >
          SITA RAM
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          className="flex items-center justify-center gap-4 mt-4 mb-4"
        >
          <div className="h-px w-16 bg-gradient-to-r from-transparent to-gold/50" />
          <div className="h-1 w-1 rounded-full bg-gold/70" />
          <div className="h-px w-16 bg-gradient-to-l from-transparent to-gold/50" />
        </motion.div>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.4, duration: 1 }}
          className="text-lg md:text-2xl text-white/70 tracking-[0.4em] uppercase font-light"
        >
          The Hidden Queen
        </motion.p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 0.6 }}
        className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 w-48"
      >
        <div className="h-0.5 w-full bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-gold/60 to-gold rounded-full"
            style={{ width: `${progress}%` }}
            transition={{ ease: "linear" }}
          />
        </div>
        <p className="text-center text-xs text-white/30 mt-3 tracking-widest uppercase">Entering the realm</p>
      </motion.div>
    </div>
  );
}
