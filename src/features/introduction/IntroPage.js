import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";
import { Doc0HeroSection, Doc1WhatIsSection, Doc2ModelsSection, Doc3IdeCliSection, Doc4DocsSection, Doc5CommunitySection, Doc6WalletSection, LandingModal, } from "./IntroLandingSections";
import { getFeatureModalContent, getTribunalModalContent, landingContent, } from "./landing-content";
import "./intro-cinematic.css";
const SYMBOL_STAGE_MS = 1050;
const REVEAL_STAGE_MS = 2580;
export default function IntroPage() {
    const navigate = useNavigate();
    const prefersReducedMotion = useReducedMotion() ?? false;
    const [phase, setPhase] = useState("symbol");
    const [sessionState, setSessionState] = useState("checking");
    const [activeModal, setActiveModal] = useState(null);
    const originalOverflowRef = useRef({
        html: "",
        body: "",
    });
    const displayPhase = prefersReducedMotion ? "reveal" : phase;
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }, []);
    useEffect(() => {
        originalOverflowRef.current = {
            html: document.documentElement.style.overflow,
            body: document.body.style.overflow,
        };
        return () => {
            document.documentElement.style.overflow = originalOverflowRef.current.html;
            document.body.style.overflow = originalOverflowRef.current.body;
        };
    }, []);
    useEffect(() => {
        if (displayPhase !== "reveal") {
            document.documentElement.style.overflow = "hidden";
            document.body.style.overflow = "hidden";
            return;
        }
        document.documentElement.style.overflow = originalOverflowRef.current.html;
        document.body.style.overflow = originalOverflowRef.current.body;
    }, [displayPhase]);
    useEffect(() => {
        if (prefersReducedMotion) {
            return;
        }
        const zoomTimer = window.setTimeout(() => setPhase("zoom"), SYMBOL_STAGE_MS);
        const revealTimer = window.setTimeout(() => setPhase("reveal"), REVEAL_STAGE_MS);
        return () => {
            window.clearTimeout(zoomTimer);
            window.clearTimeout(revealTimer);
        };
    }, [prefersReducedMotion]);
    useEffect(() => {
        let mounted = true;
        supabase.auth.getSession().then(({ data }) => {
            if (!mounted) {
                return;
            }
            setSessionState(data.session ? "member" : "guest");
        });
        const { data: { subscription }, } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            setSessionState(nextSession ? "member" : "guest");
        });
        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);
    useEffect(() => {
        const previousTitle = document.title;
        const existingMeta = document.querySelector('meta[name="description"]');
        const previousDescription = existingMeta?.getAttribute("content") ?? "";
        let meta = existingMeta;
        if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
        }
        document.title = landingContent.seo.title;
        meta.setAttribute("content", landingContent.seo.description);
        return () => {
            document.title = previousTitle;
            if (existingMeta) {
                existingMeta.setAttribute("content", previousDescription);
            }
            else {
                meta?.remove();
            }
        };
    }, []);
    const handleEntryAction = () => {
        navigate(sessionState === "member" ? "/dashboard" : "/login");
    };
    const handleOpenTribunal = () => {
        setActiveModal("tribunal");
    };
    const handleOpenFeatureModal = (key) => {
        setActiveModal(key);
    };
    const handleCloseModal = () => {
        setActiveModal(null);
    };
    const handleModalPrimaryAction = () => {
        handleCloseModal();
        handleEntryAction();
    };
    const modalContent = useMemo(() => {
        if (activeModal === "tribunal") {
            return getTribunalModalContent();
        }
        if (activeModal) {
            return getFeatureModalContent(activeModal);
        }
        return null;
    }, [activeModal]);
    return (_jsxs("main", { className: "intro-landing-page", children: [_jsx(Doc0HeroSection, { phase: displayPhase, sessionState: sessionState, onEntryAction: handleEntryAction }), _jsxs("div", { className: "intro-landing-main", children: [_jsx(Doc1WhatIsSection, { onEntryAction: handleEntryAction, sessionState: sessionState }), _jsx(Doc2ModelsSection, { onOpenTribunal: handleOpenTribunal }), _jsx(Doc3IdeCliSection, {}), _jsx(Doc4DocsSection, { modalKey: "docs", onEntryAction: handleEntryAction, onOpenFeatureModal: handleOpenFeatureModal, section: landingContent.doc4, sessionState: sessionState }), _jsx(Doc5CommunitySection, { modalKey: "community", onEntryAction: handleEntryAction, onOpenFeatureModal: handleOpenFeatureModal, section: landingContent.doc5, sessionState: sessionState }), _jsx(Doc6WalletSection, { modalKey: "wallet", onEntryAction: handleEntryAction, onOpenFeatureModal: handleOpenFeatureModal, section: landingContent.doc6, sessionState: sessionState })] }), _jsx(LandingModal, { content: modalContent, modalType: activeModal, onClose: handleCloseModal, onPrimaryAction: activeModal && activeModal !== "tribunal" ? handleModalPrimaryAction : null })] }));
}
