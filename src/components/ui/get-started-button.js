import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export function GetStartedButton({ className = "", disabled, onClick, type = "button", "aria-label": ariaLabel = "Get Started", label = "Get Started", }) {
    return (_jsxs(Button, { "aria-label": ariaLabel, className: `group relative overflow-hidden ${className}`.trim(), disabled: disabled, onClick: onClick, size: "lg", type: type, children: [_jsx("span", { className: "mr-8 transition-opacity duration-500 group-hover:opacity-0", children: label }), _jsx("i", { className: "absolute right-1 top-1 bottom-1 z-10 grid w-1/4 place-items-center rounded-sm bg-primary-foreground/15 text-black-500 transition-all duration-500 group-hover:w-[calc(100%-0.5rem)] group-active:scale-95", children: _jsx(ChevronRight, { size: 16, strokeWidth: 2, "aria-hidden": "true" }) })] }));
}
