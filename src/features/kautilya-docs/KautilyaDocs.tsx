import { Editor } from "@monaco-editor/react";
import {
  ArrowRight,
  BookOpenText,
  Bot,
  Braces,
  Check,
  CheckSquare,
  ChevronDown,
  Clipboard,
  Code2,
  Copy,
  FileText,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Mic,
  MicOff,
  PencilLine,
  Plus,
  Quote,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  StickyNote,
  Trash2,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useNavigate } from "react-router-dom";
import KautilyaLogo from "@/components/KautilyaLogo";
import { useAppTheme } from "@/theme/AppThemeProvider";
import "./kautilya-docs.css";

export type BlockType =
  | "phrase"
  | "note"
  | "code"
  | "report"
  | "decision"
  | "task"
  | "research"
  | "risk"
  | "api-contract"
  | "checklist"
  | "question"
  | "architecture";

export interface KautilyaDocBlockMetadata {
  notifyAi?: boolean;
  language?: string;
  status?: "draft" | "ready";
  tags?: string[];
}

export interface KautilyaDocBlock {
  id: string;
  type: BlockType;
  title: string;
  content: string;
  collapsed: boolean;
  metadata: KautilyaDocBlockMetadata;
}

export interface KautilyaDocDraft {
  id: string;
  title: string;
  blocks: KautilyaDocBlock[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

interface BlockDefinition {
  type: BlockType;
  label: string;
  description: string;
  starterTitle: string;
  starterContent: string;
  icon: LucideIcon;
}

type AiToolId = "spell" | "refine" | "suggestions" | "research" | "analysis" | "builder";

interface AiTool {
  id: AiToolId;
  label: string;
  description: string;
  icon: LucideIcon;
}

interface AssistantResult {
  title: string;
  body: string;
  bullets: string[];
  replacement?: string;
}

interface LocalSpeechAlternative {
  transcript: string;
}

interface LocalSpeechResult {
  readonly length: number;
  [index: number]: LocalSpeechAlternative;
}

interface LocalSpeechResultList {
  readonly length: number;
  [index: number]: LocalSpeechResult;
}

interface LocalSpeechRecognitionEvent {
  resultIndex: number;
  results: LocalSpeechResultList;
}

interface LocalSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: LocalSpeechRecognitionEvent) => void) | null;
  abort: () => void;
  start: () => void;
  stop: () => void;
}

type LocalSpeechRecognitionConstructor = new () => LocalSpeechRecognition;

const DRAFT_VERSION = 1;
const STORAGE_KEY = "kautilya.docs.draft.v1";
const EXPORT_KEY = "kautilya.docs.lastBuilderPackage.v1";

const BLOCK_DEFINITIONS: Record<BlockType, BlockDefinition> = {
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

const AI_TOOLS: AiTool[] = [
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

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createBlock(type: BlockType): KautilyaDocBlock {
  const definition = BLOCK_DEFINITIONS[type];
  const metadata: KautilyaDocBlockMetadata = { status: "draft" };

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

function createInitialDraft(): KautilyaDocDraft {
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

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function isBlockType(value: unknown): value is BlockType {
  return typeof value === "string" && value in BLOCK_DEFINITIONS;
}

function normalizeMetadata(value: unknown): KautilyaDocBlockMetadata {
  const record = asRecord(value);
  const metadata: KautilyaDocBlockMetadata = {};

  if (!record) return metadata;

  if (typeof record.notifyAi === "boolean") metadata.notifyAi = record.notifyAi;
  if (typeof record.language === "string") metadata.language = record.language;
  if (record.status === "draft" || record.status === "ready") metadata.status = record.status;
  if (Array.isArray(record.tags)) {
    metadata.tags = record.tags.filter((tag): tag is string => typeof tag === "string");
  }

  return metadata;
}

function normalizeBlock(value: unknown): KautilyaDocBlock | null {
  const record = asRecord(value);
  if (!record || !isBlockType(record.type)) return null;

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

function normalizeDraft(value: unknown): KautilyaDocDraft | null {
  const record = asRecord(value);
  if (!record) return null;

  const blocks = Array.isArray(record.blocks)
    ? record.blocks.map(normalizeBlock).filter((block): block is KautilyaDocBlock => Boolean(block))
    : [];

  if (blocks.length === 0) return null;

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
  if (typeof window === "undefined") return createInitialDraft();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDraft();
    return normalizeDraft(JSON.parse(raw)) ?? createInitialDraft();
  } catch {
    return createInitialDraft();
  }
}

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function createRefinedText(value: string) {
  const text = compactText(value);
  if (!text) return "State the goal, the constraint, and the exact output Builder should produce.";

  const sentence = text.endsWith(".") ? text : `${text}.`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function createSpellCheckedText(value: string) {
  const replacements: Array<[RegExp, string]> = [
    [/\bteh\b/gi, "the"],
    [/\brecieve\b/gi, "receive"],
    [/\bseperate\b/gi, "separate"],
    [/\bdefinately\b/gi, "definitely"],
    [/\boccured\b/gi, "occurred"],
    [/\bwich\b/gi, "which"],
  ];

  return replacements.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), value);
}

function buildBuilderPackage(draft: KautilyaDocDraft) {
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

function getSpeechRecognitionConstructor(): LocalSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;

  const speechWindow = window as Window & {
    SpeechRecognition?: LocalSpeechRecognitionConstructor;
    webkitSpeechRecognition?: LocalSpeechRecognitionConstructor;
  };

  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

function collectSpeechTranscript(event: LocalSpeechRecognitionEvent) {
  const parts: string[] = [];

  for (let index = event.resultIndex; index < event.results.length; index += 1) {
    const result = event.results[index];
    if (result.length > 0) parts.push(result[0].transcript);
  }

  return parts.join(" ").trim();
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit",
      month: "short",
      day: "2-digit",
    }).format(new Date(value));
  } catch {
    return "Saved locally";
  }
}

function runLocalTool(toolId: AiToolId, activeBlock: KautilyaDocBlock | null, draft: KautilyaDocDraft): AssistantResult {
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

function AutoGrowTextarea({
  className,
  onChange,
  onFocus,
  placeholder,
  value,
}: {
  className: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  placeholder: string;
  value: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    textarea.style.height = `${Math.max(96, textarea.scrollHeight)}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [resize, value]);

  return (
    <textarea
      className={className}
      onChange={(event) => {
        onChange(event.target.value);
        window.requestAnimationFrame(resize);
      }}
      onFocus={onFocus}
      placeholder={placeholder}
      ref={textareaRef}
      spellCheck
      value={value}
    />
  );
}

function DocBlockCard({
  active,
  block,
  canDelete,
  index,
  monacoTheme,
  onActivate,
  onContentChange,
  onDelete,
  onMetadataChange,
  onTitleChange,
  onToggleCollapse,
}: {
  active: boolean;
  block: KautilyaDocBlock;
  canDelete: boolean;
  index: number;
  monacoTheme: "vs" | "vs-dark";
  onActivate: () => void;
  onContentChange: (value: string) => void;
  onDelete: () => void;
  onMetadataChange: (metadata: Partial<KautilyaDocBlockMetadata>) => void;
  onTitleChange: (value: string) => void;
  onToggleCollapse: () => void;
}) {
  const definition = BLOCK_DEFINITIONS[block.type];
  const Icon = definition.icon;
  const language = block.metadata.language ?? "typescript";

  return (
    <article
      className={`kdocs-block${active ? " kdocs-block--active" : ""}${block.collapsed ? " kdocs-block--collapsed" : ""}`}
      onClick={onActivate}
    >
      <div className="kdocs-block__header">
        <button
          aria-label={block.collapsed ? "Expand block" : "Collapse block"}
          className="kdocs-icon-button kdocs-block__collapse"
          onClick={onToggleCollapse}
          type="button"
        >
          <ChevronDown size={16} />
        </button>
        <span className="kdocs-block__number">{String(index + 1).padStart(2, "0")}</span>
        <span className="kdocs-block__type">
          <Icon size={14} />
          {definition.label}
        </span>
        <input
          aria-label={`${definition.label} title`}
          className="kdocs-block__title"
          onChange={(event) => onTitleChange(event.target.value)}
          onFocus={onActivate}
          value={block.title}
        />
        <button
          aria-label="Delete block"
          className="kdocs-icon-button kdocs-icon-button--danger"
          disabled={!canDelete}
          onClick={onDelete}
          type="button"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {!block.collapsed ? (
        <div className="kdocs-block__body">
          {block.type === "code" ? (
            <div className="kdocs-code-shell">
              <div className="kdocs-code-shell__bar">
                <label>
                  Language
                  <select
                    onChange={(event) => onMetadataChange({ language: event.target.value })}
                    value={language}
                  >
                    {CODE_LANGUAGES.map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="kdocs-notify-toggle">
                  <input
                    checked={Boolean(block.metadata.notifyAi)}
                    onChange={(event) => onMetadataChange({ notifyAi: event.target.checked })}
                    type="checkbox"
                  />
                  Notify AI
                </label>
              </div>
              <Editor
                height="220px"
                language={language}
                onChange={(value) => onContentChange(value ?? "")}
                onMount={onActivate}
                options={{
                  fontSize: 13,
                  lineDecorationsWidth: 8,
                  lineNumbers: "off",
                  minimap: { enabled: false },
                  overviewRulerBorder: false,
                  padding: { bottom: 14, top: 14 },
                  renderLineHighlight: "none",
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                }}
                theme={monacoTheme}
                value={block.content}
              />
            </div>
          ) : (
            <AutoGrowTextarea
              className="kdocs-block__textarea"
              onChange={onContentChange}
              onFocus={onActivate}
              placeholder={definition.starterContent}
              value={block.content}
            />
          )}
        </div>
      ) : null}
    </article>
  );
}

export default function KautilyaDocs() {
  const navigate = useNavigate();
  const { mode, tokens } = useAppTheme();
  const [draft, setDraft] = useState<KautilyaDocDraft>(() => readStoredDraft());
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [assistantResult, setAssistantResult] = useState<AssistantResult>(() =>
    runLocalTool("suggestions", null, createInitialDraft()),
  );
  const [exportStatus, setExportStatus] = useState("Package not copied yet.");
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "unsupported" | "error">("idle");
  const [voiceMessage, setVoiceMessage] = useState("Mic inserts speech into the active block.");
  const recognitionRef = useRef<LocalSpeechRecognition | null>(null);

  const pageStyle: CSSProperties = { colorScheme: mode };

  const activeBlock = useMemo(() => {
    return draft.blocks.find((block) => block.id === activeBlockId) ?? draft.blocks[0] ?? null;
  }, [activeBlockId, draft.blocks]);

  const builderPackage = useMemo(() => buildBuilderPackage(draft), [draft]);

  useEffect(() => {
    if (activeBlockId && draft.blocks.some((block) => block.id === activeBlockId)) return;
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

  const commitDraft = useCallback((producer: (current: KautilyaDocDraft) => KautilyaDocDraft) => {
    setDraft((current) => ({
      ...producer(current),
      updatedAt: new Date().toISOString(),
      version: DRAFT_VERSION,
    }));
  }, []);

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<KautilyaDocBlock>) => {
      commitDraft((current) => ({
        ...current,
        blocks: current.blocks.map((block) =>
          block.id === blockId
            ? {
                ...block,
                ...patch,
                metadata: patch.metadata ? { ...block.metadata, ...patch.metadata } : block.metadata,
              }
            : block,
        ),
      }));
    },
    [commitDraft],
  );

  const addBlock = useCallback(
    (type: BlockType) => {
      const block = createBlock(type);
      commitDraft((current) => ({ ...current, blocks: [...current.blocks, block] }));
      setActiveBlockId(block.id);
    },
    [commitDraft],
  );

  const deleteBlock = useCallback(
    (blockId: string) => {
      commitDraft((current) => {
        const blocks = current.blocks.filter((block) => block.id !== blockId);
        return { ...current, blocks: blocks.length > 0 ? blocks : [createBlock("phrase")] };
      });
      setActiveBlockId((current) => (current === blockId ? null : current));
    },
    [commitDraft],
  );

  const appendToActiveBlock = useCallback(
    (text: string) => {
      const cleanText = compactText(text);
      if (!cleanText) return;

      commitDraft((current) => {
        const targetId = activeBlockId ?? current.blocks[0]?.id;
        if (!targetId) return current;

        return {
          ...current,
          blocks: current.blocks.map((block) => {
            if (block.id !== targetId) return block;
            const separator = block.content.trim() ? " " : "";
            return { ...block, content: `${block.content}${separator}${cleanText}` };
          }),
        };
      });
    },
    [activeBlockId, commitDraft],
  );

  const runTool = useCallback(
    (toolId: AiToolId) => {
      const result = runLocalTool(toolId, activeBlock, draft);
      setAssistantResult(result);
      if (toolId === "builder") setExportStatus("Builder package preview refreshed.");
    },
    [activeBlock, draft],
  );

  const applyAssistantReplacement = useCallback(() => {
    if (!assistantResult.replacement || !activeBlock) return;
    updateBlock(activeBlock.id, { content: assistantResult.replacement });
  }, [activeBlock, assistantResult.replacement, updateBlock]);

  const copyBuilderPackage = useCallback(async () => {
    window.localStorage.setItem(EXPORT_KEY, builderPackage);

    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(builderPackage);
      setExportStatus("Builder package copied locally.");
    } catch {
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
      if (transcript) setVoiceMessage(`Inserted: "${transcript}"`);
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
    } catch {
      setVoiceState("error");
      setVoiceMessage("Voice could not start. Check browser permissions.");
    }
  }, [appendToActiveBlock, voiceState]);

  const saveTitle = useCallback(
    (title: string) => {
      commitDraft((current) => ({ ...current, title }));
    },
    [commitDraft],
  );

  return (
    <main className="kdocs-page" style={pageStyle}>
      <header className="kdocs-topbar">
        <div className="kdocs-brand">
          <span className="kdocs-brand__mark">
            <KautilyaLogo size={30} />
          </span>
          <div>
            <p>Kautilya Docs</p>
            <span>Ancient planning surface</span>
          </div>
        </div>

        <label className="kdocs-title-control">
          <span>Document</span>
          <input onChange={(event) => saveTitle(event.target.value)} value={draft.title} />
        </label>

        <div className="kdocs-topbar__actions">
          <span className="kdocs-save-pill">Saved {formatDate(draft.updatedAt)}</span>
          <button className="kdocs-secondary-button" onClick={() => navigate("/dashboard")} type="button">
            Dashboard
          </button>
          <button className="kdocs-primary-button" onClick={() => navigate("/builder")} type="button">
            Open Builder
            <ArrowRight size={15} />
          </button>
        </div>
      </header>

      <section className="kdocs-workspace">
        <aside className="kdocs-rail kdocs-left-rail" aria-label="Block library">
          <div className="kdocs-rail__head">
            <div>
              <p className="kdocs-kicker">Left panel</p>
              <h2>Idea blocks</h2>
            </div>
            <Sparkles size={18} />
          </div>
          <p className="kdocs-rail__intro">
            Add only the structure you need. Every block exports into a Builder-ready prompt.
          </p>
          <div className="kdocs-block-library">
            {BLOCK_LIBRARY.map((block) => {
              const Icon = block.icon;
              return (
                <button className="kdocs-library-item" key={block.type} onClick={() => addBlock(block.type)} type="button">
                  <span className="kdocs-library-item__icon">
                    <Icon size={17} />
                  </span>
                  <span>
                    <strong>{block.label}</strong>
                    <small>{block.description}</small>
                  </span>
                  <Plus size={15} />
                </button>
              );
            })}
          </div>
        </aside>

        <section className="kdocs-editor-shell" aria-label="Ancient planning page">
          <div className="kdocs-editor-shell__intro">
            <p className="kdocs-kicker">2500 BC page logic</p>
            <span>The manuscript grows as blocks and wrapped lines grow. Collapse a block to keep only its title visible.</span>
          </div>

          <div className="kdocs-parchment">
            <div className="kdocs-parchment__seal">
              <PencilLine size={16} />
              Plan in phrases. Execute in Builder.
            </div>

            <div className="kdocs-paper-heading">
              <p>Royal working draft</p>
              <h1>{draft.title || "Untitled Kautilya plan"}</h1>
              <span>{draft.blocks.length} blocks arranged for execution</span>
            </div>

            <div className="kdocs-block-stack">
              {draft.blocks.map((block, index) => (
                <DocBlockCard
                  active={activeBlock?.id === block.id}
                  block={block}
                  canDelete={draft.blocks.length > 1}
                  index={index}
                  key={block.id}
                  monacoTheme={tokens.monacoTheme}
                  onActivate={() => setActiveBlockId(block.id)}
                  onContentChange={(content) => updateBlock(block.id, { content })}
                  onDelete={() => deleteBlock(block.id)}
                  onMetadataChange={(metadata) => updateBlock(block.id, { metadata })}
                  onTitleChange={(title) => updateBlock(block.id, { title })}
                  onToggleCollapse={() => updateBlock(block.id, { collapsed: !block.collapsed })}
                />
              ))}
            </div>

            <button className="kdocs-add-line" onClick={() => addBlock("phrase")} type="button">
              <Plus size={16} />
              Add another phrase line
            </button>
          </div>
        </section>

        <aside className="kdocs-rail kdocs-ai-rail" aria-label="Lightweight AI tools">
          <div className="kdocs-rail__head">
            <div>
              <p className="kdocs-kicker">Right panel</p>
              <h2>Light AI tools</h2>
            </div>
            <button aria-label="Docs settings placeholder" className="kdocs-icon-button" disabled type="button">
              <Settings2 size={17} />
            </button>
          </div>
          <p className="kdocs-rail__intro">
            Local-only helpers for shaping the active block. No real AI request is sent.
          </p>

          <div className="kdocs-ai-actions">
            {AI_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button className="kdocs-ai-action" key={tool.id} onClick={() => runTool(tool.id)} type="button">
                  <Icon size={16} />
                  <span>
                    <strong>{tool.label}</strong>
                    <small>{tool.description}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="kdocs-assistant-card">
            <div className="kdocs-assistant-card__head">
              <Bot size={18} />
              <strong>{assistantResult.title}</strong>
            </div>
            <p>{assistantResult.body}</p>
            <ul>
              {assistantResult.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            {assistantResult.replacement ? (
              <button className="kdocs-secondary-button" onClick={applyAssistantReplacement} type="button">
                Apply to active block
              </button>
            ) : null}
          </div>

          <div className="kdocs-export-card">
            <div className="kdocs-export-card__head">
              <div>
                <p className="kdocs-kicker">Builder export</p>
                <strong>{exportStatus}</strong>
              </div>
              <button className="kdocs-icon-button" onClick={copyBuilderPackage} type="button">
                <Copy size={16} />
              </button>
            </div>
            <textarea readOnly value={builderPackage} />
          </div>
        </aside>
      </section>

      <div className="kdocs-mic-bar">
        <button
          className={`kdocs-mic-button${voiceState === "listening" ? " kdocs-mic-button--active" : ""}`}
          onClick={startVoice}
          type="button"
        >
          {voiceState === "listening" ? <MicOff size={18} /> : <Mic size={18} />}
          {voiceState === "listening" ? "Stop voice" : "Start voice"}
        </button>
        <div>
          <strong>{activeBlock ? `Active: ${activeBlock.title}` : "No active block"}</strong>
          <span>{voiceMessage}</span>
        </div>
      </div>
    </main>
  );
}
