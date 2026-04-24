import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const steps = [
  {
    title: "AI WhatsApp Assistant",
    desc:
      "BharatBiz AI automatically replies to customers on WhatsApp, understands intent, and never misses a message.",
  },
  {
    title: "Voice & Language Intelligence",
    desc:
      "Customers speak Hindi, English, or regional languages. AI understands voice, text, and mixed language naturally.",
  },
  {
    title: "Orders, Inventory & Billing",
    desc:
      "AI places orders, checks inventory, generates invoices, and sends them to customers automatically.",
  },
  {
    title: "Business Runs While You Sleep",
    desc:
      "Even after shop hours, BharatBiz AI keeps your business active, saving time and effort for owners.",
  },
];

export default function FeatureFlow() {
  const sectionRef = useRef(null);
  const [active, setActive] = useState(0);
  const [isActiveZone, setIsActiveZone] = useState(false);
  const scrollLock = useRef(false);
  const lastScroll = useRef(0);

  /* ---------------- INTERSECTION OBSERVER ---------------- */
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsActiveZone(entry.isIntersecting);
      },
      { threshold: 0.7 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  /* ---------------- SCROLL CONTROL ---------------- */
  useEffect(() => {
    const onWheel = (e) => {
      if (!isActiveZone) return;
      if (window.innerWidth < 768) return;

      const now = Date.now();
      if (now - lastScroll.current < 800) return;
      lastScroll.current = now;

      if (e.deltaY > 0 && active < steps.length - 1) {
        e.preventDefault();
        scrollLock.current = true;
        setActive((p) => p + 1);
      } else if (e.deltaY < 0 && active > 0) {
        e.preventDefault();
        scrollLock.current = true;
        setActive((p) => p - 1);
      } else if (active === steps.length - 1 && e.deltaY > 0) {
        scrollLock.current = false; // unlock page
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [active, isActiveZone]);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen flex items-center"
    >
      <div className="max-w-7xl mx-auto w-full px-8 grid md:grid-cols-12 gap-20">

        {/* LEFT PROGRESS BAR */}
        <div className="hidden md:flex md:col-span-3 relative">
          {/* Track */}
          <div className="absolute left-6 top-0 h-full w-[3px] bg-white/10 rounded-full" />

          {/* Filling Sand Bar */}
          <motion.div
            animate={{ height: `${((active + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="
              absolute left-6 top-0 w-[3px]
              bg-gradient-to-b from-sand to-terracotta
              shadow-[0_0_30px_rgba(210,170,120,0.6)]
              rounded-full
            "
          />

          {/* Points */}
          <div className="flex flex-col justify-between py-8 ml-2 h-full">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center
                  border
                  ${i <= active
                    ? "bg-sand text-black border-sand"
                    : "border-white/20 text-gray-500"}
                `}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT CONTENT */}
        <div className="md:col-span-9 min-h-[560px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 80 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -60 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="
                relative w-full
                p-16 rounded-[2.8rem]
                bg-white/5 backdrop-blur-xl
                border border-white/10
                shadow-[0_0_80px_rgba(140,190,120,0.2)]
              "
            >
              <div className="absolute -top-32 -right-32 w-[500px] h-[500px] bg-techGreen/10 blur-3xl rounded-full" />

              <h3 className="text-5xl font-bold text-sand mb-10">
                {steps[active].title}
              </h3>

              <p className="text-gray-300 text-2xl leading-relaxed max-w-3xl">
                {steps[active].desc}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}