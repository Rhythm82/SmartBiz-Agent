import { motion } from "framer-motion";

export default function GlassCard({
  title,
  subtitle,
  right,
  children,
  className = "",
}) {
  return (
    <motion.div
      className={[
        "cardPro rounded-3xl p-6",
        "border border-black/5",
        "shadow-[0_18px_45px_rgba(0,0,0,0.10)]",
        "transition",
        className,
      ].join(" ")}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      whileHover={{ y: -3 }}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[13px] font-semibold text-zinc-900/80 tracking-wide">
            {title}
          </h3>
          {subtitle ? (
            <p className="text-[12px] mt-1 text-zinc-700/70">{subtitle}</p>
          ) : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>

      {children}
    </motion.div>
  );
}
