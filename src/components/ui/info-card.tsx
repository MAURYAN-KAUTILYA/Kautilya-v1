"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

type MotionSafeDivProps = Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onAnimationEnd" | "onAnimationIteration" | "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
>;

interface InfoCardTitleProps extends MotionSafeDivProps {
  children: React.ReactNode;
}

interface InfoCardDescriptionProps extends MotionSafeDivProps {
  children: React.ReactNode;
}

interface CommonCardProps extends MotionSafeDivProps {
  children: React.ReactNode;
}

interface InfoCardProps extends MotionSafeDivProps {
  children: React.ReactNode;
  storageKey?: string;
  dismissType?: "once" | "forever";
  forceHovered?: boolean;
}

type InfoCardContentProps = CommonCardProps;
type InfoCardFooterProps = CommonCardProps;
type InfoCardDismissProps = MotionSafeDivProps & {
  children: React.ReactNode;
  onDismiss?: () => void;
};
type InfoCardActionProps = CommonCardProps;

interface MediaItem {
  type?: "image" | "video";
  src: string;
  alt?: string;
  className?: string;
  [key: string]: unknown;
}

interface InfoCardMediaProps extends MotionSafeDivProps {
  media: MediaItem[];
  loading?: "eager" | "lazy";
  shrinkHeight?: number;
  expandHeight?: number;
  fadeToClassName?: string;
}

const InfoCardImageContext = createContext<{
  handleMediaLoad: (mediaSrc: string) => void;
  setAllImagesLoaded: (loaded: boolean) => void;
}>({
  handleMediaLoad: () => {},
  setAllImagesLoaded: () => {},
});

const InfoCardContext = createContext<{
  isHovered: boolean;
  onDismiss: () => void;
}>({
  isHovered: false,
  onDismiss: () => {},
});

const InfoCardTitle = React.memo(({ children, className, ...props }: InfoCardTitleProps) => {
  return (
    <div className={cn("mb-1 font-medium", className)} {...props}>
      {children}
    </div>
  );
});
InfoCardTitle.displayName = "InfoCardTitle";

const InfoCardDescription = React.memo(({ children, className, ...props }: InfoCardDescriptionProps) => {
  return (
    <div className={cn("leading-4 text-muted-foreground", className)} {...props}>
      {children}
    </div>
  );
});
InfoCardDescription.displayName = "InfoCardDescription";

const InfoCardContent = React.memo(({ children, className, ...props }: InfoCardContentProps) => {
  return (
    <div className={cn("flex flex-col gap-1 text-xs", className)} {...props}>
      {children}
    </div>
  );
});
InfoCardContent.displayName = "InfoCardContent";

function InfoCard({
  children,
  className,
  storageKey,
  dismissType = "once",
  forceHovered,
  ...props
}: InfoCardProps) {
  if (dismissType === "forever" && !storageKey) {
    throw new Error('A storageKey must be provided when using dismissType="forever"');
  }

  const [isHovered, setIsHovered] = useState(false);
  const [allImagesLoaded, setAllImagesLoaded] = useState(true);
  const [isDismissed, setIsDismissed] = useState(() => {
    if (typeof window === "undefined" || dismissType === "once") {
      return false;
    }

    return localStorage.getItem(storageKey!) === "dismissed";
  });

  const handleDismiss = useCallback(() => {
    setIsDismissed(true);

    if (dismissType === "forever") {
      localStorage.setItem(storageKey!, "dismissed");
    }
  }, [dismissType, storageKey]);

  const effectiveHovered = forceHovered ?? isHovered;

  const imageContextValue = useMemo(
    () => ({
      handleMediaLoad: () => {},
      setAllImagesLoaded,
    }),
    [],
  );

  const cardContextValue = useMemo(
    () => ({
      isHovered: effectiveHovered,
      onDismiss: handleDismiss,
    }),
    [effectiveHovered, handleDismiss],
  );

  return (
    <InfoCardContext.Provider value={cardContextValue}>
      <InfoCardImageContext.Provider value={imageContextValue}>
        <AnimatePresence>
          {!isDismissed ? (
            <motion.div
              animate={{
                opacity: allImagesLoaded ? 1 : 0,
                y: allImagesLoaded ? 0 : 10,
              }}
              className={cn("group rounded-lg border bg-white p-3", className)}
              exit={{
                opacity: 0,
                y: 10,
                transition: { duration: 0.2 },
              }}
              initial={{ opacity: 0, y: 10 }}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              transition={{ duration: 0.3 }}
              {...props}
            >
              {children}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </InfoCardImageContext.Provider>
    </InfoCardContext.Provider>
  );
}

const InfoCardFooter = ({ children, className }: InfoCardFooterProps) => {
  const { isHovered } = useContext(InfoCardContext);

  return (
    <motion.div
      animate={{
        opacity: isHovered ? 1 : 0,
        height: isHovered ? "auto" : "0px",
      }}
      className={cn("flex justify-between overflow-hidden text-xs text-muted-foreground", className)}
      initial={{ opacity: 0, height: "0px" }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 30,
        duration: 0.3,
      }}
    >
      {children}
    </motion.div>
  );
};

const InfoCardDismiss = React.memo(({ children, className, onDismiss, ...props }: InfoCardDismissProps) => {
  const { onDismiss: contextDismiss } = useContext(InfoCardContext);

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    onDismiss?.();
    contextDismiss();
  };

  return (
    <div className={cn("cursor-pointer", className)} onClick={handleClick} {...props}>
      {children}
    </div>
  );
});
InfoCardDismiss.displayName = "InfoCardDismiss";

const InfoCardAction = React.memo(({ children, className, ...props }: InfoCardActionProps) => {
  return (
    <div className={cn("", className)} {...props}>
      {children}
    </div>
  );
});
InfoCardAction.displayName = "InfoCardAction";

const InfoCardMedia = ({
  media = [],
  className,
  loading,
  shrinkHeight = 75,
  expandHeight = 150,
  fadeToClassName = "to-white",
  ...props
}: InfoCardMediaProps) => {
  const { isHovered } = useContext(InfoCardContext);
  const { setAllImagesLoaded } = useContext(InfoCardImageContext);
  const [isOverflowVisible, setIsOverflowVisible] = useState(false);
  const loadedMedia = useRef(new Set<string>());

  const handleMediaLoad = (mediaSrc: string) => {
    loadedMedia.current.add(mediaSrc);

    if (loadedMedia.current.size === Math.min(3, media.slice(0, 3).length)) {
      setAllImagesLoaded(true);
    }
  };

  const processedMedia = useMemo(
    () =>
      media.map((item) => ({
        ...item,
        type: item.type ?? "image",
      })),
    [media],
  );

  const displayMedia = useMemo(() => processedMedia.slice(0, 3), [processedMedia]);

  useEffect(() => {
    if (media.length > 0) {
      setAllImagesLoaded(false);
      loadedMedia.current.clear();
    } else {
      setAllImagesLoaded(true);
    }
  }, [media.length, setAllImagesLoaded]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (isHovered) {
      timeoutId = setTimeout(() => {
        setIsOverflowVisible(true);
      }, 100);
    } else {
      setIsOverflowVisible(false);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isHovered]);

  const mediaCount = displayMedia.length;

  const getRotation = (index: number) => {
    if (!isHovered || mediaCount === 1) {
      return 0;
    }

    return (index - (mediaCount === 2 ? 0.5 : 1)) * 8;
  };

  const getTranslateX = (index: number) => {
    if (!isHovered || mediaCount === 1) {
      return 0;
    }

    return (index - (mediaCount === 2 ? 0.5 : 1)) * 34;
  };

  const getTranslateY = (index: number) => {
    if (!isHovered) {
      return 0;
    }

    if (mediaCount === 1) {
      return -10;
    }

    return index === 0 ? -20 : index === 1 ? -10 : 0;
  };

  const getScale = (index: number) => {
    if (!isHovered) {
      return 1;
    }

    return mediaCount === 1 ? 1 : 0.92 + index * 0.05;
  };

  return (
    <InfoCardImageContext.Provider value={{ handleMediaLoad, setAllImagesLoaded }}>
      <motion.div
        animate={{
          height: media.length > 0 ? (isHovered ? expandHeight : shrinkHeight) : "auto",
        }}
        className={cn("relative mt-2 rounded-md", className)}
        style={{ overflow: isOverflowVisible ? "visible" : "hidden" }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 30,
          duration: 0.3,
        }}
        {...props}
      >
        <div className={cn("relative", media.length > 0 ? { height: shrinkHeight } : "h-auto")}>
          {displayMedia.map((item, index) => {
            const { type, src, alt, className: itemClassName, ...mediaProps } = item;

            return (
              <motion.div
                key={`${src}-${index}`}
                animate={{
                  rotateZ: getRotation(index),
                  x: getTranslateX(index),
                  y: getTranslateY(index),
                  scale: getScale(index),
                }}
                className="absolute w-full"
                style={{ zIndex: displayMedia.length - index }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                }}
              >
                {type === "video" ? (
                  <video
                    className={cn(
                      "w-full rounded-md border border-gray-200 object-cover shadow-lg",
                      itemClassName,
                    )}
                    muted
                    onLoadedData={() => handleMediaLoad(src)}
                    playsInline
                    preload="metadata"
                    src={src}
                    {...(mediaProps as React.VideoHTMLAttributes<HTMLVideoElement>)}
                  />
                ) : (
                  <img
                    alt={alt ?? ""}
                    className={cn(
                      "w-full rounded-md border border-gray-200 object-cover shadow-lg",
                      itemClassName,
                    )}
                    loading={loading}
                    onLoad={() => handleMediaLoad(src)}
                    src={src}
                    {...(mediaProps as React.ImgHTMLAttributes<HTMLImageElement>)}
                  />
                )}
              </motion.div>
            );
          })}
        </div>

        <motion.div
          animate={{ opacity: isHovered ? 0 : 1 }}
          className={cn("absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent", fadeToClassName)}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30,
            duration: 0.3,
          }}
        />
      </motion.div>
    </InfoCardImageContext.Provider>
  );
};

export {
  InfoCard,
  InfoCardAction,
  InfoCardContent,
  InfoCardDescription,
  InfoCardDismiss,
  InfoCardFooter,
  InfoCardMedia,
  InfoCardTitle,
};
