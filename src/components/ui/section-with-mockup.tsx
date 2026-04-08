"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Eye, Layers3 } from "lucide-react";
import {
  InfoCard,
  InfoCardAction,
  InfoCardContent,
  InfoCardDescription,
  InfoCardFooter,
  InfoCardMedia,
  InfoCardTitle,
} from "@/components/ui/info-card";
import { cn } from "@/lib/utils";

export interface SectionWithMockupProps {
  title: string | ReactNode;
  description: string | ReactNode;
  primaryImageSrc: string;
  secondaryImageSrc: string;
  reverseLayout?: boolean;
  className?: string;
  eyebrow?: string;
  accentLabel?: string;
  compact?: boolean;
}

function buildMediaItems(
  primaryImageSrc: string,
  secondaryImageSrc: string,
  compact: boolean,
) {
  const mediaHeightClass = compact ? "h-[220px] md:h-[280px]" : "h-[280px] md:h-[360px]";

  return [
    {
      src: secondaryImageSrc,
      alt: "Layered preview background",
      className: mediaHeightClass,
    },
    {
      src: primaryImageSrc,
      alt: "Primary product preview",
      className: mediaHeightClass,
    },
    {
      src: primaryImageSrc,
      alt: "Expanded product preview",
      className: mediaHeightClass,
    },
  ];
}

export default function SectionWithMockup({
  title,
  description,
  primaryImageSrc,
  secondaryImageSrc,
  reverseLayout = false,
  className,
  eyebrow,
  accentLabel,
  compact = false,
}: SectionWithMockupProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isPreviewHovered, setIsPreviewHovered] = useState(false);

  const backPlateMotion = prefersReducedMotion
    ? undefined
    : { opacity: 1, scale: 1, x: reverseLayout ? -8 : 8, y: -8 };
  const frontCardMotion = prefersReducedMotion
    ? undefined
    : { opacity: 1, scale: 1, x: reverseLayout ? 10 : -10, y: 10 };

  const mediaItems = buildMediaItems(primaryImageSrc, secondaryImageSrc, compact);
  const showHoverUi = prefersReducedMotion ? true : isPreviewHovered;

  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[760px]",
        compact ? "min-h-[520px] md:min-h-[700px]" : "min-h-[640px] md:min-h-[860px]",
        className,
      )}
    >
      <motion.div
        className={cn(
          "absolute inset-y-0 z-0 overflow-hidden rounded-[38px] border border-white/8 bg-[#090d15] shadow-[0_36px_120px_rgba(0,0,0,0.42)]",
          reverseLayout ? "inset-x-0 md:right-5" : "inset-x-0 md:left-5",
        )}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 18 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        viewport={{ once: true, amount: 0.35 }}
        whileInView={backPlateMotion}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_34%)]" />
        <div
          className="absolute inset-0 bg-center bg-no-repeat opacity-95 saturate-[0.96]"
          style={{ backgroundImage: `url(${secondaryImageSrc})`, backgroundSize: "100% 100%" }}
        />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#05070c] to-transparent" />
      </motion.div>

      <motion.div
        className={cn(
          "relative z-10 flex w-[84%] overflow-hidden rounded-[34px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,22,34,0.84),rgba(7,10,16,0.94))] shadow-[0_48px_140px_rgba(0,0,0,0.52)] backdrop-blur-[18px]",
          compact ? "min-h-[460px] md:min-h-[620px]" : "min-h-[560px] md:min-h-[760px]",
          reverseLayout ? "mr-auto ml-0" : "ml-auto mr-0",
        )}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985, y: 24 }}
        onMouseEnter={() => setIsPreviewHovered(true)}
        onMouseLeave={() => setIsPreviewHovered(false)}
        transition={{ duration: 0.95, ease: "easeOut", delay: 0.08 }}
        viewport={{ once: true, amount: 0.35 }}
        whileInView={frontCardMotion}
      >
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02)_28%,rgba(0,0,0,0.2)_100%)]" />
        <div
          className="absolute inset-0 bg-center bg-no-repeat opacity-[0.22]"
          style={{ backgroundImage: `url(${primaryImageSrc})`, backgroundSize: "100% 100%" }}
        />

        <div className="relative z-10 flex w-full flex-col p-4 sm:p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/12 bg-black/30 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/72">
              {eyebrow ?? "Product preview"}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/66">
              <Layers3 size={12} />
              {accentLabel ?? "Preview stack"}
            </span>
          </div>

          <div className="flex flex-1 flex-col">
            <div className="relative flex h-full flex-1 overflow-hidden rounded-[28px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div
                className="absolute inset-0 bg-center bg-cover transition-transform duration-500 ease-out"
                style={{ backgroundImage: `url(${primaryImageSrc})`, transform: showHoverUi ? "scale(1.04)" : "scale(1)" }}
              />
              <div
                className={cn(
                  "absolute inset-0 transition-opacity duration-300",
                  showHoverUi
                    ? "bg-[linear-gradient(180deg,rgba(7,10,16,0.18),rgba(7,10,16,0.72))] opacity-100"
                    : "bg-[linear-gradient(180deg,rgba(7,10,16,0.04),rgba(7,10,16,0.4))] opacity-100",
                )}
              />

              <motion.div
                animate={
                  prefersReducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: showHoverUi ? 0 : 1, scale: showHoverUi ? 0.985 : 1 }
                }
                className="relative z-10 flex h-full w-full flex-col justify-end p-4 md:p-5"
                transition={{ duration: 0.25, ease: "easeOut" }}
              >
                <div className="max-w-[20rem] rounded-[24px] border border-white/10 bg-black/30 p-4 backdrop-blur-md">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/72">
                    <Eye size={12} />
                    Hover to preview UI
                  </div>
                  <div className="mt-3 text-[18px] font-semibold tracking-[-0.04em] text-white md:text-[22px]">
                    {title}
                  </div>
                  <div className="mt-2 text-[12px] leading-5 text-white/70 md:text-[13px]">
                    {description}
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: showHoverUi ? 1 : 0, y: showHoverUi ? 0 : 24, scale: showHoverUi ? 1 : 0.985 }
                }
                className={cn("absolute inset-3 z-20 md:inset-5", showHoverUi ? "pointer-events-auto" : "pointer-events-none")}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <InfoCard
                  className="flex h-full min-h-[360px] w-full flex-1 flex-col rounded-[24px] border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.985),rgba(245,247,250,0.95))] p-4 text-slate-950 shadow-[0_18px_60px_rgba(7,10,18,0.24)] md:min-h-[500px] md:p-5"
                  forceHovered={showHoverUi}
                >
                  <InfoCardContent className="flex h-full flex-1 flex-col gap-3 md:gap-4">
                    <div className="space-y-1">
                      <InfoCardTitle className="text-[15px] font-semibold tracking-[-0.03em] text-slate-950 md:text-[18px]">
                        {title}
                      </InfoCardTitle>
                      <InfoCardDescription className="max-w-[36ch] text-[12px] leading-5 text-slate-600 md:text-[13px]">
                        {description}
                      </InfoCardDescription>
                    </div>

                    <InfoCardMedia
                      className="mt-2 flex-1 pt-2"
                      expandHeight={compact ? 300 : 400}
                      fadeToClassName="to-slate-50"
                      loading="eager"
                      media={mediaItems}
                      shrinkHeight={compact ? 130 : 160}
                    />

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2">
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                          Focus
                        </div>
                        <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200" />
                        <div className="mt-2 h-2.5 w-[64%] rounded-full bg-lime-300/80" />
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2">
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                          Status
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                          <span className="text-[12px] font-medium text-slate-700">Interactive preview ready</span>
                        </div>
                      </div>
                    </div>

                    <InfoCardFooter className="items-center pt-2 text-slate-500">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                        Hover active
                      </span>
                      <InfoCardAction className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <span>Preview stack</span>
                        <ArrowUpRight size={12} />
                      </InfoCardAction>
                    </InfoCardFooter>
                  </InfoCardContent>
                </InfoCard>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
