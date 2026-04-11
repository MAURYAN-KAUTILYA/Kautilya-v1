import { spawn } from 'node:child_process';

const DEFAULT_WSL_USER = process.env.KAUTILYA_WSL_USER || process.env.WSL_USER || 'your_user';
const DEFAULT_MESSENGER_SCRIPT = process.env.KAUTILYA_MESSENGER_WSL_SCRIPT || `/home/${DEFAULT_WSL_USER}/kautilya/messenger.py`;
const DEFAULT_RESEARCH_DIR = process.env.KAUTILYA_RESEARCH_DIR || 'C:\\Kautilya\\research';
const DEFAULT_TIMEOUT_MS = Math.max(5_000, Number(process.env.KAUTILYA_MESSENGER_TIMEOUT_MS || 120_000));

function extractJsonPayload(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

function mapWslPathToWindows(value) {
  if (typeof value !== 'string') return value;
  const match = value.match(/^\/mnt\/([a-zA-Z])\/(.+)$/);
  if (!match) return value;
  const drive = match[1].toUpperCase();
  const remainder = match[2].replace(/\//g, '\\');
  return `${drive}:\\${remainder}`;
}

function mapPathsDeep(value) {
  if (Array.isArray(value)) return value.map((entry) => mapPathsDeep(entry));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, mapPathsDeep(entry)]),
    );
  }
  if (typeof value === 'string') return mapWslPathToWindows(value);
  return value;
}

function normalizeMessengerResult(result, query, stdout = '') {
  const normalized = result && typeof result === 'object' ? mapPathsDeep(result) : null;
  const screenshotPaths = [
    ...(Array.isArray(normalized?.screenshotPaths) ? normalized.screenshotPaths : []),
    ...(Array.isArray(normalized?.screenshots) ? normalized.screenshots : []),
    ...(Array.isArray(normalized?.imagePaths) ? normalized.imagePaths : []),
  ].filter(Boolean);

  const sources = Array.isArray(normalized?.sources) ? normalized.sources : [];
  const imageUrls = Array.isArray(normalized?.imageUrls) ? normalized.imageUrls : [];
  const designRefs = Array.isArray(normalized?.designRefs) ? normalized.designRefs : [];
  const researchText =
    normalized?.research
    || normalized?.summary
    || (stdout || '').trim()
    || 'Messenger completed without a textual summary.';

  return {
    query,
    research: researchText,
    sources,
    designRefs,
    imageUrls,
    screenshotPaths,
    confidence: Number.isFinite(Number(normalized?.confidence)) ? Number(normalized.confidence) : 0.5,
    verified: true,
    storageDirectory: DEFAULT_RESEARCH_DIR,
    raw: normalized,
  };
}

export async function summonMessenger(query, options = {}) {
  const trimmedQuery = String(query || '').trim();
  if (!trimmedQuery) {
    throw new Error('Messenger query is required.');
  }

  // Mock mode for local simulation/testing
  if (process.env.KAUTILYA_MOCK_MESSENGER === '1') {
    const mock = {
      research: `Mocked research results for: ${trimmedQuery}`,
      sources: [{ title: 'Example', url: 'https://example.com' }],
      screenshotPaths: [],
      designRefs: [],
      confidence: 0.9,
    };
    return normalizeMessengerResult(mock, trimmedQuery, '');
  }

  const scriptPath = options.scriptPath || DEFAULT_MESSENGER_SCRIPT;
  const timeoutMs = Math.max(5_000, Number(options.timeoutMs || DEFAULT_TIMEOUT_MS));
  const wslCommand = options.command || 'wsl';
  const args = ['uv', 'run', scriptPath, trimmedQuery];

  return new Promise((resolve, reject) => {
    const child = spawn(wslCommand, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`Messenger timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Messenger failed to start: ${error.message}`));
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (code !== 0) {
        reject(new Error(`Messenger exited with code ${code}. ${stderr.trim() || stdout.trim() || 'No output.'}`.trim()));
        return;
      }

      const parsed = extractJsonPayload(stdout);
      resolve(normalizeMessengerResult(parsed, trimmedQuery, stdout));
    });
  });
}
