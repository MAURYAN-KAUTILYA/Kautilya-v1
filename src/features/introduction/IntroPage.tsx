import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import KautilyaLogo from "@/components/KautilyaLogo";
import { supabase } from "@/lib/supabaseClient";
import IntroShaderLines from "./IntroShaderLines";
import "./intro-cinematic.css";

type IntroPhase = "symbol" | "zoom" | "reveal";
type SessionState = "checking" | "guest" | "member";

const SYMBOL_STAGE_MS = 1050;
const REVEAL_STAGE_MS = 2580;

export default function IntroPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<IntroPhase>(prefersReducedMotion ? "reveal" : "symbol");
  const [sessionState, setSessionState] = useState<SessionState>("checking");

  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPhase("reveal");
      return;
    }

    setPhase("symbol");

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

  const handleGetStarted = () => {
    navigate(sessionState === "member" ? "/dashboard" : "/login");
  };

  return (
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

        <button
          className="intro-cinematic__corner-cta"
          disabled={sessionState === "checking"}
          onClick={handleGetStarted}
          type="button"
        >
          <span>Get started</span>
          <ArrowRight size={18} strokeWidth={2.2} />
        </button>

        <div className="intro-cinematic__content-shell">
          <h1 className="intro-cinematic__title">
            <span className="intro-cinematic__title-brand">KAUTILYA</span>
            <span className="intro-cinematic__title-code">CODE</span>
          </h1>
        </div>
      </div>
    </div>
  );
}
