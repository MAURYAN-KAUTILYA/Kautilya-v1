const BLOCKED_COMMAND_PATTERNS = [
  /\brm\s+-rf\b/i,
  /\brm\s+-r\b/i,
  /\bdel\s+\/s\b/i,
  /\bformat\s+[a-z]:/i,
  /\bmkfs\b/i,
  /\bshutdown\b/i,
  /\breboot\b/i,
  /\brestart\b/i,
  /\bpoweroff\b/i,
  /\bgit\s+reset\s+--hard\b/i,
  /\bgit\s+checkout\s+--\b/i,
  /\bgit\s+clean\s+-f\b/i,
  /\bchmod\s+777\b/i,
  /\bchown\s+-R\b/i,
];

const APPROVAL_COMMAND_PATTERNS = [
  />{1,2}/,
  /\btee\b/i,
  /\bsed\s+-i\b/i,
  /\bperl\s+-i\b/i,
  /\b(npm|pnpm|yarn|bun)\s+(install|add|i|update|upgrade)\b/i,
  /\b(npx|pnpm\s+dlx|bunx)\b/i,
  /\b(pip|pip3|poetry)\s+(install|add|update|upgrade)\b/i,
  /\b(brew|apt-get|apt|dnf|yum)\s+(install|upgrade|update|remove)\b/i,
  /\b(prisma|drizzle|knex)\s+(migrate|push|db)\b/i,
  /\b(supabase)\s+(db|functions|deploy)\b/i,
  /\b(docker|docker-compose)\s+(build|up|down|run|exec)\b/i,
  /\b(vite|next|remix|nuxt)\s+dev\b/i,
  /\b(npm|pnpm|yarn|bun)\s+run\s+(dev|start|serve)\b/i,
  /\b(curl|wget)\b.*\b(sh|bash|zsh)\b/i,
];

const BALANCED_COMMAND_PATTERNS = [
  /\b(npm|pnpm|yarn|bun)\s+run\s+build\b/i,
  /\b(npm|pnpm|yarn|bun)\s+run\s+lint\b/i,
  /\b(npm|pnpm|yarn|bun)\s+run\s+test\b/i,
  /\b(npx|pnpm\s+dlx|bunx)\s+tsc\b/i,
  /\btsc\b.*--noEmit\b/i,
];

const ALWAYS_AUTO_PATTERNS = [
  /\brg\b/i,
  /\bgrep\b/i,
  /\bfind\b/i,
  /\bcat\b/i,
  /\btype\b/i,
  /\bls\b/i,
  /\bdir\b/i,
  /\bgit\s+status\b/i,
  /\bgit\s+diff\b/i,
  /\bgit\s+log\b/i,
];

function matchesAny(patterns, command) {
  return patterns.some((pattern) => pattern.test(command));
}

function normalizeCommand(command = '') {
  return String(command || '').trim();
}

export function classifyCommand({
  command,
  approvalMode = 'balanced',
  allowedCommandClasses = [],
} = {}) {
  const normalized = normalizeCommand(command);
  if (!normalized) {
    const result = { class: 'always_blocked', reason: 'empty_command', normalized };
    return enforceAllowlist(result, allowedCommandClasses);
  }

  if (matchesAny(BLOCKED_COMMAND_PATTERNS, normalized)) {
    const result = { class: 'always_blocked', reason: 'blocked_pattern', normalized };
    return enforceAllowlist(result, allowedCommandClasses);
  }

  if (matchesAny(APPROVAL_COMMAND_PATTERNS, normalized)) {
    const result = { class: 'approval_required', reason: 'approval_pattern', normalized };
    return enforceAllowlist(result, allowedCommandClasses);
  }

  if (matchesAny(BALANCED_COMMAND_PATTERNS, normalized)) {
    const result = { class: 'balanced_auto', reason: 'balanced_pattern', normalized };
    return enforceAllowlist(result, allowedCommandClasses);
  }

  if (matchesAny(ALWAYS_AUTO_PATTERNS, normalized)) {
    const result = { class: 'always_auto', reason: 'always_auto_pattern', normalized };
    return enforceAllowlist(result, allowedCommandClasses);
  }

  let inferred = { class: 'approval_required', reason: 'unknown_command', normalized };
  if (approvalMode === 'safe') {
    inferred = { class: 'approval_required', reason: 'safe_mode', normalized };
  } else if (approvalMode === 'balanced') {
    inferred = { class: 'approval_required', reason: 'balanced_default', normalized };
  } else if (approvalMode === 'high') {
    inferred = { class: 'approval_required', reason: 'high_default', normalized };
  }

  return enforceAllowlist(inferred, allowedCommandClasses);
}

function enforceAllowlist(result, allowedCommandClasses) {
  if (!Array.isArray(allowedCommandClasses) || allowedCommandClasses.length === 0) {
    return result;
  }
  if (allowedCommandClasses.includes(result.class)) return result;
  return {
    class: 'always_blocked',
    reason: 'class_not_allowed',
    normalized: result.normalized,
  };
}
