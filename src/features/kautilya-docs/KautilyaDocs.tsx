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
  FileImage,
  FileText,
  Focus,
  HelpCircle,
  ImagePlus,
  Lightbulb,
  ListChecks,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PanelLeft,
  Plus,
  Quote,
  Search,
  Settings2,
  ShieldAlert,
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
  | "architecture"
  | "picture";

export type KautilyaDocNodeKind = "line" | "block";

export interface KautilyaDocNodeMetadata {
  notifyAi?: boolean;
  language?: string;
  status?: "draft" | "ready";
  tags?: string[];
  imageName?: string;
  imageSrc?: string;
  imageSize?: number;
  imageType?: string;
  imageAlt?: string;
}

export interface KautilyaDocNode {
  id: string;
  kind: KautilyaDocNodeKind;
  content: string;
  blockType?: BlockType;
  title?: string;
  collapsed?: boolean;
  metadata?: KautilyaDocNodeMetadata;
}

export interface KautilyaDocDraft {
  id: string;
  title: string;
  nodes: KautilyaDocNode[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

interface LegacyBlock {
  id?: string;
  type?: unknown;
  title?: unknown;
  content?: unknown;
  collapsed?: unknown;
  metadata?: unknown;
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

type PendingPictureRequest =
  | { mode: "insert"; afterId: string | null }
  | { mode: "replace"; nodeId: string };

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

const DRAFT_VERSION = 2;
const STORAGE_KEY = "kautilya.docs.draft.v1";
const EXPORT_KEY = "kautilya.docs.lastBuilderPackage.v1";
const LINES_PER_CHUNK = 32;
const PAPER_LINE_HEIGHT = 34;
const AVERAGE_CHARS_PER_LINE = 76;
const REMOVED_STARTER_LINE = "Write the raw idea here. Use blocks only when they support the plan.";

const BLOCK_DEFINITIONS: Record<BlockType, BlockDefinition> = {
  phrase: {
    type: "phrase",
    label: "Phrase",
    description: "Short intent line Builder can execute from.",
    starterTitle: "Phrase support",
    starterContent: "Turn this idea into a precise implementation step.",
    icon: Quote,
  },
  note: {
    type: "note",
    label: "Note",
    description: "Context, constraints, reminders, and product truth.",
    starterTitle: "Context note",
    starterContent: "Important context:",
    icon: StickyNote,
  },
  code: {
    type: "code",
    label: "Code",
    description: "Code reference with an AI notice marker.",
    starterTitle: "Code reference",
    starterContent: "function planFeature() {\n  // Add the implementation idea here.\n}",
    icon: Code2,
  },
  report: {
    type: "report",
    label: "Report",
    description: "Findings and formal implementation notes.",
    starterTitle: "Report outline",
    starterContent: "Summary:\nFindings:\nRecommended path:",
    icon: FileText,
  },
  decision: {
    type: "decision",
    label: "Decision",
    description: "A choice, reason, tradeoff, and consequence.",
    starterTitle: "Decision record",
    starterContent: "Decision:\nReason:\nTradeoff:",
    icon: Check,
  },
  task: {
    type: "task",
    label: "Task",
    description: "Actionable steps for Builder.",
    starterTitle: "Task list",
    starterContent: "1. Inspect current behavior\n2. Implement smallest useful change\n3. Verify result",
    icon: CheckSquare,
  },
  research: {
    type: "research",
    label: "Research",
    description: "Questions, facts, unknowns, and conclusion.",
    starterTitle: "Research thread",
    starterContent: "Question:\nKnown facts:\nUnknowns:\nConclusion:",
    icon: Search,
  },
  risk: {
    type: "risk",
    label: "Risk",
    description: "Blockers, regressions, and mitigations.",
    starterTitle: "Risk register",
    starterContent: "Risk:\nImpact:\nMitigation:",
    icon: ShieldAlert,
  },
  "api-contract": {
    type: "api-contract",
    label: "API contract",
    description: "Input, output, errors, and compatibility.",
    starterTitle: "API contract",
    starterContent: "Input:\nOutput:\nErrors:\nCompatibility:",
    icon: Braces,
  },
  checklist: {
    type: "checklist",
    label: "Checklist",
    description: "Acceptance and verification criteria.",
    starterTitle: "Acceptance checklist",
    starterContent: "- [ ] Primary flow works\n- [ ] Empty state is handled\n- [ ] Mobile layout holds",
    icon: ListChecks,
  },
  question: {
    type: "question",
    label: "Question",
    description: "Open product or engineering question.",
    starterTitle: "Open question",
    starterContent: "Question:\nWhy it matters:\nDefault answer:",
    icon: HelpCircle,
  },
  architecture: {
    type: "architecture",
    label: "Architecture",
    description: "Modules, boundaries, and data flow.",
    starterTitle: "Architecture sketch",
    starterContent: "Modules:\nData flow:\nBoundaries:\nFuture extension:",
    icon: BookOpenText,
  },
  picture: {
    type: "picture",
    label: "Picture",
    description: "Local image reference from your computer.",
    starterTitle: "Picture reference",
    starterContent: "",
    icon: FileImage,
  },
};

const BLOCK_LIBRARY = Object.values(BLOCK_DEFINITIONS);

const AI_TOOLS: AiTool[] = [
  { id: "spell", label: "Check spelling", description: "Local cleanup for the active line or block.", icon: Check },
  { id: "refine", label: "Refine", description: "Sharper wording without changing intent.", icon: Wand2 },
  { id: "suggestions", label: "Suggestions", description: "Next support blocks to add.", icon: Lightbulb },
  { id: "research", label: "Research outline", description: "Questions and evidence to gather.", icon: Search },
  { id: "analysis", label: "Report analysis", description: "Extract risks, gaps, and criteria.", icon: FileText },
  { id: "builder", label: "Builder package", description: "Summarize this doc for execution.", icon: Clipboard },
];

const CODE_LANGUAGES = ["typescript", "javascript", "tsx", "json", "css", "python", "markdown"];

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createLine(content = ""): KautilyaDocNode {
  return {
    id: createId("line"),
    kind: "line",
    content,
  };
}

function createBlockNode(type: BlockType, metadata: KautilyaDocNodeMetadata = {}): KautilyaDocNode {
  const definition = BLOCK_DEFINITIONS[type];
  const blockMetadata: KautilyaDocNodeMetadata = { status: "draft", ...metadata };

  if (type === "code") {
    blockMetadata.language = blockMetadata.language ?? "typescript";
    blockMetadata.notifyAi = blockMetadata.notifyAi ?? true;
  }

  return {
    id: createId("block"),
    kind: "block",
    blockType: type,
    title: definition.starterTitle,
    content: definition.starterContent,
    collapsed: false,
    metadata: blockMetadata,
  };
}

function createInitialDraft(): KautilyaDocDraft {
  const now = new Date().toISOString();

  return {
    id: createId("doc"),
    title: "Untitled Kautilya plan",
    nodes: [
      createLine(""),
      createLine(""),
    ],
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

function normalizeMetadata(value: unknown): KautilyaDocNodeMetadata {
  const record = asRecord(value);
  const metadata: KautilyaDocNodeMetadata = {};

  if (!record) return metadata;
  if (typeof record.notifyAi === "boolean") metadata.notifyAi = record.notifyAi;
  if (typeof record.language === "string") metadata.language = record.language;
  if (record.status === "draft" || record.status === "ready") metadata.status = record.status;
  if (typeof record.imageName === "string") metadata.imageName = record.imageName;
  if (typeof record.imageSrc === "string") metadata.imageSrc = record.imageSrc;
  if (typeof record.imageSize === "number") metadata.imageSize = record.imageSize;
  if (typeof record.imageType === "string") metadata.imageType = record.imageType;
  if (typeof record.imageAlt === "string") metadata.imageAlt = record.imageAlt;
  if (Array.isArray(record.tags)) {
    metadata.tags = record.tags.filter((tag): tag is string => typeof tag === "string");
  }

  return metadata;
}

function normalizeNode(value: unknown): KautilyaDocNode | null {
  const record = asRecord(value);
  if (!record) return null;

  if (record.kind === "line") {
    const content = typeof record.content === "string" ? record.content : "";

    return {
      id: typeof record.id === "string" && record.id ? record.id : createId("line"),
      kind: "line",
      content: content === REMOVED_STARTER_LINE ? "" : content,
    };
  }

  if (record.kind === "block" && isBlockType(record.blockType)) {
    const definition = BLOCK_DEFINITIONS[record.blockType];

    return {
      id: typeof record.id === "string" && record.id ? record.id : createId("block"),
      kind: "block",
      blockType: record.blockType,
      title: typeof record.title === "string" && record.title.trim() ? record.title : definition.starterTitle,
      content: typeof record.content === "string" ? record.content : "",
      collapsed: typeof record.collapsed === "boolean" ? record.collapsed : false,
      metadata: normalizeMetadata(record.metadata),
    };
  }

  return null;
}

function normalizeLegacyBlock(value: LegacyBlock): KautilyaDocNode | null {
  if (!isBlockType(value.type)) return null;
  const definition = BLOCK_DEFINITIONS[value.type];

  return {
    id: typeof value.id === "string" && value.id ? value.id : createId("block"),
    kind: "block",
    blockType: value.type,
    title: typeof value.title === "string" && value.title.trim() ? value.title : definition.starterTitle,
    content: typeof value.content === "string" ? value.content : "",
    collapsed: typeof value.collapsed === "boolean" ? value.collapsed : false,
    metadata: normalizeMetadata(value.metadata),
  };
}

function normalizeDraft(value: unknown): KautilyaDocDraft | null {
  const record = asRecord(value);
  if (!record) return null;

  const nodes = Array.isArray(record.nodes)
    ? record.nodes.map(normalizeNode).filter((node): node is KautilyaDocNode => Boolean(node))
    : Array.isArray(record.blocks)
      ? record.blocks
          .map((block) => normalizeLegacyBlock(block as LegacyBlock))
          .filter((node): node is KautilyaDocNode => Boolean(node))
      : [];

  const now = new Date().toISOString();

  return {
    id: typeof record.id === "string" && record.id ? record.id : createId("doc"),
    title: typeof record.title === "string" && record.title.trim() ? record.title : "Untitled Kautilya plan",
    nodes: nodes.length > 0 ? nodes : [createLine()],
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

function estimateNodeLines(node: KautilyaDocNode) {
  if (node.kind === "block") {
    if (node.collapsed) return 2;
    if (node.blockType === "picture") return 10;
    if (node.blockType === "code") return Math.max(8, node.content.split("\n").length + 3);
    return Math.max(3, node.content.split("\n").reduce((total, line) => {
      return total + Math.max(1, Math.ceil(line.length / AVERAGE_CHARS_PER_LINE));
    }, 0) + 2);
  }

  return Math.max(1, node.content.split("\n").reduce((total, line) => {
    return total + Math.max(1, Math.ceil(line.length / AVERAGE_CHARS_PER_LINE));
  }, 0));
}

function buildBuilderPackage(draft: KautilyaDocDraft) {
  const content = draft.nodes
    .map((node, index) => {
      if (node.kind === "line") {
        const line = node.content.trim();
        return line ? `${index + 1}. Phrase: ${line}` : `${index + 1}. Blank line`;
      }

      const blockType = node.blockType ?? "note";
      const definition = BLOCK_DEFINITIONS[blockType];
      const metadata = node.metadata ?? {};

      if (blockType === "picture") {
        return [
          `## ${index + 1}. ${node.title ?? definition.label}`,
          "Type: Picture",
          `Image: ${metadata.imageName ?? "local image"}`,
          `Mime: ${metadata.imageType ?? "unknown"}`,
          `Alt note: ${metadata.imageAlt || node.content || "(none)"}`,
        ].join("\n");
      }

      const notifyLine = metadata.notifyAi ? "\nAI notice: inspect this block carefully." : "";
      const languageLine = blockType === "code" ? `\nLanguage: ${metadata.language ?? "text"}` : "";

      return [
        `## ${index + 1}. ${node.title ?? definition.label}`,
        `Type: ${definition.label}`,
        `State: ${node.collapsed ? "collapsed in Docs" : "expanded in Docs"}${languageLine}${notifyLine}`,
        node.content.trim() || "(empty block)",
      ].join("\n");
    })
    .join("\n\n");

  return [
    "# Kautilya Docs Builder Package",
    `Document: ${draft.title}`,
    `Updated: ${draft.updatedAt}`,
    "",
    "Builder instruction: convert these ordered planning phrases and support blocks into a precise implementation path. Preserve intent, resolve ambiguity explicitly, and ask only if a blocker cannot be inferred.",
    "",
    content,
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

function getNodeText(node: KautilyaDocNode | null) {
  if (!node) return "";
  if (node.kind === "block" && node.blockType === "picture") {
    return node.metadata?.imageAlt ?? node.content;
  }
  return node.content;
}

function runLocalTool(toolId: AiToolId, activeNode: KautilyaDocNode | null, draft: KautilyaDocDraft): AssistantResult {
  const content = getNodeText(activeNode);
  const targetTitle = activeNode?.kind === "line" ? "active line" : activeNode?.title ?? "current plan";

  if (toolId === "spell") {
    const replacement = createSpellCheckedText(content);
    const changed = replacement !== content;

    return {
      title: "Local spelling pass",
      body: changed
        ? "Found common spelling issues and prepared a cleaned version for the active item."
        : "No obvious local spelling issues were found. Proper nouns and technical names were left untouched.",
      bullets: changed
        ? ["Review the replacement before applying it.", "This is local text cleanup, not a real AI review."]
        : ["Use refine if the sentence structure still feels weak."],
      replacement: changed ? replacement : undefined,
    };
  }

  if (toolId === "refine") {
    return {
      title: "Refined wording",
      body: "Prepared a sharper version that keeps the original intent and removes loose wording.",
      bullets: ["Good for turning raw lines into Builder-ready instruction.", "Apply only if it still says what you mean."],
      replacement: createRefinedText(content),
    };
  }

  if (toolId === "suggestions") {
    return {
      title: "Suggested support blocks",
      body: `The next useful structure for ${targetTitle} is to add execution evidence only where needed.`,
      bullets: [
        "Add a decision block when a choice must be locked.",
        "Add a risk block before Builder touches fragile flows.",
        "Add an acceptance checklist before export.",
      ],
    };
  }

  if (toolId === "research") {
    return {
      title: "Research outline",
      body: "Use this when a line needs verification before implementation.",
      bullets: [
        "What fact would change the implementation path?",
        "Which files, APIs, or user flows need inspection?",
        "What can be assumed safely for version one?",
      ],
    };
  }

  if (toolId === "analysis") {
    const blockCount = draft.nodes.filter((node) => node.kind === "block").length;
    const lineCount = draft.nodes.filter((node) => node.kind === "line" && node.content.trim()).length;

    return {
      title: "Document analysis",
      body: "Local analysis of the current manuscript structure.",
      bullets: [
        `${lineCount} written planning lines are present.`,
        `${blockCount} support blocks are embedded.`,
        `${draft.nodes.filter((node) => node.kind === "block" && node.blockType === "picture").length} picture references will export as metadata.`,
      ],
    };
  }

  return {
    title: "Builder package ready",
    body: "The package preserves ordered lines, support blocks, collapsed state, code markers, and picture metadata.",
    bullets: [
      "Copy the package before opening Builder.",
      "Free writing lines become planning phrases.",
      "No direct Builder state injection is used in this version.",
    ],
  };
}

function AutoGrowTextarea({
  autoFocus = false,
  className,
  lineHeight = PAPER_LINE_HEIGHT,
  onChange,
  onFocus,
  onKeyDown,
  placeholder,
  value,
}: {
  autoFocus?: boolean;
  className: string;
  lineHeight?: number;
  onChange: (value: string) => void;
  onFocus: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder: string;
  value: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    const nextHeight = Math.max(lineHeight, Math.ceil(textarea.scrollHeight / lineHeight) * lineHeight);
    textarea.style.height = `${nextHeight}px`;
  }, [lineHeight]);

  useEffect(() => {
    resize();
  }, [resize, value]);

  return (
    <textarea
      autoFocus={autoFocus}
      className={className}
      onChange={(event) => {
        onChange(event.target.value);
        window.requestAnimationFrame(resize);
      }}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      ref={textareaRef}
      spellCheck
      value={value}
    />
  );
}

function ManuscriptLine({
  active,
  node,
  onActivate,
  onChange,
  onCreateLineAfter,
}: {
  active: boolean;
  node: KautilyaDocNode;
  onActivate: () => void;
  onChange: (value: string) => void;
  onCreateLineAfter: () => void;
}) {
  return (
    <div className={`kdocs-line-row${active ? " kdocs-line-row--active" : ""}`}>
      <AutoGrowTextarea
        autoFocus={active}
        className="kdocs-line-input"
        onChange={onChange}
        onFocus={onActivate}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            onCreateLineAfter();
          }
        }}
        placeholder=""
        value={node.content}
      />
    </div>
  );
}

function SupportBlock({
  active,
  node,
  monacoTheme,
  onActivate,
  onChange,
  onDelete,
  onMetadataChange,
  onReplaceImage,
  onTitleChange,
  onToggleCollapse,
}: {
  active: boolean;
  node: KautilyaDocNode;
  monacoTheme: "vs" | "vs-dark";
  onActivate: () => void;
  onChange: (value: string) => void;
  onDelete: () => void;
  onMetadataChange: (metadata: Partial<KautilyaDocNodeMetadata>) => void;
  onReplaceImage: () => void;
  onTitleChange: (value: string) => void;
  onToggleCollapse: () => void;
}) {
  const blockType = node.blockType ?? "note";
  const definition = BLOCK_DEFINITIONS[blockType];
  const Icon = definition.icon;
  const metadata = node.metadata ?? {};
  const language = metadata.language ?? "typescript";

  return (
    <article
      className={`kdocs-support-block${active ? " kdocs-support-block--active" : ""}${node.collapsed ? " kdocs-support-block--collapsed" : ""}`}
      onClick={onActivate}
    >
      <div className="kdocs-support-block__header">
        <button
          aria-label={node.collapsed ? "Expand block" : "Collapse block"}
          className="kdocs-mini-button kdocs-support-block__collapse"
          onClick={onToggleCollapse}
          type="button"
        >
          <ChevronDown size={15} />
        </button>
        <span className="kdocs-support-block__type">
          <Icon size={14} />
          {definition.label}
        </span>
        <input
          aria-label={`${definition.label} title`}
          className="kdocs-support-block__title"
          onChange={(event) => onTitleChange(event.target.value)}
          onFocus={onActivate}
          value={node.title ?? definition.starterTitle}
        />
        <button aria-label="Delete block" className="kdocs-mini-button kdocs-danger-button" onClick={onDelete} type="button">
          <Trash2 size={14} />
        </button>
      </div>

      {!node.collapsed ? (
        <div className="kdocs-support-block__body">
          {blockType === "code" ? (
            <div className="kdocs-code-shell">
              <div className="kdocs-code-shell__bar">
                <label>
                  Language
                  <select onChange={(event) => onMetadataChange({ language: event.target.value })} value={language}>
                    {CODE_LANGUAGES.map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="kdocs-notify-toggle">
                  <input
                    checked={Boolean(metadata.notifyAi)}
                    onChange={(event) => onMetadataChange({ notifyAi: event.target.checked })}
                    type="checkbox"
                  />
                  Notify AI
                </label>
              </div>
              <Editor
                height="214px"
                language={language}
                onChange={(value) => onChange(value ?? "")}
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
                value={node.content}
              />
            </div>
          ) : blockType === "picture" ? (
            <div className="kdocs-picture-block">
              {metadata.imageSrc ? (
                <img alt={metadata.imageAlt || metadata.imageName || "Docs upload"} src={metadata.imageSrc} />
              ) : (
                <div className="kdocs-picture-block__empty">
                  <ImagePlus size={24} />
                  <span>No image selected.</span>
                </div>
              )}
              <div className="kdocs-picture-block__meta">
                <strong>{metadata.imageName ?? "Local picture"}</strong>
                <span>{metadata.imageSize ? `${Math.round(metadata.imageSize / 1024)} KB` : "Stored locally in this draft"}</span>
              </div>
              <AutoGrowTextarea
                className="kdocs-block-note"
                lineHeight={24}
                onChange={(value) => onMetadataChange({ imageAlt: value })}
                onFocus={onActivate}
                placeholder="Describe why this image matters..."
                value={metadata.imageAlt ?? node.content}
              />
              <button className="kdocs-secondary-button kdocs-picture-block__replace" onClick={onReplaceImage} type="button">
                Replace image
              </button>
            </div>
          ) : (
            <AutoGrowTextarea
              className="kdocs-block-note"
              lineHeight={28}
              onChange={onChange}
              onFocus={onActivate}
              placeholder={definition.starterContent}
              value={node.content}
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
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [assistantResult, setAssistantResult] = useState<AssistantResult>(() =>
    runLocalTool("suggestions", null, createInitialDraft()),
  );
  const [exportStatus, setExportStatus] = useState("Package not copied yet.");
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "unsupported" | "error">("idle");
  const [voiceMessage, setVoiceMessage] = useState("Mic inserts speech into the active line.");
  const [focusMode, setFocusMode] = useState(false);
  const [pendingPictureRequest, setPendingPictureRequest] = useState<PendingPictureRequest | null>(null);
  const recognitionRef = useRef<LocalSpeechRecognition | null>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);

  const pageStyle: CSSProperties = { colorScheme: mode };

  const activeNode = useMemo(() => {
    return draft.nodes.find((node) => node.id === activeNodeId) ?? draft.nodes[0] ?? null;
  }, [activeNodeId, draft.nodes]);

  const builderPackage = useMemo(() => buildBuilderPackage(draft), [draft]);
  const estimatedLines = useMemo(() => draft.nodes.reduce((total, node) => total + estimateNodeLines(node), 0), [draft.nodes]);
  const chunkCount = Math.max(1, Math.ceil(estimatedLines / LINES_PER_CHUNK));
  const filledLineCount = draft.nodes.filter((node) => node.kind === "line" && node.content.trim()).length;
  const supportBlockCount = draft.nodes.filter((node) => node.kind === "block").length;

  useEffect(() => {
    if (activeNodeId && draft.nodes.some((node) => node.id === activeNodeId)) return;
    setActiveNodeId(draft.nodes[0]?.id ?? null);
  }, [activeNodeId, draft.nodes]);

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

  const insertNodeAfter = useCallback(
    (anchorId: string | null, node: KautilyaDocNode) => {
      commitDraft((current) => {
        const anchorIndex = anchorId ? current.nodes.findIndex((entry) => entry.id === anchorId) : -1;
        const insertIndex = anchorIndex >= 0 ? anchorIndex + 1 : current.nodes.length;
        const nodes = [...current.nodes];
        nodes.splice(insertIndex, 0, node);
        return { ...current, nodes };
      });
      setActiveNodeId(node.id);
    },
    [commitDraft],
  );

  const updateNode = useCallback(
    (nodeId: string, patch: Partial<KautilyaDocNode>) => {
      commitDraft((current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                ...patch,
                metadata: patch.metadata ? { ...node.metadata, ...patch.metadata } : node.metadata,
              }
            : node,
        ),
      }));
    },
    [commitDraft],
  );

  const addLineAfter = useCallback(
    (nodeId: string | null = activeNodeId) => {
      insertNodeAfter(nodeId, createLine());
    },
    [activeNodeId, insertNodeAfter],
  );

  const addBlock = useCallback(
    (type: BlockType) => {
      if (type === "picture") {
        setPendingPictureRequest({ mode: "insert", afterId: activeNodeId });
        pictureInputRef.current?.click();
        return;
      }

      insertNodeAfter(activeNodeId, createBlockNode(type));
    },
    [activeNodeId, insertNodeAfter],
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      commitDraft((current) => {
        const nodes = current.nodes.filter((node) => node.id !== nodeId);
        return { ...current, nodes: nodes.length > 0 ? nodes : [createLine()] };
      });
      setActiveNodeId((current) => (current === nodeId ? null : current));
    },
    [commitDraft],
  );

  const appendVoiceText = useCallback(
    (text: string) => {
      const cleanText = compactText(text);
      if (!cleanText) return;

      commitDraft((current) => {
        const target = current.nodes.find((node) => node.id === activeNodeId);

        if (target?.kind === "line") {
          return {
            ...current,
            nodes: current.nodes.map((node) => {
              if (node.id !== target.id) return node;
              const separator = node.content.trim() ? " " : "";
              return { ...node, content: `${node.content}${separator}${cleanText}` };
            }),
          };
        }

        const newLine = createLine(cleanText);
        const anchorIndex = target ? current.nodes.findIndex((node) => node.id === target.id) : current.nodes.length - 1;
        const nodes = [...current.nodes];
        nodes.splice(Math.max(0, anchorIndex + 1), 0, newLine);
        setActiveNodeId(newLine.id);
        return { ...current, nodes };
      });
    },
    [activeNodeId, commitDraft],
  );

  const runTool = useCallback(
    (toolId: AiToolId) => {
      const result = runLocalTool(toolId, activeNode, draft);
      setAssistantResult(result);
      if (toolId === "builder") setExportStatus("Builder package preview refreshed.");
    },
    [activeNode, draft],
  );

  const applyAssistantReplacement = useCallback(() => {
    if (!assistantResult.replacement || !activeNode) return;

    if (activeNode.kind === "block" && activeNode.blockType === "picture") {
      updateNode(activeNode.id, { metadata: { imageAlt: assistantResult.replacement } });
      return;
    }

    updateNode(activeNode.id, { content: assistantResult.replacement });
  }, [activeNode, assistantResult.replacement, updateNode]);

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

  const handlePictureSelection = useCallback(
    (file: File | null) => {
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const src = typeof reader.result === "string" ? reader.result : "";
        const imageMetadata: KautilyaDocNodeMetadata = {
          imageName: file.name,
          imageSize: file.size,
          imageType: file.type,
          imageSrc: src,
          imageAlt: "",
        };

        if (pendingPictureRequest?.mode === "replace") {
          updateNode(pendingPictureRequest.nodeId, { metadata: imageMetadata });
          setActiveNodeId(pendingPictureRequest.nodeId);
        } else {
          const pictureNode = createBlockNode("picture", imageMetadata);
          insertNodeAfter(pendingPictureRequest?.afterId ?? activeNodeId, pictureNode);
        }

        setPendingPictureRequest(null);
      };
      reader.readAsDataURL(file);
    },
    [activeNodeId, insertNodeAfter, pendingPictureRequest, updateNode],
  );

  const replacePicture = useCallback(
    (nodeId: string) => {
      setPendingPictureRequest({ mode: "replace", nodeId });
      pictureInputRef.current?.click();
    },
    [],
  );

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
      appendVoiceText(transcript);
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
      setVoiceMessage("Listening locally. Speak into the active line.");
    } catch {
      setVoiceState("error");
      setVoiceMessage("Voice could not start. Check browser permissions.");
    }
  }, [appendVoiceText, voiceState]);

  const saveTitle = useCallback(
    (title: string) => {
      commitDraft((current) => ({ ...current, title }));
    },
    [commitDraft],
  );

  const pageClassName = `kdocs-page${focusMode ? " kdocs-page--focus" : ""}`;
  const voiceButtonLabel = voiceState === "listening" ? "Stop voice input" : "Start voice input";

  return (
    <main className={pageClassName} style={pageStyle}>
      <header className="kdocs-topbar">
        <div className="kdocs-brand">
          <span className="kdocs-brand__mark">
            <KautilyaLogo size={24} />
          </span>
          <div>
            <p>Kautilya Docs</p>
            <span>Manuscript planner</span>
          </div>
        </div>

        <label className="kdocs-title-control">
          <span>Document heading</span>
          <input onChange={(event) => saveTitle(event.target.value)} value={draft.title} />
        </label>

        <div className="kdocs-topbar__meta" aria-label="Document statistics">
          <span>{filledLineCount} lines</span>
          <span>{supportBlockCount} blocks</span>
          <span>{chunkCount} paper chunk{chunkCount === 1 ? "" : "s"}</span>
        </div>

        <div className="kdocs-topbar__actions">
          <span className="kdocs-save-pill">Saved {formatDate(draft.updatedAt)}</span>
          <button className="kdocs-secondary-button" onClick={() => setFocusMode((current) => !current)} type="button">
            {focusMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {focusMode ? "Exit focus" : "Focus"}
          </button>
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
              <p className="kdocs-kicker">Support</p>
              <h2>Blocks</h2>
            </div>
            <PanelLeft size={17} />
          </div>
          <p className="kdocs-rail__intro">
            Blocks are optional. They insert below the active line.
          </p>
          <div className="kdocs-block-library">
            {BLOCK_LIBRARY.map((block) => {
              const Icon = block.icon;
              return (
                <button
                  className="kdocs-library-item"
                  key={block.type}
                  onClick={() => addBlock(block.type)}
                  title={block.label}
                  type="button"
                >
                  <span className="kdocs-library-item__icon">
                    <Icon size={17} />
                  </span>
                  <span className="kdocs-library-item__copy">
                    <strong>{block.label}</strong>
                    <small>{block.description}</small>
                  </span>
                  <Plus className="kdocs-library-item__plus" size={14} />
                </button>
              );
            })}
          </div>
        </aside>

        <section className="kdocs-editor-shell" aria-label="Continuous manuscript editor">
          <div className="kdocs-editor-strip">
            <div>
              <p className="kdocs-kicker">2500 BC line logic</p>
              <span>Write directly on ruled lines. Add support blocks only when a thought needs structure.</span>
            </div>
            <button className="kdocs-secondary-button kdocs-line-add-button" onClick={() => addLineAfter()} type="button">
              <Plus size={15} />
              New line
            </button>
          </div>

          <div
            className="kdocs-paper"
            style={{
              "--kdocs-paper-lines": chunkCount * LINES_PER_CHUNK,
            } as CSSProperties}
          >
            <div className="kdocs-paper__chunks" aria-hidden="true">
              {Array.from({ length: chunkCount }, (_, index) => (
                <span className="kdocs-paper__chunk" key={index} />
              ))}
            </div>

            <div className="kdocs-document-flow">
              {draft.nodes.map((node) =>
                node.kind === "line" ? (
                  <ManuscriptLine
                    active={activeNode?.id === node.id}
                    key={node.id}
                    node={node}
                    onActivate={() => setActiveNodeId(node.id)}
                    onChange={(content) => updateNode(node.id, { content })}
                    onCreateLineAfter={() => addLineAfter(node.id)}
                  />
                ) : (
                  <SupportBlock
                    active={activeNode?.id === node.id}
                    key={node.id}
                    monacoTheme={tokens.monacoTheme}
                    node={node}
                    onActivate={() => setActiveNodeId(node.id)}
                    onChange={(content) => updateNode(node.id, { content })}
                    onDelete={() => deleteNode(node.id)}
                    onMetadataChange={(metadata) => updateNode(node.id, { metadata })}
                    onReplaceImage={() => replacePicture(node.id)}
                    onTitleChange={(title) => updateNode(node.id, { title })}
                    onToggleCollapse={() => updateNode(node.id, { collapsed: !node.collapsed })}
                  />
                ),
              )}

            </div>
          </div>

          <div className="kdocs-mic-bar">
            <button
              aria-label={voiceButtonLabel}
              className={`kdocs-mic-button${voiceState === "listening" ? " kdocs-mic-button--active" : ""}`}
              onClick={startVoice}
              title={voiceButtonLabel}
              type="button"
            >
              {voiceState === "listening" ? <MicOff size={17} /> : <Mic size={17} />}
            </button>
            <div className="kdocs-mic-status" role="status">
              <strong>
                {activeNode?.kind === "line"
                  ? "Active: writing line"
                  : activeNode?.kind === "block"
                    ? `Active: ${activeNode.title ?? "support block"}`
                    : "No active line"}
              </strong>
              <span>{voiceMessage}</span>
            </div>
          </div>
        </section>

        {!focusMode ? (
          <aside className="kdocs-rail kdocs-ai-rail" aria-label="Lightweight AI tools">
            <div className="kdocs-rail__head">
              <div>
                <p className="kdocs-kicker">Right panel</p>
                <h2>Light AI</h2>
              </div>
              <button aria-label="Docs settings placeholder" className="kdocs-mini-button" disabled type="button">
                <Settings2 size={16} />
              </button>
            </div>
            <p className="kdocs-rail__intro">
              Local helpers for the active line or support block. No real AI request is sent.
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
                <Bot size={17} />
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
                  Apply locally
                </button>
              ) : null}
            </div>

            <div className="kdocs-export-card">
              <div className="kdocs-export-card__head">
                <div>
                  <p className="kdocs-kicker">Builder export</p>
                  <strong>{exportStatus}</strong>
                </div>
                <button className="kdocs-mini-button" onClick={copyBuilderPackage} type="button">
                  <Copy size={15} />
                </button>
              </div>
              <textarea readOnly value={builderPackage} />
            </div>
          </aside>
        ) : null}
      </section>

      <input
        accept="image/*"
        className="kdocs-hidden-input"
        onChange={(event) => {
          handlePictureSelection(event.target.files?.[0] ?? null);
          event.target.value = "";
        }}
        ref={pictureInputRef}
        type="file"
      />

      <div className="kdocs-focus-corner" aria-hidden={!focusMode}>
        <Focus size={15} />
        Focus mode
      </div>
    </main>
  );
}
