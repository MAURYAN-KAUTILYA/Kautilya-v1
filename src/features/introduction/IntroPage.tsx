import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";
import {
  Doc0HeroSection,
  Doc1WhatIsSection,
  Doc2ModelsSection,
  Doc3IdeCliSection,
  Doc4DocsSection,
  Doc5CommunitySection,
  Doc6WalletSection,
  LandingModal,
} from "./IntroLandingSections";
import {
  getFeatureModalContent,
  getTribunalModalContent,
  landingContent,
  type FeatureModalKey,
} from "./landing-content";
import "./intro-cinematic.css";

type IntroPhase = "symbol" | "zoom" | "reveal";
type SessionState = "checking" | "guest" | "member";
type ActiveModal = "tribunal" | FeatureModalKey | null;

const SYMBOL_STAGE_MS = 1050;
const REVEAL_STAGE_MS = 2580;

export default function IntroPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<IntroPhase>("symbol");
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const originalOverflowRef = useRef({
    html: "",
    body: "",
  });
  const displayPhase: IntroPhase = prefersReducedMotion ? "reveal" : phase;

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

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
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
      } else {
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

  const handleOpenFeatureModal = (key: FeatureModalKey) => {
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

  return (
    <main className="intro-landing-page">
      <Doc0HeroSection phase={displayPhase} sessionState={sessionState} onEntryAction={handleEntryAction} />

      <div className="intro-landing-main">
        <Doc1WhatIsSection onEntryAction={handleEntryAction} sessionState={sessionState} />
        <Doc2ModelsSection onOpenTribunal={handleOpenTribunal} />
        <Doc3IdeCliSection />
        <Doc4DocsSection
          modalKey="docs"
          onEntryAction={handleEntryAction}
          onOpenFeatureModal={handleOpenFeatureModal}
          section={landingContent.doc4}
          sessionState={sessionState}
        />
        <Doc5CommunitySection
          modalKey="community"
          onEntryAction={handleEntryAction}
          onOpenFeatureModal={handleOpenFeatureModal}
          section={landingContent.doc5}
          sessionState={sessionState}
        />
        <Doc6WalletSection
          modalKey="wallet"
          onEntryAction={handleEntryAction}
          onOpenFeatureModal={handleOpenFeatureModal}
          section={landingContent.doc6}
          sessionState={sessionState}
        />
      </div>

      <LandingModal
        content={modalContent}
        modalType={activeModal}
        onClose={handleCloseModal}
        onPrimaryAction={activeModal && activeModal !== "tribunal" ? handleModalPrimaryAction : null}
      />
    </main>
  );
}
