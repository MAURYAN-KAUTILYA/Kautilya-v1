import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useMemo, useRef } from "react";
import { ArrowRight, BookOpen, Command, Globe, LayoutDashboard, ShieldCheck, Sparkles, WandSparkles, } from "lucide-react";
import KautilyaLogo from "@/components/KautilyaLogo";
import CircularTestimonials from "@/components/ui/circular-testimonials";
import { GlowCard } from "@/components/ui/spotlight-card";
import { GetStartedButton } from "@/components/ui/get-started-button";
import SectionWithMockup from "@/components/ui/section-with-mockup";
import IntroShaderLines from "./IntroShaderLines";
import { landingContent, } from "./landing-content";
function resolveIcon(icon) {
    const className = "intro-icon";
    switch (icon) {
        case "layoutDashboard":
            return _jsx(LayoutDashboard, { className: className, size: 18 });
        case "shield":
            return _jsx(ShieldCheck, { className: className, size: 18 });
        case "globe":
            return _jsx(Globe, { className: className, size: 18 });
        case "wandSparkles":
            return _jsx(WandSparkles, { className: className, size: 18 });
        case "command":
            return _jsx(Command, { className: className, size: 18 });
        case "bookOpen":
            return _jsx(BookOpen, { className: className, size: 18 });
        case "sparkles":
        default:
            return _jsx(Sparkles, { className: className, size: 18 });
    }
}
function renderCta(cta, onEntryAction, onOpenFeatureModal) {
    const className = cta.variant === "primary" ? "intro-btn intro-btn--primary" : "intro-btn intro-btn--secondary";
    if (cta.actionType === "entry") {
        return (_jsxs("button", { className: className, onClick: onEntryAction, type: "button", children: [_jsx("span", { children: cta.label }), _jsx(ArrowRight, { size: 16 })] }, cta.label));
    }
    if (cta.actionType === "anchor") {
        return (_jsx("a", { className: className, href: `#${cta.target}`, children: _jsx("span", { children: cta.label }) }, cta.label));
    }
    return (_jsxs("button", { className: className, onClick: () => onOpenFeatureModal?.(cta.target), type: "button", children: [_jsx("span", { children: cta.label }), _jsx(ArrowRight, { size: 16 })] }, cta.label));
}
function MediaPlaceholder({ content, compact = false, }) {
    return (_jsx("aside", { "aria-label": `${content.title} mockup placeholder`, className: `intro-media-slot${compact ? " intro-media-slot--compact" : ""}`, children: _jsx(SectionWithMockup, { accentLabel: content.accentLabel, className: "intro-media-slot__mockup", compact: compact, description: content.description, eyebrow: content.eyebrow, primaryImageSrc: content.primaryImageSrc, secondaryImageSrc: content.secondaryImageSrc, title: content.title }) }));
}
function ModelCard({ model, onOpenTribunal, }) {
    return (_jsxs(GlowCard, { className: "intro-model-card intro-spotlight-card", customSize: true, glowColor: "purple", children: [_jsxs("div", { className: "intro-model-card__top", children: [_jsx("span", { className: "intro-badge", children: model.name }), _jsx("button", { className: "intro-badge-button", onClick: onOpenTribunal, type: "button", children: model.tribunalBadge })] }), _jsx("div", { className: "intro-model-card__media", children: _jsx("img", { alt: model.title, className: "intro-model-card__image", loading: "lazy", src: model.image }) }), _jsxs("div", { className: "intro-model-card__copy", children: [_jsx("p", { className: "intro-card-kicker", children: model.eyebrow }), _jsx("h3", { children: model.title }), _jsx("p", { className: "intro-model-card__summary", children: model.summary }), _jsx("p", { children: model.body })] }), _jsx("p", { className: "intro-model-card__footer", children: model.footer })] }));
}
export function Doc0HeroSection({ phase, sessionState, onEntryAction }) {
    const { doc0 } = landingContent;
    return (_jsx("section", { className: `intro-doc0 intro-doc0--${phase}`, id: "top", children: _jsx("div", { className: "intro-doc0__sticky", children: _jsxs("div", { className: `intro-cinematic intro-cinematic--${phase}`, children: [_jsxs("div", { className: "intro-cinematic__stage", "aria-hidden": phase === "reveal", children: [_jsxs("div", { className: "intro-cinematic__zoom-track", "aria-hidden": "true", children: [_jsx("span", { className: "intro-cinematic__zoom-line-glow" }), _jsx("span", { className: "intro-cinematic__zoom-line-core" })] }), _jsx("div", { className: "intro-cinematic__mark-shell", children: _jsx(KautilyaLogo, { className: "intro-cinematic__mark", size: 260 }) })] }), _jsxs("div", { className: "intro-cinematic__reveal", "aria-hidden": phase === "symbol", children: [phase !== "symbol" ? _jsx(IntroShaderLines, { className: "intro-cinematic__shader" }) : null, _jsx(GetStartedButton, { "aria-label": "Get started", className: "intro-cinematic__corner-cta intro-cinematic__corner-cta--button", disabled: sessionState === "checking", label: "Get started", onClick: onEntryAction }), _jsxs("div", { className: "intro-doc0__title-block", children: [_jsx("p", { className: "intro-doc0__eyebrow", children: doc0.eyebrow }), _jsxs("p", { className: "intro-doc0__title", children: [_jsx("span", { className: "intro-doc0__title-primary", children: doc0.titlePrimary }), _jsx("span", { className: "intro-doc0__title-accent", children: doc0.titleAccent })] }), _jsx("p", { className: "intro-doc0__subtitle", children: doc0.subtitle }), _jsx("a", { className: "intro-doc0__scroll-link", href: `#${landingContent.doc1.id}`, children: doc0.scrollLabel })] })] })] }) }) }));
}
export function Doc1WhatIsSection({ onEntryAction }) {
    const { doc1 } = landingContent;
    const headingId = useId();
    return (_jsxs("section", { className: "intro-doc-section intro-doc-section--hero", id: doc1.id, "aria-labelledby": headingId, children: [_jsxs("div", { className: "intro-doc-grid", children: [_jsxs("div", { className: "intro-doc-copy", children: [_jsx("p", { className: "intro-section-kicker", children: doc1.kicker }), _jsx("h1", { id: headingId, className: "intro-section-heading intro-section-heading--hero", children: doc1.headline }), _jsx("p", { className: "intro-section-subheading", children: doc1.subheadline }), _jsx("p", { className: "intro-section-body", children: doc1.pitch }), _jsx("div", { className: "intro-cta-row", children: doc1.ctas.map((cta) => renderCta(cta, onEntryAction)) }), _jsx("ul", { className: "intro-feature-points", children: doc1.heroBullets.map((bullet) => (_jsxs("li", { children: [_jsx("span", { className: "intro-feature-points__icon", children: resolveIcon(bullet.icon) }), _jsxs("div", { children: [_jsx("strong", { children: bullet.title }), _jsx("p", { children: bullet.body })] })] }, bullet.title))) }), _jsx("p", { className: "intro-safety-microcopy", children: "Built with Chanakya Niti-inspired ethics - safety-first by design." })] }), _jsx(MediaPlaceholder, { content: doc1.mediaPlaceholder })] }), _jsx("div", { className: "intro-card-row", children: doc1.cards.map((card) => (_jsxs(GlowCard, { className: "intro-surface-card intro-spotlight-card", customSize: true, glowColor: "orange", children: [_jsx("div", { className: "intro-surface-card__icon", children: resolveIcon(card.icon) }), _jsx("h3", { children: card.title }), _jsx("p", { children: card.body })] }, card.title))) }), _jsx("div", { className: "intro-stat-row", children: doc1.stats.map((stat) => (_jsxs(GlowCard, { className: "intro-stat-card intro-spotlight-card", customSize: true, glowColor: "blue", children: [_jsx("strong", { children: stat.value }), _jsx("span", { children: stat.label }), _jsx("p", { children: stat.detail })] }, `${stat.value}-${stat.label}`))) }), _jsx(CircularTestimonials, { autoplay: true, className: "intro-testimonial-panel intro-spotlight-card", colors: {
                    name: "#F8FAFC",
                    designation: "rgba(255,255,255,0.64)",
                    testimony: "rgba(232,239,247,0.88)",
                    arrowBackground: "rgba(255,255,255,0.08)",
                    arrowForeground: "#FFF7ED",
                    arrowHoverBackground: "rgba(249,115,22,0.86)",
                }, fontSizes: {
                    name: "clamp(28px, 4vw, 42px)",
                    designation: "0.95rem",
                    quote: "1.05rem",
                }, testimonials: doc1.testimonials })] }));
}
export function Doc2ModelsSection({ onOpenTribunal }) {
    const { doc2 } = landingContent;
    const headingId = useId();
    return (_jsxs("section", { className: "intro-doc-section", id: doc2.id, "aria-labelledby": headingId, children: [_jsxs("div", { className: "intro-doc-grid", children: [_jsxs("div", { className: "intro-doc-copy", children: [_jsx("p", { className: "intro-section-kicker", children: doc2.kicker }), _jsx("h2", { id: headingId, className: "intro-section-heading", children: doc2.heading }), _jsx("p", { className: "intro-section-body", children: doc2.intro }), _jsxs(GlowCard, { className: "intro-tribunal-panel intro-spotlight-card", customSize: true, glowColor: "green", children: [_jsxs("div", { className: "intro-tribunal-panel__header", children: [_jsx("span", { className: "intro-badge", children: "Tribunal Runs" }), _jsx("button", { className: "intro-badge-button", onClick: onOpenTribunal, type: "button", children: "Open Tribunal" })] }), _jsx("p", { children: doc2.tribunal.summary }), _jsx("ul", { className: "intro-list", children: doc2.tribunal.coverage.map((item) => (_jsx("li", { children: item }, item))) }), _jsx("p", { className: "intro-tribunal-panel__line", children: doc2.tribunal.marketingLine })] })] }), _jsx(MediaPlaceholder, { content: doc2.mediaPlaceholder })] }), _jsx("div", { className: "intro-model-grid", children: doc2.models.map((model) => (_jsx(ModelCard, { model: model, onOpenTribunal: onOpenTribunal }, model.id))) })] }));
}
export function Doc3IdeCliSection() {
    const { doc3 } = landingContent;
    const headingId = useId();
    return (_jsx("section", { className: "intro-doc-section", id: doc3.id, "aria-labelledby": headingId, children: _jsxs("div", { className: "intro-doc-grid", children: [_jsxs("div", { className: "intro-doc-copy", children: [_jsx("p", { className: "intro-section-kicker", children: doc3.kicker }), _jsx("h2", { id: headingId, className: "intro-section-heading", children: doc3.heading }), _jsx("p", { className: "intro-section-body", children: doc3.intro }), _jsx("div", { className: "intro-group-list", children: doc3.featureGroups.map((group) => (_jsxs(GlowCard, { className: "intro-group-card intro-spotlight-card", customSize: true, glowColor: "orange", children: [_jsxs("div", { className: "intro-group-card__head", children: [_jsx("span", { className: "intro-group-card__icon", children: resolveIcon(group.icon) }), _jsx("h3", { children: group.title })] }), _jsx("ul", { className: "intro-list", children: group.points.map((point) => (_jsx("li", { children: point }, point))) })] }, group.title))) }), _jsx("p", { className: "intro-value-line", children: doc3.valueLine })] }), _jsx(MediaPlaceholder, { content: doc3.mediaPlaceholder })] }) }));
}
function FeatureModalSection({ section, modalKey, onEntryAction, onOpenFeatureModal, }) {
    const headingId = useId();
    return (_jsx("section", { className: "intro-doc-section intro-doc-section--compact", id: section.id, "aria-labelledby": headingId, children: _jsxs("div", { className: "intro-doc-grid", children: [_jsxs("div", { className: "intro-doc-copy", children: [_jsx("p", { className: "intro-section-kicker", children: section.kicker }), _jsx("h2", { id: headingId, className: "intro-section-heading", children: section.heading }), _jsx("p", { className: "intro-section-body", children: section.description }), _jsx("ul", { className: "intro-list intro-list--spacious", children: section.points.map((point) => (_jsx("li", { children: point }, point))) }), _jsx("div", { className: "intro-cta-row", children: section.ctas.map((cta) => renderCta(cta, onEntryAction, onOpenFeatureModal)) })] }), _jsx(MediaPlaceholder, { content: section.mediaPlaceholder, compact: modalKey === "docs" })] }) }));
}
export function Doc4DocsSection(props) {
    return _jsx(FeatureModalSection, { ...props });
}
export function Doc5CommunitySection(props) {
    return _jsx(FeatureModalSection, { ...props });
}
export function Doc6WalletSection(props) {
    return _jsx(FeatureModalSection, { ...props });
}
export function LandingModal({ modalType, content, onClose, onPrimaryAction, }) {
    const titleId = useId();
    const dialogRef = useRef(null);
    const closeButtonRef = useRef(null);
    const lastFocusedRef = useRef(null);
    useEffect(() => {
        if (!content) {
            return;
        }
        lastFocusedRef.current = document.activeElement;
        closeButtonRef.current?.focus();
        const handleKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onClose();
                return;
            }
            if (event.key !== "Tab" || !dialogRef.current) {
                return;
            }
            const focusables = Array.from(dialogRef.current.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
            if (focusables.length === 0) {
                return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;
            if (event.shiftKey && active === first) {
                event.preventDefault();
                last.focus();
            }
            else if (!event.shiftKey && active === last) {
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
    return (_jsx("div", { className: "intro-modal-backdrop", onClick: onClose, children: _jsxs("div", { "aria-labelledby": titleId, "aria-modal": "true", className: "intro-modal", onClick: (event) => event.stopPropagation(), ref: dialogRef, role: "dialog", children: [_jsxs("div", { className: "intro-modal__top", children: [_jsx("span", { className: "intro-badge", children: content.eyebrow }), _jsx("button", { className: "intro-modal__close", onClick: onClose, ref: closeButtonRef, type: "button", children: "Close" })] }), _jsx("h3", { id: titleId, children: content.title }), _jsx("p", { children: content.description }), _jsx("ul", { className: "intro-list intro-list--spacious", children: content.bullets.map((bullet) => (_jsx("li", { children: bullet }, bullet))) }), _jsxs("div", { className: "intro-modal__actions", children: [_jsx("button", { className: "intro-btn intro-btn--secondary", onClick: onClose, type: "button", children: content.secondaryLabel ?? "Close" }), onPrimaryAction ? (_jsxs("button", { className: "intro-btn intro-btn--primary", onClick: onPrimaryAction, type: "button", children: [_jsx("span", { children: primaryLabel }), _jsx(ArrowRight, { size: 16 })] })) : (_jsx("button", { className: "intro-btn intro-btn--primary", onClick: onClose, type: "button", children: primaryLabel }))] })] }) }));
}
