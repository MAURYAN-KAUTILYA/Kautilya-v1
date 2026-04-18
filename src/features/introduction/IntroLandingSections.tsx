import { useEffect, useId, useMemo, useRef } from "react";
import {
  ArrowRight,
  BookOpen,
  Command,
  Globe,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import KautilyaLogo from "@/components/KautilyaLogo";
import CircularTestimonials from "@/components/ui/circular-testimonials";
import { GlowCard } from "@/components/ui/spotlight-card";
import { GetStartedButton } from "@/components/ui/get-started-button";
import SectionWithMockup from "@/components/ui/section-with-mockup";
import IntroShaderLines from "./IntroShaderLines";
import {
  landingContent,
  type FeatureModalKey,
  type IconKey,
  type LandingCta,
  type MarketingDocContent,
  type ModelCardContent,
} from "./landing-content";

type IntroPhase = "symbol" | "zoom" | "reveal";
type SessionState = "checking" | "guest" | "member";

type ModalType = "tribunal" | FeatureModalKey;

type Doc0HeroSectionProps = {
  phase: IntroPhase;
  sessionState: SessionState;
  onEntryAction: () => void;
};

type SharedEntryProps = {
  sessionState: SessionState;
  onEntryAction: () => void;
};

type FeatureModalSectionProps = SharedEntryProps & {
  section: MarketingDocContent;
  modalKey: FeatureModalKey;
  onOpenFeatureModal: (key: FeatureModalKey) => void;
};

type ModalDescriptor = {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  primaryLabel: string;
  secondaryLabel?: string;
};

type LandingModalProps = {
  modalType: ModalType | null;
  content: ModalDescriptor | null;
  onClose: () => void;
  onPrimaryAction?: (() => void) | null;
};

function resolveIcon(icon: IconKey) {
  const className = "intro-icon";

  switch (icon) {
    case "layoutDashboard":
      return <LayoutDashboard className={className} size={18} />;
    case "shield":
      return <ShieldCheck className={className} size={18} />;
    case "globe":
      return <Globe className={className} size={18} />;
    case "wandSparkles":
      return <WandSparkles className={className} size={18} />;
    case "command":
      return <Command className={className} size={18} />;
    case "bookOpen":
      return <BookOpen className={className} size={18} />;
    case "sparkles":
    default:
      return <Sparkles className={className} size={18} />;
  }
}

function renderCta(
  cta: LandingCta,
  onEntryAction: () => void,
  onOpenFeatureModal?: (key: FeatureModalKey) => void,
) {
  const className =
    cta.variant === "primary" ? "intro-btn intro-btn--primary" : "intro-btn intro-btn--secondary";

  if (cta.actionType === "entry") {
    return (
      <button className={className} key={cta.label} onClick={onEntryAction} type="button">
        <span>{cta.label}</span>
        <ArrowRight size={16} />
      </button>
    );
  }

  if (cta.actionType === "anchor") {
    return (
      <a className={className} href={`#${cta.target}`} key={cta.label}>
        <span>{cta.label}</span>
      </a>
    );
  }

  return (
    <button
      className={className}
      key={cta.label}
      onClick={() => onOpenFeatureModal?.(cta.target as FeatureModalKey)}
      type="button"
    >
      <span>{cta.label}</span>
      <ArrowRight size={16} />
    </button>
  );
}

function MediaPlaceholder({
  content,
  compact = false,
}: {
  content: {
    eyebrow: string;
    accentLabel: string;
    title: string;
    description: string;
    primaryImageSrc: string;
    secondaryImageSrc: string;
  };
  compact?: boolean;
}) {
  return (
    <aside
      aria-label={`${content.title} mockup placeholder`}
      className={`intro-media-slot${compact ? " intro-media-slot--compact" : ""}`}
    >
      <SectionWithMockup
        accentLabel={content.accentLabel}
        className="intro-media-slot__mockup"
        compact={compact}
        description={content.description}
        eyebrow={content.eyebrow}
        primaryImageSrc={content.primaryImageSrc}
        secondaryImageSrc={content.secondaryImageSrc}
        title={content.title}
      />
    </aside>
  );
}

function ModelCard({
  model,
  onOpenTribunal,
}: {
  model: ModelCardContent;
  onOpenTribunal: () => void;
}) {
  return (
    <GlowCard className="intro-model-card intro-spotlight-card" customSize glowColor="purple">
      <div className="intro-model-card__top">
        <span className="intro-badge">{model.name}</span>
        <button className="intro-badge-button" onClick={onOpenTribunal} type="button">
          {model.tribunalBadge}
        </button>
      </div>

      <div className="intro-model-card__media">
        <img
          alt={model.title}
          className="intro-model-card__image"
          loading="lazy"
          src={model.image}
        />
      </div>

      <div className="intro-model-card__copy">
        <p className="intro-card-kicker">{model.eyebrow}</p>
        <h3>{model.title}</h3>
        <p className="intro-model-card__summary">{model.summary}</p>
        <p>{model.body}</p>
      </div>

      <p className="intro-model-card__footer">{model.footer}</p>
    </GlowCard>
  );
}

export function Doc0HeroSection({ phase, sessionState, onEntryAction }: Doc0HeroSectionProps) {
  const { doc0 } = landingContent;

  return (
    <section className={`intro-doc0 intro-doc0--${phase}`} id="top">
      <div className="intro-doc0__sticky">
        <div className={`intro-cinematic intro-cinematic--${phase}`}>
          <div className="intro-cinematic__stage" aria-hidden={phase === "reveal"}>
            <div className="intro-cinematic__zoom-track" aria-hidden="true">
              <span className="intro-cinematic__zoom-line-glow" />
              <span className="intro-cinematic__zoom-line-core" />
            </div>
            <div className="intro-cinematic__mark-shell">
              <KautilyaLogo className="intro-cinematic__mark" size={260} />
            </div>
          </div>

          <div className="intro-cinematic__reveal" aria-hidden={phase === "symbol"}>
            {phase !== "symbol" ? <IntroShaderLines className="intro-cinematic__shader" /> : null}

            <GetStartedButton
              aria-label="Get started"
              className="intro-cinematic__corner-cta intro-cinematic__corner-cta--button"
              disabled={sessionState === "checking"}
              label="Get started"
              onClick={onEntryAction}
            />

            <div className="intro-doc0__title-block">
              <p className="intro-doc0__eyebrow">{doc0.eyebrow}</p>
              <p className="intro-doc0__title">
                <span className="intro-doc0__title-primary">{doc0.titlePrimary}</span>
                <span className="intro-doc0__title-accent">{doc0.titleAccent}</span>
              </p>
              <p className="intro-doc0__subtitle">{doc0.subtitle}</p>
              <a className="intro-doc0__scroll-link" href={`#${landingContent.doc1.id}`}>
                {doc0.scrollLabel}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Doc1WhatIsSection({ onEntryAction }: SharedEntryProps) {
  const { doc1 } = landingContent;
  const headingId = useId();

  return (
    <section className="intro-doc-section intro-doc-section--hero" id={doc1.id} aria-labelledby={headingId}>
      <div className="intro-doc-grid">
        <div className="intro-doc-copy">
          <p className="intro-section-kicker">{doc1.kicker}</p>
          <h1 id={headingId} className="intro-section-heading intro-section-heading--hero">
            {doc1.headline}
          </h1>
          <p className="intro-section-subheading">{doc1.subheadline}</p>
          <p className="intro-section-body">{doc1.pitch}</p>

          <div className="intro-cta-row">
            {doc1.ctas.map((cta) => renderCta(cta, onEntryAction))}
          </div>

          <ul className="intro-feature-points">
            {doc1.heroBullets.map((bullet) => (
              <li key={bullet.title}>
                <span className="intro-feature-points__icon">{resolveIcon(bullet.icon)}</span>
                <div>
                  <strong>{bullet.title}</strong>
                  <p>{bullet.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="intro-safety-microcopy">
            Built with Chanakya Niti-inspired ethics - safety-first by design.
          </p>
        </div>

        <MediaPlaceholder content={doc1.mediaPlaceholder} />
      </div>

      <div className="intro-card-row">
        {doc1.cards.map((card) => (
          <GlowCard
            className="intro-surface-card intro-spotlight-card"
            customSize
            glowColor="orange"
            key={card.title}
          >
            <div className="intro-surface-card__icon">{resolveIcon(card.icon)}</div>
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </GlowCard>
        ))}
      </div>

      <div className="intro-stat-row">
        {doc1.stats.map((stat) => (
          <GlowCard
            className="intro-stat-card intro-spotlight-card"
            customSize
            glowColor="blue"
            key={`${stat.value}-${stat.label}`}
          >
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
            <p>{stat.detail}</p>
          </GlowCard>
        ))}
      </div>

      <CircularTestimonials
        autoplay
        className="intro-testimonial-panel intro-spotlight-card"
        colors={{
          name: "#F8FAFC",
          designation: "rgba(255,255,255,0.64)",
          testimony: "rgba(232,239,247,0.88)",
          arrowBackground: "rgba(255,255,255,0.08)",
          arrowForeground: "#FFF7ED",
          arrowHoverBackground: "rgba(249,115,22,0.86)",
        }}
        fontSizes={{
          name: "clamp(28px, 4vw, 42px)",
          designation: "0.95rem",
          quote: "1.05rem",
        }}
        testimonials={doc1.testimonials}
      />
    </section>
  );
}

export function Doc2ModelsSection({ onOpenTribunal }: { onOpenTribunal: () => void }) {
  const { doc2 } = landingContent;
  const headingId = useId();

  return (
    <section className="intro-doc-section" id={doc2.id} aria-labelledby={headingId}>
      <div className="intro-doc-grid">
        <div className="intro-doc-copy">
          <p className="intro-section-kicker">{doc2.kicker}</p>
          <h2 id={headingId} className="intro-section-heading">
            {doc2.heading}
          </h2>
          <p className="intro-section-body">{doc2.intro}</p>

          <GlowCard className="intro-tribunal-panel intro-spotlight-card" customSize glowColor="green">
            <div className="intro-tribunal-panel__header">
              <span className="intro-badge">Tribunal Runs</span>
              <button className="intro-badge-button" onClick={onOpenTribunal} type="button">
                Open Tribunal
              </button>
            </div>
            <p>{doc2.tribunal.summary}</p>
            <ul className="intro-list">
              {doc2.tribunal.coverage.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="intro-tribunal-panel__line">{doc2.tribunal.marketingLine}</p>
          </GlowCard>
        </div>

        <MediaPlaceholder content={doc2.mediaPlaceholder} />
      </div>

      <div className="intro-model-grid">
        {doc2.models.map((model) => (
          <ModelCard key={model.id} model={model} onOpenTribunal={onOpenTribunal} />
        ))}
      </div>
    </section>
  );
}

export function Doc3IdeCliSection() {
  const { doc3 } = landingContent;
  const headingId = useId();

  return (
    <section className="intro-doc-section" id={doc3.id} aria-labelledby={headingId}>
      <div className="intro-doc-grid">
        <div className="intro-doc-copy">
          <p className="intro-section-kicker">{doc3.kicker}</p>
          <h2 id={headingId} className="intro-section-heading">
            {doc3.heading}
          </h2>
          <p className="intro-section-body">{doc3.intro}</p>

          <div className="intro-group-list">
            {doc3.featureGroups.map((group) => (
              <GlowCard
                className="intro-group-card intro-spotlight-card"
                customSize
                glowColor="orange"
                key={group.title}
              >
                <div className="intro-group-card__head">
                  <span className="intro-group-card__icon">{resolveIcon(group.icon)}</span>
                  <h3>{group.title}</h3>
                </div>
                <ul className="intro-list">
                  {group.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </GlowCard>
            ))}
          </div>

          <p className="intro-value-line">{doc3.valueLine}</p>
        </div>

        <MediaPlaceholder content={doc3.mediaPlaceholder} />
      </div>
    </section>
  );
}

function FeatureModalSection({
  section,
  modalKey,
  onEntryAction,
  onOpenFeatureModal,
}: FeatureModalSectionProps) {
  const headingId = useId();

  return (
    <section className="intro-doc-section intro-doc-section--compact" id={section.id} aria-labelledby={headingId}>
      <div className="intro-doc-grid">
        <div className="intro-doc-copy">
          <p className="intro-section-kicker">{section.kicker}</p>
          <h2 id={headingId} className="intro-section-heading">
            {section.heading}
          </h2>
          <p className="intro-section-body">{section.description}</p>

          <ul className="intro-list intro-list--spacious">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <div className="intro-cta-row">
            {section.ctas.map((cta) => renderCta(cta, onEntryAction, onOpenFeatureModal))}
          </div>
        </div>

        <MediaPlaceholder content={section.mediaPlaceholder} compact={modalKey === "docs"} />
      </div>
    </section>
  );
}

export function Doc4DocsSection(props: FeatureModalSectionProps) {
  return <FeatureModalSection {...props} />;
}

export function Doc5CommunitySection(props: FeatureModalSectionProps) {
  return <FeatureModalSection {...props} />;
}

export function Doc6WalletSection(props: FeatureModalSectionProps) {
  return <FeatureModalSection {...props} />;
}

export function LandingModal({
  modalType,
  content,
  onClose,
  onPrimaryAction,
}: LandingModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!content) {
      return;
    }

    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusables.length === 0) {
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("keydown", handleKey);
      lastFocusedRef.current?.focus?.();
    };
  }, [content, onClose]);

  const primaryLabel = useMemo(() => {
    if (!content) {
      return "";
    }

    return modalType === "tribunal" ? content.primaryLabel : content.primaryLabel;
  }, [content, modalType]);

  if (!content) {
    return null;
  }

  return (
    <div className="intro-modal-backdrop" onClick={onClose}>
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="intro-modal"
        onClick={(event) => event.stopPropagation()}
        ref={dialogRef}
        role="dialog"
      >
        <div className="intro-modal__top">
          <span className="intro-badge">{content.eyebrow}</span>
          <button className="intro-modal__close" onClick={onClose} ref={closeButtonRef} type="button">
            Close
          </button>
        </div>

        <h3 id={titleId}>{content.title}</h3>
        <p>{content.description}</p>

        <ul className="intro-list intro-list--spacious">
          {content.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>

        <div className="intro-modal__actions">
          <button className="intro-btn intro-btn--secondary" onClick={onClose} type="button">
            {content.secondaryLabel ?? "Close"}
          </button>
          {onPrimaryAction ? (
            <button className="intro-btn intro-btn--primary" onClick={onPrimaryAction} type="button">
              <span>{primaryLabel}</span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <button className="intro-btn intro-btn--primary" onClick={onClose} type="button">
              {primaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
