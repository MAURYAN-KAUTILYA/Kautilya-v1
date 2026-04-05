import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import KautilyaLogo from "@/components/KautilyaLogo";
import { supabase } from "@/lib/supabaseClient";
import IntroShaderLines from "./IntroShaderLines";
import "./intro-cinematic.css";
const SYMBOL_STAGE_MS = 1050;
const REVEAL_STAGE_MS = 2580;
export default function IntroPage() {
    const navigate = useNavigate();
    const prefersReducedMotion = useReducedMotion() ?? false;
    const [phase, setPhase] = useState(prefersReducedMotion ? "reveal" : "symbol");
    const [sessionState, setSessionState] = useState("checking");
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
        const { data: { subscription }, } = supabase.auth.onAuthStateChange((_event, nextSession) => {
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
    return (_jsxs("div", { className: `intro-cinematic intro-cinematic--${phase}`, children: [_jsxs("div", { className: "intro-cinematic__stage", "aria-hidden": phase === "reveal", children: [_jsxs("div", { className: "intro-cinematic__zoom-track", "aria-hidden": "true", children: [_jsx("span", { className: "intro-cinematic__zoom-line-glow" }), _jsx("span", { className: "intro-cinematic__zoom-line-core" })] }), _jsx("div", { className: "intro-cinematic__mark-shell", children: _jsx(KautilyaLogo, { className: "intro-cinematic__mark", size: 260 }) })] }), _jsxs("div", { className: "intro-cinematic__reveal", "aria-hidden": phase === "symbol", children: [phase !== "symbol" ? _jsx(IntroShaderLines, { className: "intro-cinematic__shader" }) : null, _jsxs("button", { className: "intro-cinematic__corner-cta", disabled: sessionState === "checking", onClick: handleGetStarted, type: "button", children: [_jsx("span", { children: "Get started" }), _jsx(ArrowRight, { size: 18, strokeWidth: 2.2 })] }), _jsx("div", { className: "intro-cinematic__content-shell", children: _jsxs("h1", { className: "intro-cinematic__title", children: [_jsx("span", { className: "intro-cinematic__title-brand", children: "KAUTILYA" }), _jsx("span", { className: "intro-cinematic__title-code", children: "CODE" })] }) })] })] }));
}
