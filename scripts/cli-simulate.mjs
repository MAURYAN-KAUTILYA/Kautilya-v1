import path from 'node:path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cliAgentPath = path.resolve(__dirname, '..', 'backened', 'KAUTILYA LAB', 'pipeline', 'cli-agent.js');
import { pathToFileURL } from 'url';

async function main() {
  const { runCliAgent } = await import(pathToFileURL(cliAgentPath).href);

  const VARIANT = '812hybrid';

  // Mock toolRegistry
  const toolRegistry = {
    getToolSchema() {
      return [
        { name: 'search_text', description: 'search', inputSchema: {} },
        { name: 'read_file', description: 'read', inputSchema: {} },
        { name: 'get_diagnostics', description: 'diag', inputSchema: {} },
        { name: 'run_command', description: 'run', inputSchema: {} },
        { name: 'apply_patch_preview', description: 'patch', inputSchema: {} },
      ];
    },
    async executeTool({ name, input }) {
      if (name === 'read_file') {
        return { kind: 'text', content: `// file: ${input.path}\nconsole.log('hello')\n` };
      }
      if (name === 'search_text') {
        return { results: [{ path: 'src/index.js', snippet: 'function main() {}' }] };
      }
      if (name === 'get_diagnostics') {
        return { diagnostics: [{ file: 'src/index.js', line: 10, column: 5, level: 'error', message: 'Unexpected token' }] };
      }
      if (name === 'run_command') {
        if (input.cmd === 'fail') {
          return { code: 2, stderr: 'Error: ENOENT: no such file, open \"foo.js\"\n    at Object.open (fs.js:100:10)', stdout: '' };
        }
        if (input.cmd === 'need_approval') {
          const err = new Error('Approval required');
          err.code = 'CLI_APPROVAL_REQUIRED';
          err.policy = { class: 'sensitive', reason: 'Requires approval for destructive command' };
          throw err;
        }
        return { code: 0, stdout: 'OK' };
      }
      if (name === 'apply_patch_preview') {
        return { files: [{ path: input.path, stats: { added: 1, removed: 0 } }], patchId: 'p123' };
      }
      return {};
    },
  };

  const toolContexts = { read: {}, write: {}, exec: {} };
  const cliProfile = { cliApprovalMode: 'balanced', runtimeTarget: 'local', commandBudget: 4 };

  function send(evt) {
    console.log('SEND:', JSON.stringify(evt));
  }

  console.log('\n--- Scenario 1: Inspection (read_file) ---');
  const res1 = await runCliAgent({
    message: 'Inspect file',
    variant: VARIANT,
    section: 'test',
    medium: 'cli',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 1,
      pendingResolution: { action: { mode: 'inspect', tool: 'read_file', input: { path: 'src/index.js' } }, decision: 'allow' },
    },
  });
  console.log('Result1:', res1);

  console.log('\n--- Scenario 2: Noisy run_command failure ---');
  const res2 = await runCliAgent({
    message: 'Run failing command',
    variant: VARIANT,
    section: 'test',
    medium: 'cli',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 1,
      pendingResolution: { action: { mode: 'inspect', tool: 'run_command', input: { cmd: 'fail' } }, decision: 'allow' },
    },
  });
  console.log('Result2:', res2);

  console.log('\n--- Scenario 3: Docs-required (search_text -> suggest research) ---');
  const res3 = await runCliAgent({
    message: 'Check library version and docs',
    variant: VARIANT,
    section: 'test',
    medium: 'cli',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 1,
      pendingResolution: { action: { mode: 'inspect', tool: 'search_text', input: { query: 'express version' } }, decision: 'allow' },
    },
  });
  console.log('Result3:', res3);

  console.log('\n--- Scenario 4: Approval flow (run_command needs approval) ---');
  const res4 = await runCliAgent({
    message: 'Run sensitive command',
    variant: VARIANT,
    section: 'test',
    medium: 'cli',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 2,
      pendingResolution: { action: { mode: 'inspect', tool: 'run_command', input: { cmd: 'need_approval' } }, decision: 'allow' },
    },
  });
  console.log('Result4:', res4);

  console.log('\n--- Scenario 5: Patch preview (apply_patch_preview) ---');
  const res5 = await runCliAgent({
    message: 'Preview patch',
    variant: VARIANT,
    section: 'test',
    medium: 'build',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 2,
      pendingResolution: { action: { mode: 'edit', tool: 'apply_patch_preview', input: { path: 'src/newfile.js' } }, decision: 'allow' },
    },
  });
  console.log('Result5:', res5);

  console.log('\n--- Scenario 6: Mocked research via Messenger ---');
  process.env.KAUTILYA_MOCK_MESSENGER = '1';
  const res6 = await runCliAgent({
    message: 'Fetch latest docs for express',
    variant: VARIANT,
    section: 'test',
    medium: 'cli',
    userModel: null,
    sessionKey: {},
    toolRegistry,
    toolContexts,
    cliProfile,
    commandDirectives: {},
    send,
    referer: 'test',
    loopState: {
      remaining: 2,
      pendingResolution: { action: { mode: 'inspect', tool: 'research', input: { query: 'express breaking changes' } }, decision: 'allow' },
    },
  });
  console.log('Result6:', res6);
}

main().catch((err) => { console.error('SIM ERROR', err); process.exit(1); });
