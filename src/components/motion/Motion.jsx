"use client";

import { useEffect, useRef, useState } from "react";
import { LazyMotion, MotionConfig, animate, domAnimation, m, useInView, useReducedMotion } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1];

export function MotionProvider({ children }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: EASE }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

export function Reveal({ as = "div", delay = 0, y = 16, once = true, className, children, ...rest }) {
  const Component = m[as] || m.div;
  return (
    <Component
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.5, ease: EASE, delay }}
      className={className}
      {...rest}
    >
      {children}
    </Component>
  );
}

const stagger = {
  hidden: {},
  show: (gap = 0.06) => ({ transition: { staggerChildren: gap, delayChildren: 0.04 } }),
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE } },
};

export function Stagger({ as = "div", gap = 0.06, className, children, inView = true, ...rest }) {
  const Component = m[as] || m.div;
  const trigger = inView
    ? { whileInView: "show", viewport: { once: true, margin: "0px 0px -40px 0px" } }
    : { animate: "show" };
  return (
    <Component variants={stagger} custom={gap} initial="hidden" {...trigger} className={className} {...rest}>
      {children}
    </Component>
  );
}

export function StaggerItem({ as = "div", className, children, ...rest }) {
  const Component = m[as] || m.div;
  return (
    <Component variants={item} className={className} {...rest}>
      {children}
    </Component>
  );
}

export function CountUp({ value, decimals = 0, duration = 1.1, className, suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const target = Number(value) || 0;
  const [shown, setShown] = useState(reduce ? target : 0);

  useEffect(() => {
    if (!inView) return undefined;
    if (reduce) {
      setShown(target);
      return undefined;
    }
    const controls = animate(0, target, { duration, ease: EASE, onUpdate: setShown });
    return () => controls.stop();
  }, [inView, target, duration, reduce]);

  return (
    <span ref={ref} className={className}>
      {shown.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export { m, AnimatePresence } from "framer-motion";
