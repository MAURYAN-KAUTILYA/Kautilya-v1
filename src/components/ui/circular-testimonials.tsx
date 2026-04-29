import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CircularTestimonial {
  quote: string;
  name: string;
  designation: string;
  src: string;
}

interface Colors {
  name?: string;
  designation?: string;
  testimony?: string;
  arrowBackground?: string;
  arrowForeground?: string;
  arrowHoverBackground?: string;
}

interface FontSizes {
  name?: string;
  designation?: string;
  quote?: string;
}

interface CircularTestimonialsProps {
  testimonials: CircularTestimonial[];
  autoplay?: boolean;
  colors?: Colors;
  fontSizes?: FontSizes;
  className?: string;
  ariaLabel?: string;
}

function calculateGap(width: number) {
  const minWidth = 1024;
  const maxWidth = 1456;
  const minGap = 60;
  const maxGap = 86;

  if (width <= minWidth) {
    return minGap;
  }

  if (width >= maxWidth) {
    return Math.max(minGap, maxGap + 0.06018 * (width - maxWidth));
  }

  return minGap + (maxGap - minGap) * ((width - minWidth) / (maxWidth - minWidth));
}

export function CircularTestimonials({
  testimonials,
  autoplay = true,
  colors = {},
  fontSizes = {},
  className,
  ariaLabel = "Circular showcase",
}: CircularTestimonialsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredButton, setHoveredButton] = useState<"prev" | "next" | null>(null);
  const [containerWidth, setContainerWidth] = useState(1200);

  const imageContainerRef = useRef<HTMLDivElement>(null);
  const autoplayIntervalRef = useRef<number | null>(null);

  const colorName = colors.name ?? "#000";
  const colorDesignation = colors.designation ?? "#6b7280";
  const colorTestimony = colors.testimony ?? "#4b5563";
  const colorArrowBg = colors.arrowBackground ?? "#141414";
  const colorArrowFg = colors.arrowForeground ?? "#f1f1f7";
  const colorArrowHoverBg = colors.arrowHoverBackground ?? "#00a6fb";
  const fontSizeName = fontSizes.name ?? "1.5rem";
  const fontSizeDesignation = fontSizes.designation ?? "0.925rem";
  const fontSizeQuote = fontSizes.quote ?? "1.125rem";

  const totalTestimonials = testimonials.length;
  const safeActiveIndex = totalTestimonials === 0 ? 0 : activeIndex % totalTestimonials;
  const activeTestimonial = testimonials[safeActiveIndex] ?? testimonials[0];

  useEffect(() => {
    const node = imageContainerRef.current;

    if (!node) {
      return;
    }

    const syncWidth = () => {
      setContainerWidth(node.offsetWidth || 1200);
    };

    syncWidth();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(syncWidth);
      observer.observe(node);

      return () => observer.disconnect();
    }

    window.addEventListener("resize", syncWidth);

    return () => {
      window.removeEventListener("resize", syncWidth);
    };
  }, []);

  const stopAutoplay = () => {
    if (autoplayIntervalRef.current !== null) {
      window.clearInterval(autoplayIntervalRef.current);
      autoplayIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (!autoplay || totalTestimonials < 2) {
      if (autoplayIntervalRef.current !== null) {
        window.clearInterval(autoplayIntervalRef.current);
        autoplayIntervalRef.current = null;
      }
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((currentIndex) => (currentIndex + 1) % totalTestimonials);
    }, 5000);
    autoplayIntervalRef.current = intervalId;

    return () => {
      window.clearInterval(intervalId);

      if (autoplayIntervalRef.current === intervalId) {
        autoplayIntervalRef.current = null;
      }
    };
  }, [autoplay, totalTestimonials]);

  useEffect(() => {
    if (totalTestimonials < 2) {
      return;
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        if (autoplayIntervalRef.current !== null) {
          window.clearInterval(autoplayIntervalRef.current);
          autoplayIntervalRef.current = null;
        }
        setActiveIndex((currentIndex) => (currentIndex - 1 + totalTestimonials) % totalTestimonials);
      }

      if (event.key === "ArrowRight") {
        if (autoplayIntervalRef.current !== null) {
          window.clearInterval(autoplayIntervalRef.current);
          autoplayIntervalRef.current = null;
        }
        setActiveIndex((currentIndex) => (currentIndex + 1) % totalTestimonials);
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [totalTestimonials]);

  if (!activeTestimonial) {
    return null;
  }

  function getImageStyle(index: number): CSSProperties {
    const gap = calculateGap(containerWidth);
    const maxStickUp = gap * 0.8;
    const isActive = index === safeActiveIndex;
    const previousIndex =
      totalTestimonials > 2 ? (safeActiveIndex - 1 + totalTestimonials) % totalTestimonials : -1;
    const nextIndex = totalTestimonials > 1 ? (safeActiveIndex + 1) % totalTestimonials : -1;

    if (isActive) {
      return {
        zIndex: 3,
        opacity: 1,
        pointerEvents: "auto",
        transform: "translateX(0px) translateY(0px) scale(1) rotateY(0deg)",
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }

    if (totalTestimonials === 2 && index !== activeIndex) {
      return {
        zIndex: 2,
        opacity: 1,
        pointerEvents: "auto",
        transform: `translateX(${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(-15deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }

    if (index === previousIndex) {
      return {
        zIndex: 2,
        opacity: 1,
        pointerEvents: "auto",
        transform: `translateX(-${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(15deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }

    if (index === nextIndex) {
      return {
        zIndex: 2,
        opacity: 1,
        pointerEvents: "auto",
        transform: `translateX(${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(-15deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }

    return {
      zIndex: 1,
      opacity: 0,
      pointerEvents: "none",
      transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
    };
  }

  function handlePrevClick() {
    if (totalTestimonials < 2) {
      return;
    }

    stopAutoplay();
    setActiveIndex((currentIndex) => (currentIndex - 1 + totalTestimonials) % totalTestimonials);
  }

  function handleNextClick() {
    if (totalTestimonials < 2) {
      return;
    }

    stopAutoplay();
    setActiveIndex((currentIndex) => (currentIndex + 1) % totalTestimonials);
  }

  return (
    <section
      aria-label={ariaLabel}
      className={cn(
        "w-full rounded-[28px] p-5 sm:p-6 lg:p-7",
        className,
      )}
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center">
        <div
          className="relative h-[20rem] w-full [perspective:1000px] sm:h-[24rem] lg:h-[25rem]"
          ref={imageContainerRef}
        >
          {testimonials.map((testimonial, index) => (
            <img
              alt={testimonial.name}
              className="absolute inset-0 h-full w-full rounded-[26px] border border-white/10 object-cover shadow-[0_24px_70px_rgba(0,0,0,0.38)]"
              key={testimonial.src}
              loading="lazy"
              src={testimonial.src}
              style={getImageStyle(index)}
            />
          ))}
          <div className="pointer-events-none absolute inset-0 rounded-[26px] bg-[linear-gradient(180deg,rgba(6,8,12,0.02),rgba(6,8,12,0.2)_50%,rgba(6,8,12,0.42))]" />
        </div>

        <div className="flex flex-col justify-between gap-6 lg:min-h-[25rem]">
          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
              exit={{ opacity: 0, y: -20 }}
              initial={{ opacity: 0, y: 20 }}
              key={safeActiveIndex}
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              <div className="space-y-1.5">
                <h3
                  className="m-0 font-semibold leading-[0.96] tracking-[-0.05em]"
                  style={{ color: colorName, fontSize: fontSizeName }}
                >
                  {activeTestimonial.name}
                </h3>
                <p
                  className="m-0 font-mono uppercase tracking-[0.18em]"
                  style={{ color: colorDesignation, fontSize: fontSizeDesignation }}
                >
                  {activeTestimonial.designation}
                </p>
              </div>

              <motion.p
                className="m-0 max-w-[34ch] leading-[1.85]"
                style={{ color: colorTestimony, fontSize: fontSizeQuote }}
              >
                {activeTestimonial.quote.split(" ").map((word, index) => (
                  <motion.span
                    animate={{
                      filter: "blur(0px)",
                      opacity: 1,
                      y: 0,
                    }}
                    initial={{
                      filter: "blur(10px)",
                      opacity: 0,
                      y: 5,
                    }}
                    key={`${safeActiveIndex}-${word}-${index}`}
                    style={{ display: "inline-block" }}
                    transition={{
                      duration: 0.22,
                      ease: "easeInOut",
                      delay: 0.025 * index,
                    }}
                  >
                    {word}&nbsp;
                  </motion.span>
                ))}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-3 pt-2 lg:pt-0">
            <button
              aria-label="Previous item"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 transition-colors"
              onClick={handlePrevClick}
              onMouseEnter={() => setHoveredButton("prev")}
              onMouseLeave={() => setHoveredButton(null)}
              style={{
                backgroundColor: hoveredButton === "prev" ? colorArrowHoverBg : colorArrowBg,
              }}
              type="button"
            >
              <ArrowLeft color={colorArrowFg} size={20} strokeWidth={2.2} />
            </button>

            <button
              aria-label="Next item"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 transition-colors"
              onClick={handleNextClick}
              onMouseEnter={() => setHoveredButton("next")}
              onMouseLeave={() => setHoveredButton(null)}
              style={{
                backgroundColor: hoveredButton === "next" ? colorArrowHoverBg : colorArrowBg,
              }}
              type="button"
            >
              <ArrowRight color={colorArrowFg} size={20} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CircularTestimonials;
