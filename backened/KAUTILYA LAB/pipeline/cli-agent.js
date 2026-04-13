import { z } from 'zod';
import { getVariantModel } from '../models/selector.js';
import { detectProvider, defaultModelForProvider, callProvider } from '../infra/providers.js';
import { summonMessenger } from '../messenger-bridge.js';

const LOGIC_BLOCK_PATH_RE = /(?:^|[\\/])logic-blocks(?:[\\/]|$)/i;
const LOGIC_BLOCK_READ_COMMAND_RE = /\b(cat|type|get-content|gc|rg|grep|findstr|select-string|more|less|head|tail)\b/i;

const REGISTRY_TOOL_NAMES = [
  'search_text',
  'read_file',
  'find_symbol',
  'read_open_tabs',
  'read_selection',
  'get_diagnostics',
  'get_index_status',
  'rebuild_index',
  'verify_workspace',
  'run_command',
  'install_game_deps',
  'apply_patch_preview',
  // Soft Tools: lightweight high-leverage helpers
  'inject_prefab',
  'inject_logic',
  'scan_blueprint',
];

const ACTION_TOOL_NAMES = [
  ...REGISTRY_TOOL_NAMES,
  'research',
];

const ACTION_SCHEMA = z.object({
  mode: z.enum(['inspect', 'verify', 'edit', 'done']).default('inspect'),
  tool: z.enum(ACTION_TOOL_NAMES),
  input: z.record(z.any()).default({}),
  query: z.string().optional(),
  reason: z.string().default(''),
  expectedOutcome: z.string().default(''),
}).superRefine((action, ctx) => {
  // research validation
  if (action.tool === 'research') {
    const query = typeof action.query === 'string' && action.query.trim()
      ? action.query.trim()
      : typeof action.input?.query === 'string' && action.input.query.trim()
        ? action.input.query.trim()
        : '';
    if (!query) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Research actions require a query.',
        path: ['query'],
      });
    }
  }

  // inject_prefab validation
  if (action.tool === 'inject_prefab') {
    const engine = action.input?.engine_type;
    const target = action.input?.target_directory;
    if (typeof engine !== 'string' || !['3D-Heavy', '3D-ThreeJS', '2D-Phaser'].includes(engine)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'inject_prefab requires engine_type to be "3D-Heavy", "3D-ThreeJS", or "2D-Phaser"',
        path: ['input', 'engine_type'],
      });
    }
    if (typeof target !== 'string' || !target.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'inject_prefab requires a non-empty target_directory.',
        path: ['input', 'target_directory'],
      });
    }
  }

  // scan_blueprint validation
  if (action.tool === 'scan_blueprint') {
    const filePath = action.input?.file_path || action.input?.path;
    if (typeof filePath !== 'string' || !filePath.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'scan_blueprint requires a file_path string.',
        path: ['input', 'file_path'],
      });
    }
  }

  if (action.tool === 'install_game_deps') {
    const packages = action.input?.packages;
    if (!Array.isArray(packages) || packages.length === 0 || packages.some((pkg) => !String(pkg || '').trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'install_game_deps requires a non-empty packages array.',
        path: ['input', 'packages'],
      });
    }
  }

  if (action.tool === 'inject_logic') {
    const targetFile = action.input?.target_file;
    const overrideCode = action.input?.override_code;
    if (typeof targetFile !== 'string' || !targetFile.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'inject_logic requires a target_file string.',
        path: ['input', 'target_file'],
      });
    }
    if (typeof overrideCode !== 'string' || !overrideCode.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'inject_logic requires override_code text.',
        path: ['input', 'override_code'],
      });
    }
  }
});

const PLAN_SCHEMA = z.object({
  plan: z.array(z.string()).default([]),
});

const READ_ONLY_TOOLS = new Set([
  'search_text',
  'read_file',
  'find_symbol',
  'read_open_tabs',
  'read_selection',
  'get_diagnostics',
  'get_index_status',
  'rebuild_index',
  'research',
  'scan_blueprint',
]);

const INSPECTION_TOOLS = new Set([
  'search_text',
  'read_file',
  'find_symbol',
  'read_open_tabs',
  'read_selection',
  'get_diagnostics',
  'get_index_status',
  'rebuild_index',
  'research',
  'scan_blueprint',
]);

function safeParseJson(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

function compressText(text, limit = 1200) {
  const clean = String(text || '');
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, Math.floor(limit * 0.6))}\n...\n${clean.slice(-Math.floor(limit * 0.3))}`;
}

function getResearchQuery(action) {
  if (typeof action?.query === 'string' && action.query.trim()) return action.query.trim();
  if (typeof action?.input?.query === 'string' && action.input.query.trim()) return action.input.query.trim();
  return '';
}

function isLogicBlockReadAttempt(command = '') {
  const normalized = String(command || '');
  return LOGIC_BLOCK_PATH_RE.test(normalized) && LOGIC_BLOCK_READ_COMMAND_RE.test(normalized);
}

function summarizeToolResult({ tool, result }) {
  if (!result) return 'No result.';
  if (tool === 'search_text' || tool === 'find_symbol') {
    const items = Array.isArray(result.results) ? result.results.slice(0, 6) : [];
    return items.length
      ? items.map((entry) => `${entry.path}${entry.snippet ? ` — ${compressText(entry.snippet, 180)}` : ''}`).join('\n')
      : 'No matches.';
  }
  if (tool === 'read_file') {
    if (result.kind !== 'text') return result.message || `Read ${result.kind} file.`;
    return compressText(result.content, 1200);
  }
  if (tool === 'get_diagnostics') {
    const diagnostics = Array.isArray(result.diagnostics) ? result.diagnostics : [];
    return diagnostics.length
      ? diagnostics.slice(0, 8).map((d) => `${d.file}:${d.line}:${d.column} ${d.level} ${d.message}`).join('\n')
      : 'No diagnostics.';
  }
  if (tool === 'verify_workspace') {
    const checks = Array.isArray(result.checks) ? result.checks : [];
    const summary = checks.map((c) => `${c.name}: ${c.status}`).join(', ');
    return `overall: ${result.overall || 'unknown'}${summary ? `; ${summary}` : ''}`;
  }
  if (tool === 'run_command') {
    const parts = [
      result.commandPolicy ? `policy: ${result.commandPolicy.class}` : '',
      result.commandRisk?.warning ? `risk: ${result.commandRisk.warning}` : '',
      result.code !== undefined ? `exit ${result.code}` : '',
    ].filter(Boolean).join(' | ');
    const out = compressText(result.stdout || result.stderr || result.error || '', 1200);
    return `${parts}${out ? `\n${out}` : ''}`.trim();
  }
  if (tool === 'apply_patch_preview') {
    const file = result.files?.[0];
    const stats = file?.stats ? `+${file.stats.added ?? 0}/-${file.stats.removed ?? 0}` : '';
    return `patch ${result.patchId || ''} ${file?.path || ''} ${stats}`.trim();
  }
  if (tool === 'research') {
    const sources = Array.isArray(result.sources) ? result.sources.slice(0, 4) : [];
    const screenshots = Array.isArray(result.screenshotPaths) ? result.screenshotPaths.slice(0, 4) : [];
    const references = Array.isArray(result.designRefs) ? result.designRefs.slice(0, 4) : [];
    const parts = [
      'Verified Research Data',
      compressText(result.research || result.summary || '', 900),
      sources.length ? `Sources:\n${sources.map((source) => `- ${source.title || source.url || 'source'}${source.url ? `: ${source.url}` : ''}`).join('\n')}` : '',
      references.length ? `Design refs:\n${references.map((ref) => `- ${ref}`).join('\n')}` : '',
      screenshots.length ? `Screenshots:\n${screenshots.map((filePath) => `- ${filePath}`).join('\n')}` : '',
      result.storageDirectory ? `Research assets directory: ${result.storageDirectory}` : '',
    ].filter(Boolean);
    return parts.join('\n\n');
  }
  if (tool === 'scan_blueprint') {
    if (!result) return 'No result.';
    if (typeof result.skeleton === 'string') return compressText(result.skeleton, 1200);
    return compressText(JSON.stringify(result), 1200);
  }
  if (tool === 'inject_prefab') {
    if (!result) return 'No result.';
    if (result.success) return `Injected prefabs to ${result.target || result.destination || ''} (${(result.filesCopied || []).length} files)`;
    return `Prefab injection failed: ${result.error || result.message || JSON.stringify(result)}`;
  }
  if (tool === 'inject_logic') {
    if (!result) return 'No result.';
    if (result.success) return `Appended logic override to ${result.path || ''} (${result.appendedBytes || 0} bytes)`;
    return `Logic injection failed: ${result.error || result.message || JSON.stringify(result)}`;
  }
  if (tool === 'install_game_deps') {
    const parts = [
      Array.isArray(result.packages) ? `packages: ${result.packages.join(', ')}` : '',
      result.commandPolicy ? `policy: ${result.commandPolicy.class}` : '',
      result.commandRisk?.warning ? `risk: ${result.commandRisk.warning}` : '',
      result.code !== undefined ? `exit ${result.code}` : '',
    ].filter(Boolean).join(' | ');
    const out = compressText(result.stdout || result.stderr || result.error || '', 1200);
    return `${parts}${out ? `\n${out}` : ''}`.trim();
  }
  return compressText(JSON.stringify(result), 1200);
}

function buildLoopSummary(actionHistory, lastResultSummary) {
  return actionHistory.length
    ? `CLI loop complete. Steps: ${actionHistory.join(', ')}.${lastResultSummary ? ` Last result: ${lastResultSummary}` : ''}`
    : 'CLI loop complete.';
}

function isReadOnlyMode(medium, commandDirectives = {}) {
  const effectiveMedium = String(commandDirectives?.effectiveMedium || medium || '').toLowerCase();
  return effectiveMedium === 'ask';
}

async function executeCliAction({
  action,
  toolRegistry,
  toolContexts,
  cliProfile,
  send,
  approved = false,
}) {
  send({ type: 'cli_action', action });

  try {
    let result = null;
    let summary = '';

    if (action.tool === 'apply_patch_preview') {
      result = await toolRegistry.executeTool({
        name: 'apply_patch_preview',
        input: action.input,
        context: toolContexts.write,
      });
      send({ type: 'patch_preview', file: result?.files?.[0]?.path, patchSet: result });
    } else if (action.tool === 'verify_workspace') {
      result = await toolRegistry.executeTool({
        name: 'verify_workspace',
        input: action.input,
        context: toolContexts.exec,
      });
    } else if (action.tool === 'run_command') {
      const input = { ...action.input };
      if (!input.runtimeMode) {
        input.runtimeMode =
          cliProfile.runtimeTarget === 'sandbox'
            ? 'sandbox'
            : cliProfile.runtimeTarget === 'dual'
              ? 'auto'
              : 'local';
      }
      result = await toolRegistry.executeTool({
        name: 'run_command',
        input,
        context: {
          ...toolContexts.exec,
          approvalOverride: approved,
        },
      });
    } else if (action.tool === 'install_game_deps') {
      result = await toolRegistry.executeTool({
        name: 'install_game_deps',
        input: action.input,
        context: {
          ...toolContexts.exec,
          approvalOverride: approved,
        },
      });
    } else if (action.tool === 'research') {
      const query = getResearchQuery(action);
      result = await summonMessenger(query);
    } else if (action.tool === 'scan_blueprint') {
      result = await toolRegistry.executeTool({
        name: 'scan_blueprint',
        input: action.input,
        context: toolContexts.read,
      });
    } else if (action.tool === 'inject_prefab') {
      result = await toolRegistry.executeTool({
        name: 'inject_prefab',
        input: action.input,
        context: toolContexts.write,
      });
    } else if (action.tool === 'inject_logic') {
      result = await toolRegistry.executeTool({
        name: 'inject_logic',
        input: action.input,
        context: toolContexts.write,
      });
    } else {
      result = await toolRegistry.executeTool({
        name: action.tool,
        input: action.input,
        context: toolContexts.read,
      });
    }

    summary = summarizeToolResult({ tool: action.tool, result });
    send({ type: 'cli_result', action, summary });
    return { status: 'completed', result, summary };
  } catch (err) {
    if (err?.code === 'CLI_APPROVAL_REQUIRED') {
      return {
        status: 'awaiting_approval',
        approval: {
          action,
          policy: err.policy,
        },
      };
    }
    if (err?.code === 'CLI_BLOCKED') {
      send({ type: 'cli_blocked', action, policy: err.policy });
      return {
        status: 'blocked',
        summary: `Command blocked by policy: ${err.policy?.reason || 'blocked'}`,
      };
    }
    const summary = `Error: ${err?.message || 'tool_failed'}`;
    send({ type: 'cli_result', action, summary });
    return { status: 'failed', summary };
  }
}

function buildSystemPrompt({ toolSchema, cliProfile, commandBudget }) {
  const registryToolList = toolSchema
    .map((tool) => `- ${tool.name}: ${tool.description} | input: ${JSON.stringify(tool.inputSchema || {})}`)
    .join('\n');
  const messengerTool = '- research: dispatch Messenger in WSL for live docs, external debugging research, UI or design inspiration, and screenshot-backed findings | input: {"query":"string"}';
  return [
    'You are Kautilya CLI-first agent.',
    'Always act tool-first. Start with search/read/diagnose before editing.',
    'ZERO_TOKEN_LOGIC_PROTOCOL: treat any logic-blocks/ directory as a black-box heavy prefab armory.',
    'Never read logic-blocks/ with read_file, scan_blueprint, or raw terminal commands. Reference those files by path only.',
    'Use inject_prefab to copy heavy prefabs, install_game_deps to install prefab dependencies, and inject_logic to append behavior overrides.',
    'For Blender-style 3D gizmos, prefer inject_prefab with engine_type "3D-Heavy" and install_game_deps with ["three","three-stdlib","tweakpane"] when the project does not already have those packages.',
    'You have a parallel agent named Messenger living in the WSL environment.',
    'Use research immediately for latest documentation or library versions after 2024, UI or UX inspiration or how a website looks, and complex debugging that needs external docs, GitHub issues, or forums.',
    'Messenger returns Verified Research Data. Screenshot assets are saved to C:\\Kautilya\\research when available.',
    'Return strict JSON only. One action at a time. No prose outside JSON.',
    'If you are done, emit {"mode":"done","tool":"read_file","input":{},"reason":"done","expectedOutcome":"summary"} (tool ignored).',
    `CLI_MODE=tool_first`,
    `APPROVAL_MODE=${cliProfile.cliApprovalMode || 'balanced'}`,
    `RUNTIME_TARGET=${cliProfile.runtimeTarget || 'local'}`,
    `WRITE_MODE=patch_only`,
    `COMMAND_BUDGET=${commandBudget}`,
    `OUTPUT_COMPRESSION=on`,
    '',
    'TOOLS:',
    registryToolList,
    messengerTool,
  ].join('\n');
}

async function callOpenRouter(model, messages, system, referer) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': referer || 'http://localhost:3002',
      'X-Title': 'Kautilya-CLI',
    },
    body: JSON.stringify({
      model,
      messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
      // Cap max tokens to avoid billing/credit overruns
      max_tokens: 2000,
    }),
  });
  const d = await r.json();
  return d.choices?.[0]?.message?.content ?? '';
}

async function callCliModel({ sessionKey, userModel, variant, messages, system, referer }) {
  if (sessionKey?.key) {
    const provider = sessionKey.provider || detectProvider(sessionKey.key);
    const model = userModel || sessionKey.model || defaultModelForProvider(provider);
    return callProvider({
      provider,
      apiKey: sessionKey.key,
      model,
      messages,
      system,
    });
  }
  const model = getVariantModel(variant, 'G');
  return callOpenRouter(model, messages, system, referer);
}

export async function runCliAgent({
  message,
  variant,
  section,
  medium,
  userModel,
  sessionKey,
  toolRegistry,
  toolContexts,
  cliProfile,
  commandDirectives,
  send,
  referer,
  loopState = null,
}) {
  const commandBudget = Math.max(1, Number(cliProfile.commandBudget || 8));
  const tools = toolRegistry.getToolSchema().filter((tool) => REGISTRY_TOOL_NAMES.includes(tool.name));
  const system = buildSystemPrompt({ toolSchema: tools, cliProfile, commandBudget });

  if (!loopState) {
    const planPrompt = [
      'Return JSON only with a short plan.',
      'Schema: {"plan":["step 1","step 2","step 3"]}',
      'Inspection-first: Begin by listing the minimal search/read/diagnostic steps required to verify repo state before any run_command or edit.',
      'Delegation rule: If current external docs, library versions, or web-only behavior are required, include a research step using `research` (via Messenger) immediately.',
      'Failure handling: If the plan may run commands that could fail noisily, include at least one diagnostic step to capture exact error/line before retry or edit.',
      'Keep plan short and tool-first.',
    ].join('\n');

    const planRaw = await callCliModel({
      sessionKey,
      userModel,
      variant,
      messages: [{ role: 'user', content: message }],
      system: planPrompt,
      referer,
    });
    const planJson = safeParseJson(planRaw);
    const plan = PLAN_SCHEMA.safeParse(planJson || {});
    send({
      type: 'cli_plan',
      plan: plan.success ? plan.data.plan : [],
      budget: commandBudget,
    });
  }

  let remaining = Number.isFinite(Number(loopState?.remaining)) ? Number(loopState.remaining) : commandBudget;
  let lastResultSummary = String(loopState?.lastResultSummary || '');
  const actionHistory = Array.isArray(loopState?.actionHistory) ? [...loopState.actionHistory] : [];
  let hasInspected = Boolean(loopState?.hasInspected);

  if (loopState?.pendingResolution?.action) {
    const resumedAction = loopState.pendingResolution.action;
    if (loopState.pendingResolution.decision === 'allow') {
      const resumed = await executeCliAction({
        action: resumedAction,
        toolRegistry,
        toolContexts,
        cliProfile,
        send,
        approved: true,
      });
      if (resumed.status !== 'completed') {
        return {
          status: resumed.status,
          summary: resumed.summary || buildLoopSummary(actionHistory, lastResultSummary),
          actionHistory,
        };
      }
      remaining -= 1;
      actionHistory.push(`${resumedAction.tool} (${resumedAction.mode})`);
      lastResultSummary = resumed.summary;
      if (INSPECTION_TOOLS.has(resumedAction.tool)) hasInspected = true;
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
    } else {
      const deniedSummary = `User denied ${resumedAction.tool}. Continue with other safe actions.`;
      send({ type: 'cli_result', action: resumedAction, summary: deniedSummary });
      remaining -= 1;
      actionHistory.push(`${resumedAction.tool} (denied)`);
      lastResultSummary = deniedSummary;
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
    }
  }

  while (remaining > 0) {
    const contextLines = [
      `REQUEST: ${message}`,
      `SECTION: ${section} | MEDIUM: ${medium}`,
      `BUDGET_REMAINING: ${remaining}`,
      lastResultSummary ? `LAST_RESULT:\n${lastResultSummary}` : '',
      actionHistory.length ? `RECENT_ACTIONS:\n${actionHistory.slice(-4).join('\n')}` : '',
    ].filter(Boolean).join('\n\n');

    const raw = await callCliModel({
      sessionKey,
      userModel,
      variant,
      messages: [{ role: 'user', content: contextLines }],
      system,
      referer,
    });

    const json = safeParseJson(raw);
    const parsed = ACTION_SCHEMA.safeParse(json || {});
    if (!parsed.success) {
      send({ type: 'cli_blocked', reason: 'invalid_action', detail: raw?.slice(0, 300) || '' });
      return {
        status: 'blocked',
        summary: buildLoopSummary(actionHistory, lastResultSummary),
        actionHistory,
      };
    }

    const action = parsed.data;
    if (action.mode === 'done') {
      send({ type: 'cli_result', action, summary: 'Done.' });
      return {
        status: 'completed',
        summary: buildLoopSummary(actionHistory, lastResultSummary),
        actionHistory,
      };
    }

    if (action.mode === 'edit' && String(medium).toLowerCase() !== 'build') {
      lastResultSummary = 'Edits are only allowed in build mode.';
      remaining -= 1;
      send({ type: 'cli_blocked', reason: 'edit_not_allowed', detail: lastResultSummary });
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
      continue;
    }

    if (isReadOnlyMode(medium, commandDirectives) && !READ_ONLY_TOOLS.has(action.tool)) {
      lastResultSummary = 'Ask mode is read-only. Use search, read, symbols, or diagnostics only.';
      remaining -= 1;
      send({ type: 'cli_blocked', action, reason: 'read_only_mode', detail: lastResultSummary });
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
      continue;
    }

    if (action.tool === 'run_command' && isLogicBlockReadAttempt(action.input?.command)) {
      lastResultSummary = 'logic-blocks are opaque heavy prefabs. Do not read them through terminal commands; reference the file path or use inject_logic for overrides.';
      remaining -= 1;
      send({ type: 'cli_blocked', action, reason: 'logic_block_black_box', detail: lastResultSummary });
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
      continue;
    }

    if ((action.tool === 'run_command' || action.tool === 'verify_workspace' || action.tool === 'apply_patch_preview') && !hasInspected) {
      lastResultSummary = 'Inspect first with search, read, symbol, or diagnostics before verify, edit, or command execution.';
      remaining -= 1;
      send({ type: 'cli_blocked', action, reason: 'inspection_required', detail: lastResultSummary });
      send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
      continue;
    }

    const execution = await executeCliAction({
      action,
      toolRegistry,
      toolContexts,
      cliProfile,
      send,
    });

    if (execution.status === 'awaiting_approval') {
      return {
        status: 'awaiting_approval',
        summary: buildLoopSummary(actionHistory, lastResultSummary),
        actionHistory,
        loopState: {
          remaining,
          lastResultSummary,
          actionHistory,
          hasInspected,
        },
        pendingApproval: execution.approval,
      };
    }

    if (execution.status !== 'completed') {
      lastResultSummary = execution.summary || lastResultSummary;
      return {
        status: execution.status,
        summary: buildLoopSummary(actionHistory, lastResultSummary),
        actionHistory,
      };
    }

    remaining -= 1;
    actionHistory.push(`${action.tool} (${action.mode})`);
    lastResultSummary = execution.summary;
    if (INSPECTION_TOOLS.has(action.tool)) hasInspected = true;
    send({ type: 'cli_budget', remaining, used: commandBudget - remaining, limit: commandBudget });
  }

  if (remaining <= 0) {
    send({ type: 'cli_budget', remaining: 0, used: commandBudget, limit: commandBudget });
    send({ type: 'cli_blocked', reason: 'budget_exhausted' });
  }

  return {
    status: 'completed',
    summary: buildLoopSummary(actionHistory, lastResultSummary),
    actionHistory,
  };
}
