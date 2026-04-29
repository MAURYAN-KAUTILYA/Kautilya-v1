import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Editor } from "@monaco-editor/react";
import { ArrowRight, BookOpenText, Bot, Braces, Check, CheckSquare, ChevronDown, Clipboard, Code2, Copy, FileText, HelpCircle, Lightbulb, ListChecks, Mic, MicOff, PencilLine, Plus, Quote, Search, Settings2, ShieldAlert, Sparkles, StickyNote, Trash2, Wand2, } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, } from "react";
import { useNavigate } from "react-router-dom";
import KautilyaLogo from "@/components/KautilyaLogo";
import { useAppTheme } from "@/theme/AppThemeProvider";
import "./kautilya-docs.css";
const DRAFT_VERSION = 1;
const STORAGE_KEY = "kautilya.docs.draft.v1";
const EXPORT_KEY = "kautilya.docs.lastBuilderPackage.v1";
const BLOCK_DEFINITIONS = {
    phrase: {
        type: "phrase",
        label: "Phrase",
        description: "A short intent line that Builder can execute from.",
        starterTitle: "Core phrase",
        starterContent: "Build a focused feature that solves...",
        icon: Quote,
    },
    note: {
        type: "note",
        label: "Note",
        description: "Freeform context, constraints, reminders, and product truth.",
        starterTitle: "Context note",
        starterContent: "Important context: users need...",
        icon: StickyNote,
    },
    code: {
        type: "code",
        label: "Code",
        description: "Code reference or pseudo-code with an AI notification marker.",
        starterTitle: "Code reference",
        starterContent: "function planFeature() {\n  // Add the implementation idea here.\n}",
        icon: Code2,
    },
    report: {
        type: "report",
        label: "Report",
        description: "Summaries, findings, and formal implementation reports.",
        starterTitle: "Report outline",
        starterContent: "Summary:\nFindings:\nRecommended path:",
        icon: FileText,
    },
    decision: {
        type: "decision",
        label: "Decision",
        description: "A choice, reason, rejected alternative, and consequence.",
        starterTitle: "Decision record",
        starterContent: "Decision:\nReason:\nTradeoff:",
        icon: Check,
    },
    task: {
        type: "task",
        label: "Task",
        description: "Actionable steps that can become Builder instructions.",
        starterTitle: "Task list",
        starterContent: "1. Inspect the current implementation\n2. Build the smallest useful version\n3. Verify behavior",
        icon: CheckSquare,
    },
    research: {
        type: "research",
        label: "Research",
        description: "Questions, sources to inspect, and conclusions.",
        starterTitle: "Research thread",
        starterContent: "Question:\nKnown facts:\nUnknowns:\nConclusion:",
        icon: Search,
    },
    risk: {
        type: "risk",
        label: "Risk",
        description: "Capture blockers, safety concerns, regressions, and mitigations.",
        starterTitle: "Risk register",
        starterContent: "Risk:\nImpact:\nMitigation:",
        icon: ShieldAlert,
    },
    "api-contract": {
        type: "api-contract",
        label: "API contract",
        description: "Request, response, events, states, and failure modes.",
        starterTitle: "API contract",
        starterContent: "Input:\nOutput:\nErrors:\nCompatibility:",
        icon: Braces,
    },
    checklist: {
        type: "checklist",
        label: "Checklist",
        description: "Acceptance criteria and verification items.",
        starterTitle: "Acceptance checklist",
        starterContent: "- [ ] Primary flow works\n- [ ] Empty state is handled\n- [ ] Mobile layout holds",
        icon: ListChecks,
    },
    question: {
        type: "question",
        label: "Question",
        description: "Open product or engineering questions to resolve.",
        starterTitle: "Open question",
        starterContent: "Question:\nWhy it matters:\nDefault answer:",
        icon: HelpCircle,
    },
    architecture: {
        type: "architecture",
        label: "Architecture",
        description: "System shape, modules, boundaries, and data flow.",
        starterTitle: "Architecture sketch",
        starterContent: "Modules:\nData flow:\nBoundaries:\nFuture extension:",
        icon: BookOpenText,
    },
};
const BLOCK_LIBRARY = Object.values(BLOCK_DEFINITIONS);
const AI_TOOLS = [
    {
        id: "spell",
        label: "Check spelling",
        description: "Local spelling cleanup for the active block.",
        icon: Check,
    },
    {
        id: "refine",
        label: "Refine",
        description: "Sharper wording without changing intent.",
        icon: Wand2,
    },
    {
        id: "suggestions",
        label: "Suggestions",
        description: "Next planning blocks to add.",
        icon: Lightbulb,
    },
    {
        id: "research",
        label: "Research outline",
        description: "Questions and evidence to gather.",
        icon: Search,
    },
    {
        id: "analysis",
        label: "Report analysis",
        description: "Extract risks, gaps, and success criteria.",
        icon: FileText,
    },
    {
        id: "builder",
        label: "Builder package",
        description: "Summarize this doc for Builder execution.",
        icon: Clipboard,
    },
];
const CODE_LANGUAGES = ["typescript", "javascript", "tsx", "json", "css", "python", "markdown"];
function createId(prefix) {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
        return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function createBlock(type) {
    const definition = BLOCK_DEFINITIONS[type];
    const metadata = { status: "draft" };
    if (type === "code") {
        metadata.language = "typescript";
        metadata.notifyAi = true;
    }
    return {
        id: createId("block"),
        type,
        title: definition.starterTitle,
        content: definition.starterContent,
        collapsed: false,
        metadata,
    };
}
function createInitialDraft() {
    const now = new Date().toISOString();
    return {
        id: createId("doc"),
        title: "Untitled Kautilya plan",
        blocks: [createBlock("phrase"), createBlock("note")],
        createdAt: now,
        updatedAt: now,
        version: DRAFT_VERSION,
    };
}
function asRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        return null;
    return value;
}
function isBlockType(value) {
    return typeof value === "string" && value in BLOCK_DEFINITIONS;
}
function normalizeMetadata(value) {
    const record = asRecord(value);
    const metadata = {};
    if (!record)
        return metadata;
    if (typeof record.notifyAi === "boolean")
        metadata.notifyAi = record.notifyAi;
    if (typeof record.language === "string")
        metadata.language = record.language;
    if (record.status === "draft" || record.status === "ready")
        metadata.status = record.status;
    if (Array.isArray(record.tags)) {
        metadata.tags = record.tags.filter((tag) => typeof tag === "string");
    }
    return metadata;
}
function normalizeBlock(value) {
    const record = asRecord(value);
    if (!record || !isBlockType(record.type))
        return null;
    const definition = BLOCK_DEFINITIONS[record.type];
    return {
        id: typeof record.id === "string" && record.id ? record.id : createId("block"),
        type: record.type,
        title: typeof record.title === "string" && record.title.trim() ? record.title : definition.starterTitle,
        content: typeof record.content === "string" ? record.content : "",
        collapsed: typeof record.collapsed === "boolean" ? record.collapsed : false,
        metadata: normalizeMetadata(record.metadata),
    };
}
function normalizeDraft(value) {
    const record = asRecord(value);
    if (!record)
        return null;
    const blocks = Array.isArray(record.blocks)
        ? record.blocks.map(normalizeBlock).filter((block) => Boolean(block))
        : [];
    if (blocks.length === 0)
        return null;
    const now = new Date().toISOString();
    return {
        id: typeof record.id === "string" && record.id ? record.id : createId("doc"),
        title: typeof record.title === "string" && record.title.trim() ? record.title : "Untitled Kautilya plan",
        blocks,
        createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
        updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now,
        version: typeof record.version === "number" ? record.version : DRAFT_VERSION,
    };
}
function readStoredDraft() {
    if (typeof window === "undefined")
        return createInitialDraft();
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return createInitialDraft();
        return normalizeDraft(JSON.parse(raw)) ?? createInitialDraft();
    }
    catch {
        return createInitialDraft();
    }
}
function compactText(value) {
    return value.replace(/\s+/g, " ").trim();
}
function createRefinedText(value) {
    const text = compactText(value);
    if (!text)
        return "State the goal, the constraint, and the exact output Builder should produce.";
    const sentence = text.endsWith(".") ? text : `${text}.`;
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
function createSpellCheckedText(value) {
    const replacements = [
        [/\bteh\b/gi, "the"],
        [/\brecieve\b/gi, "receive"],
        [/\bseperate\b/gi, "separate"],
        [/\bdefinately\b/gi, "definitely"],
        [/\boccured\b/gi, "occurred"],
        [/\bwich\b/gi, "which"],
    ];
    return replacements.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), value);
}
function buildBuilderPackage(draft) {
    const blocks = draft.blocks
        .map((block, index) => {
        const definition = BLOCK_DEFINITIONS[block.type];
        const notifyLine = block.metadata.notifyAi ? "\nAI notice: inspect this block carefully." : "";
        const languageLine = block.type === "code" ? `\nLanguage: ${block.metadata.language ?? "text"}` : "";
        const content = block.content.trim() || "(empty block)";
        return [
            `## ${index + 1}. ${block.title}`,
            `Type: ${definition.label}`,
            `State: ${block.collapsed ? "collapsed in Docs" : "expanded in Docs"}${languageLine}${notifyLine}`,
            content,
        ].join("\n");
    })
        .join("\n\n");
    return [
        "# Kautilya Docs Builder Package",
        `Document: ${draft.title}`,
        `Updated: ${draft.updatedAt}`,
        "",
        "Builder instruction: convert these planning blocks into a precise implementation path. Preserve intent, resolve ambiguity explicitly, and ask only if a blocker cannot be inferred.",
        "",
        blocks,
    ].join("\n");
}
function getSpeechRecognitionConstructor() {
    if (typeof window === "undefined")
        return null;
    const speechWindow = window;
    return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}
function collectSpeechTranscript(event) {
    const parts = [];
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.length > 0)
            parts.push(result[0].transcript);
    }
    return parts.join(" ").trim();
}
function formatDate(value) {
    try {
        return new Intl.DateTimeFormat("en", {
            hour: "2-digit",
            minute: "2-digit",
            month: "short",
            day: "2-digit",
        }).format(new Date(value));
    }
    catch {
        return "Saved locally";
    }
}
function runLocalTool(toolId, activeBlock, draft) {
    const content = activeBlock?.content ?? "";
    const blockTitle = activeBlock?.title ?? "the current plan";
    if (toolId === "spell") {
        const replacement = createSpellCheckedText(content);
        const changed = replacement !== content;
        return {
            title: "Local spelling pass",
            body: changed
                ? "Found common spelling issues and prepared a cleaned version for the active block."
                : "No obvious local spelling issues were found. Proper nouns and technical names were left untouched.",
            bullets: changed
                ? ["Review the replacement before applying it.", "This is local text cleanup, not a real AI review."]
                : ["Use refine if the sentence structure still feels weak."],
            replacement: changed ? replacement : undefined,
        };
    }
    if (toolId === "refine") {
        const replacement = createRefinedText(content);
        return {
            title: "Refined phrase",
            body: "Prepared a sharper version that keeps the original intent and removes loose wording.",
            bullets: ["Good for turning raw thought into Builder-ready instruction.", "Apply only if the active block still says what you mean."],
            replacement,
        };
    }
    if (toolId === "suggestions") {
        return {
            title: "Suggested next blocks",
            body: `The next useful structure for "${blockTitle}" is to turn the idea into execution evidence.`,
            bullets: [
                "Add a decision block to lock the chosen direction.",
                "Add a risk block for failure modes and edge cases.",
                "Add an acceptance checklist before sending to Builder.",
            ],
        };
    }
    if (toolId === "research") {
        return {
            title: "Research outline",
            body: "Use this when the idea needs verification before implementation.",
            bullets: [
                "What fact would change the implementation path?",
                "Which files, APIs, or user flows need inspection?",
                "What can be assumed safely for version one?",
            ],
        };
    }
    if (toolId === "analysis") {
        return {
            title: "Report analysis",
            body: "Local analysis of the current document structure.",
            bullets: [
                `${draft.blocks.length} planning blocks are present.`,
                `${draft.blocks.filter((block) => block.type === "code").length} code reference blocks will be highlighted.`,
                `${draft.blocks.filter((block) => block.collapsed).length} collapsed blocks will export with their title and content.`,
            ],
        };
    }
    return {
        title: "Builder package ready",
        body: "The package uses ordered blocks, titles, collapsed state, and code AI markers.",
        bullets: [
            "Copy the package before opening Builder.",
            "Builder receives a clear instruction hierarchy instead of a loose paragraph.",
            "No direct Builder state injection is used in this version.",
        ],
    };
}
function AutoGrowTextarea({ className, onChange, onFocus, placeholder, value, }) {
    const textareaRef = useRef(null);
    const resize = useCallback(() => {
        const textarea = textareaRef.current;
        if (!textarea)
            return;
        textarea.style.height = "0px";
        textarea.style.height = `${Math.max(96, textarea.scrollHeight)}px`;
    }, []);
    useEffect(() => {
        resize();
    }, [resize, value]);
    return (_jsx("textarea", { className: className, onChange: (event) => {
            onChange(event.target.value);
            window.requestAnimationFrame(resize);
        }, onFocus: onFocus, placeholder: placeholder, ref: textareaRef, spellCheck: true, value: value }));
}
function DocBlockCard({ active, block, canDelete, index, monacoTheme, onActivate, onContentChange, onDelete, onMetadataChange, onTitleChange, onToggleCollapse, }) {
    const definition = BLOCK_DEFINITIONS[block.type];
    const Icon = definition.icon;
    const language = block.metadata.language ?? "typescript";
    return (_jsxs("article", { className: `kdocs-block${active ? " kdocs-block--active" : ""}${block.collapsed ? " kdocs-block--collapsed" : ""}`, onClick: onActivate, children: [_jsxs("div", { className: "kdocs-block__header", children: [_jsx("button", { "aria-label": block.collapsed ? "Expand block" : "Collapse block", className: "kdocs-icon-button kdocs-block__collapse", onClick: onToggleCollapse, type: "button", children: _jsx(ChevronDown, { size: 16 }) }), _jsx("span", { className: "kdocs-block__number", children: String(index + 1).padStart(2, "0") }), _jsxs("span", { className: "kdocs-block__type", children: [_jsx(Icon, { size: 14 }), definition.label] }), _jsx("input", { "aria-label": `${definition.label} title`, className: "kdocs-block__title", onChange: (event) => onTitleChange(event.target.value), onFocus: onActivate, value: block.title }), _jsx("button", { "aria-label": "Delete block", className: "kdocs-icon-button kdocs-icon-button--danger", disabled: !canDelete, onClick: onDelete, type: "button", children: _jsx(Trash2, { size: 15 }) })] }), !block.collapsed ? (_jsx("div", { className: "kdocs-block__body", children: block.type === "code" ? (_jsxs("div", { className: "kdocs-code-shell", children: [_jsxs("div", { className: "kdocs-code-shell__bar", children: [_jsxs("label", { children: ["Language", _jsx("select", { onChange: (event) => onMetadataChange({ language: event.target.value }), value: language, children: CODE_LANGUAGES.map((entry) => (_jsx("option", { value: entry, children: entry }, entry))) })] }), _jsxs("label", { className: "kdocs-notify-toggle", children: [_jsx("input", { checked: Boolean(block.metadata.notifyAi), onChange: (event) => onMetadataChange({ notifyAi: event.target.checked }), type: "checkbox" }), "Notify AI"] })] }), _jsx(Editor, { height: "220px", language: language, onChange: (value) => onContentChange(value ?? ""), onMount: onActivate, options: {
                                fontSize: 13,
                                lineDecorationsWidth: 8,
                                lineNumbers: "off",
                                minimap: { enabled: false },
                                overviewRulerBorder: false,
                                padding: { bottom: 14, top: 14 },
                                renderLineHighlight: "none",
                                scrollBeyondLastLine: false,
                                wordWrap: "on",
                            }, theme: monacoTheme, value: block.content })] })) : (_jsx(AutoGrowTextarea, { className: "kdocs-block__textarea", onChange: onContentChange, onFocus: onActivate, placeholder: definition.starterContent, value: block.content })) })) : null] }));
}
export default function KautilyaDocs() {
    const navigate = useNavigate();
    const { mode, tokens } = useAppTheme();
    const [draft, setDraft] = useState(() => readStoredDraft());
    const [activeBlockId, setActiveBlockId] = useState(null);
    const [assistantResult, setAssistantResult] = useState(() => runLocalTool("suggestions", null, createInitialDraft()));
    const [exportStatus, setExportStatus] = useState("Package not copied yet.");
    const [voiceState, setVoiceState] = useState("idle");
    const [voiceMessage, setVoiceMessage] = useState("Mic inserts speech into the active block.");
    const recognitionRef = useRef(null);
    const pageStyle = { colorScheme: mode };
    const activeBlock = useMemo(() => {
        return draft.blocks.find((block) => block.id === activeBlockId) ?? draft.blocks[0] ?? null;
    }, [activeBlockId, draft.blocks]);
    const builderPackage = useMemo(() => buildBuilderPackage(draft), [draft]);
    useEffect(() => {
        if (activeBlockId && draft.blocks.some((block) => block.id === activeBlockId))
            return;
        setActiveBlockId(draft.blocks[0]?.id ?? null);
    }, [activeBlockId, draft.blocks]);
    useEffect(() => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    }, [draft]);
    useEffect(() => {
        return () => {
            recognitionRef.current?.abort();
        };
    }, []);
    const commitDraft = useCallback((producer) => {
        setDraft((current) => ({
            ...producer(current),
            updatedAt: new Date().toISOString(),
            version: DRAFT_VERSION,
        }));
    }, []);
    const updateBlock = useCallback((blockId, patch) => {
        commitDraft((current) => ({
            ...current,
            blocks: current.blocks.map((block) => block.id === blockId
                ? {
                    ...block,
                    ...patch,
                    metadata: patch.metadata ? { ...block.metadata, ...patch.metadata } : block.metadata,
                }
                : block),
        }));
    }, [commitDraft]);
    const addBlock = useCallback((type) => {
        const block = createBlock(type);
        commitDraft((current) => ({ ...current, blocks: [...current.blocks, block] }));
        setActiveBlockId(block.id);
    }, [commitDraft]);
    const deleteBlock = useCallback((blockId) => {
        commitDraft((current) => {
            const blocks = current.blocks.filter((block) => block.id !== blockId);
            return { ...current, blocks: blocks.length > 0 ? blocks : [createBlock("phrase")] };
        });
        setActiveBlockId((current) => (current === blockId ? null : current));
    }, [commitDraft]);
    const appendToActiveBlock = useCallback((text) => {
        const cleanText = compactText(text);
        if (!cleanText)
            return;
        commitDraft((current) => {
            const targetId = activeBlockId ?? current.blocks[0]?.id;
            if (!targetId)
                return current;
            return {
                ...current,
                blocks: current.blocks.map((block) => {
                    if (block.id !== targetId)
                        return block;
                    const separator = block.content.trim() ? " " : "";
                    return { ...block, content: `${block.content}${separator}${cleanText}` };
                }),
            };
        });
    }, [activeBlockId, commitDraft]);
    const runTool = useCallback((toolId) => {
        const result = runLocalTool(toolId, activeBlock, draft);
        setAssistantResult(result);
        if (toolId === "builder")
            setExportStatus("Builder package preview refreshed.");
    }, [activeBlock, draft]);
    const applyAssistantReplacement = useCallback(() => {
        if (!assistantResult.replacement || !activeBlock)
            return;
        updateBlock(activeBlock.id, { content: assistantResult.replacement });
    }, [activeBlock, assistantResult.replacement, updateBlock]);
    const copyBuilderPackage = useCallback(async () => {
        window.localStorage.setItem(EXPORT_KEY, builderPackage);
        try {
            if (!navigator.clipboard)
                throw new Error("Clipboard unavailable");
            await navigator.clipboard.writeText(builderPackage);
            setExportStatus("Builder package copied locally.");
        }
        catch {
            setExportStatus("Clipboard blocked. Select the package preview and copy it manually.");
        }
    }, [builderPackage]);
    const startVoice = useCallback(() => {
        if (voiceState === "listening") {
            recognitionRef.current?.stop();
            recognitionRef.current = null;
            setVoiceState("idle");
            setVoiceMessage("Voice stopped.");
            return;
        }
        const Recognition = getSpeechRecognitionConstructor();
        if (!Recognition) {
            setVoiceState("unsupported");
            setVoiceMessage("Local voice is not supported in this browser. Try Chrome or Edge.");
            return;
        }
        const recognition = new Recognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = "en-US";
        recognition.onresult = (event) => {
            const transcript = collectSpeechTranscript(event);
            appendToActiveBlock(transcript);
            if (transcript)
                setVoiceMessage(`Inserted: "${transcript}"`);
        };
        recognition.onerror = () => {
            setVoiceState("error");
            setVoiceMessage("Voice capture failed locally. Check microphone permission.");
        };
        recognition.onend = () => {
            setVoiceState((current) => (current === "listening" ? "idle" : current));
        };
        try {
            recognition.start();
            recognitionRef.current = recognition;
            setVoiceState("listening");
            setVoiceMessage("Listening locally. Speak into the active block.");
        }
        catch {
            setVoiceState("error");
            setVoiceMessage("Voice could not start. Check browser permissions.");
        }
    }, [appendToActiveBlock, voiceState]);
    const saveTitle = useCallback((title) => {
        commitDraft((current) => ({ ...current, title }));
    }, [commitDraft]);
    return (_jsxs("main", { className: "kdocs-page", style: pageStyle, children: [_jsxs("header", { className: "kdocs-topbar", children: [_jsxs("div", { className: "kdocs-brand", children: [_jsx("span", { className: "kdocs-brand__mark", children: _jsx(KautilyaLogo, { size: 30 }) }), _jsxs("div", { children: [_jsx("p", { children: "Kautilya Docs" }), _jsx("span", { children: "Ancient planning surface" })] })] }), _jsxs("label", { className: "kdocs-title-control", children: [_jsx("span", { children: "Document" }), _jsx("input", { onChange: (event) => saveTitle(event.target.value), value: draft.title })] }), _jsxs("div", { className: "kdocs-topbar__actions", children: [_jsxs("span", { className: "kdocs-save-pill", children: ["Saved ", formatDate(draft.updatedAt)] }), _jsx("button", { className: "kdocs-secondary-button", onClick: () => navigate("/dashboard"), type: "button", children: "Dashboard" }), _jsxs("button", { className: "kdocs-primary-button", onClick: () => navigate("/builder"), type: "button", children: ["Open Builder", _jsx(ArrowRight, { size: 15 })] })] })] }), _jsxs("section", { className: "kdocs-workspace", children: [_jsxs("aside", { className: "kdocs-rail kdocs-left-rail", "aria-label": "Block library", children: [_jsxs("div", { className: "kdocs-rail__head", children: [_jsxs("div", { children: [_jsx("p", { className: "kdocs-kicker", children: "Left panel" }), _jsx("h2", { children: "Idea blocks" })] }), _jsx(Sparkles, { size: 18 })] }), _jsx("p", { className: "kdocs-rail__intro", children: "Add only the structure you need. Every block exports into a Builder-ready prompt." }), _jsx("div", { className: "kdocs-block-library", children: BLOCK_LIBRARY.map((block) => {
                                    const Icon = block.icon;
                                    return (_jsxs("button", { className: "kdocs-library-item", onClick: () => addBlock(block.type), type: "button", children: [_jsx("span", { className: "kdocs-library-item__icon", children: _jsx(Icon, { size: 17 }) }), _jsxs("span", { children: [_jsx("strong", { children: block.label }), _jsx("small", { children: block.description })] }), _jsx(Plus, { size: 15 })] }, block.type));
                                }) })] }), _jsxs("section", { className: "kdocs-editor-shell", "aria-label": "Ancient planning page", children: [_jsxs("div", { className: "kdocs-editor-shell__intro", children: [_jsx("p", { className: "kdocs-kicker", children: "2500 BC page logic" }), _jsx("span", { children: "The manuscript grows as blocks and wrapped lines grow. Collapse a block to keep only its title visible." })] }), _jsxs("div", { className: "kdocs-parchment", children: [_jsxs("div", { className: "kdocs-parchment__seal", children: [_jsx(PencilLine, { size: 16 }), "Plan in phrases. Execute in Builder."] }), _jsxs("div", { className: "kdocs-paper-heading", children: [_jsx("p", { children: "Royal working draft" }), _jsx("h1", { children: draft.title || "Untitled Kautilya plan" }), _jsxs("span", { children: [draft.blocks.length, " blocks arranged for execution"] })] }), _jsx("div", { className: "kdocs-block-stack", children: draft.blocks.map((block, index) => (_jsx(DocBlockCard, { active: activeBlock?.id === block.id, block: block, canDelete: draft.blocks.length > 1, index: index, monacoTheme: tokens.monacoTheme, onActivate: () => setActiveBlockId(block.id), onContentChange: (content) => updateBlock(block.id, { content }), onDelete: () => deleteBlock(block.id), onMetadataChange: (metadata) => updateBlock(block.id, { metadata }), onTitleChange: (title) => updateBlock(block.id, { title }), onToggleCollapse: () => updateBlock(block.id, { collapsed: !block.collapsed }) }, block.id))) }), _jsxs("button", { className: "kdocs-add-line", onClick: () => addBlock("phrase"), type: "button", children: [_jsx(Plus, { size: 16 }), "Add another phrase line"] })] })] }), _jsxs("aside", { className: "kdocs-rail kdocs-ai-rail", "aria-label": "Lightweight AI tools", children: [_jsxs("div", { className: "kdocs-rail__head", children: [_jsxs("div", { children: [_jsx("p", { className: "kdocs-kicker", children: "Right panel" }), _jsx("h2", { children: "Light AI tools" })] }), _jsx("button", { "aria-label": "Docs settings placeholder", className: "kdocs-icon-button", disabled: true, type: "button", children: _jsx(Settings2, { size: 17 }) })] }), _jsx("p", { className: "kdocs-rail__intro", children: "Local-only helpers for shaping the active block. No real AI request is sent." }), _jsx("div", { className: "kdocs-ai-actions", children: AI_TOOLS.map((tool) => {
                                    const Icon = tool.icon;
                                    return (_jsxs("button", { className: "kdocs-ai-action", onClick: () => runTool(tool.id), type: "button", children: [_jsx(Icon, { size: 16 }), _jsxs("span", { children: [_jsx("strong", { children: tool.label }), _jsx("small", { children: tool.description })] })] }, tool.id));
                                }) }), _jsxs("div", { className: "kdocs-assistant-card", children: [_jsxs("div", { className: "kdocs-assistant-card__head", children: [_jsx(Bot, { size: 18 }), _jsx("strong", { children: assistantResult.title })] }), _jsx("p", { children: assistantResult.body }), _jsx("ul", { children: assistantResult.bullets.map((bullet) => (_jsx("li", { children: bullet }, bullet))) }), assistantResult.replacement ? (_jsx("button", { className: "kdocs-secondary-button", onClick: applyAssistantReplacement, type: "button", children: "Apply to active block" })) : null] }), _jsxs("div", { className: "kdocs-export-card", children: [_jsxs("div", { className: "kdocs-export-card__head", children: [_jsxs("div", { children: [_jsx("p", { className: "kdocs-kicker", children: "Builder export" }), _jsx("strong", { children: exportStatus })] }), _jsx("button", { className: "kdocs-icon-button", onClick: copyBuilderPackage, type: "button", children: _jsx(Copy, { size: 16 }) })] }), _jsx("textarea", { readOnly: true, value: builderPackage })] })] })] }), _jsxs("div", { className: "kdocs-mic-bar", children: [_jsxs("button", { className: `kdocs-mic-button${voiceState === "listening" ? " kdocs-mic-button--active" : ""}`, onClick: startVoice, type: "button", children: [voiceState === "listening" ? _jsx(MicOff, { size: 18 }) : _jsx(Mic, { size: 18 }), voiceState === "listening" ? "Stop voice" : "Start voice"] }), _jsxs("div", { children: [_jsx("strong", { children: activeBlock ? `Active: ${activeBlock.title}` : "No active block" }), _jsx("span", { children: voiceMessage })] })] })] }));
}
