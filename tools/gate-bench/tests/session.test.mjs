// What the bench reads from a session's own report, on invented events. No session is started.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { usageOf, usageFromStream, usageWindows, voidCause, sleepsBetween, VOID_CAUSES, readLog, sessionEnv, stagePlugin, skillSource, skillRefusal, folderHash, frozenPptxSkill, FORMATS, MODEL, EFFORT, LIMITS, USAGE_CEILING } from '../lib/session.mjs';

test('the model and effort are those of ADR-016', () => {
  assert.deepEqual([MODEL, EFFORT], ['claude-opus-5-5', 'high']);
  assert.deepEqual(Object.keys(FORMATS), ['html-slides', 'pptx']);
});

test('the time limits and the usage ceiling are those written in the README', () => {
  assert.deepEqual(LIMITS, { generationMinutes: 45, editMinutes: 30 });
  assert.deepEqual(USAGE_CEILING, { fiveHour: 0.8, sevenDay: 0.95 });
  const readme = fs.readFileSync(new URL('../../../docs/gate/README.md', import.meta.url), 'utf8');
  assert.match(readme, /Generation: 45 minutes/);
  assert.match(readme, /three edits: 30 minutes/);
  assert.match(readme, /80 % of the five-hour window or 95 % of the seven-day window/);
});

test('tokens are every token the models read or wrote, subagents included', () => {
  const usage = usageOf({ total_cost_usd: 1.5, usage: { input_tokens: 1, output_tokens: 1 }, modelUsage: {
    'claude-opus-5-5': { inputTokens: 100, outputTokens: 2000, cacheReadInputTokens: 50000, cacheCreationInputTokens: 7000, costUSD: 1.4 },
    'claude-haiku-5-5': { inputTokens: 10, outputTokens: 20, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 0.1 } } });
  assert.deepEqual(usage.tokens, { input: 110, output: 2020, cacheCreation: 7000, cacheRead: 50000, total: 59130 });
  assert.equal(usage.costUsd, 1.5);
  assert.deepEqual(Object.keys(usage.models), ['claude-opus-5-5', 'claude-haiku-5-5']);
});

test('without a per-model report the main loop\'s usage is taken; without any, zero', () => {
  assert.equal(usageOf({ usage: { input_tokens: 5, output_tokens: 6, cache_creation_input_tokens: 7, cache_read_input_tokens: 8 }, modelUsage: {} }).tokens.total, 26);
  assert.equal(usageOf(null).tokens.total, 0);
});

test('the log gives the session\'s start, its result and the skills it invoked', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-session-test-'));
  const log = path.join(dir, 'log.jsonl');
  fs.writeFileSync(log, [
    { type: 'system', subtype: 'init', model: 'claude-opus-5-5', skills: ['gate:pptx'] },
    { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill: 'gate:pptx' } }, { type: 'text', text: 'working' }] } },
    { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'node build.js' } }] } },
    { type: 'result', subtype: 'success', is_error: false, num_turns: 3 }
  ].map(event => JSON.stringify(event)).join('\n') + '\nnot json\n');
  const read = readLog(log);
  assert.equal(read.init.model, 'claude-opus-5-5');
  assert.equal(read.result.num_turns, 3);
  assert.deepEqual([read.toolUses, read.skillsInvoked], [2, ['gate:pptx']]);
  assert.deepEqual(readLog(path.join(dir, 'absent.jsonl')), { list: [], init: null, result: null, toolUses: 0, skillsInvoked: [] });
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a session inherits nothing of the operator\'s Claude Code session except a login', () => {
  const saved = { ...process.env };
  Object.assign(process.env, { CLAUDE_CODE_EFFORT_LEVEL: 'max', ANTHROPIC_MODEL: 'other', CLAUDECODE: '1', ANTHROPIC_API_KEY: 'k', GATE_KEEP: 'yes' });
  try {
    const env = sessionEnv('/bench/pilot');
    assert.deepEqual([env.CLAUDE_CODE_EFFORT_LEVEL, env.ANTHROPIC_MODEL, env.CLAUDECODE], [undefined, undefined, undefined]);
    assert.deepEqual([env.ANTHROPIC_API_KEY, env.GATE_KEEP, env.CLAUDE_CODE_DISABLE_AUTO_MEMORY, env.ENABLE_CLAUDEAI_MCP_SERVERS], ['k', 'yes', '1', 'false']);
    assert.ok(env.PATH.startsWith('/bench/pyenv/bin:'), 'the bench folder is the parent of the runs folder');
    assert.equal(env.NODE_PATH, '/bench/node_modules');
  } finally { for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key]; Object.assign(process.env, saved); }
});

test('the staged plugin holds the html-slides skill and nothing else', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-plugin-test-'));
  const provenance = stagePlugin('html-slides', path.join(dir, 'plugin'));
  assert.deepEqual(fs.readdirSync(path.join(dir, 'plugin')).sort(), ['.claude-plugin', 'skills']);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'plugin/skills')), ['html-slides']);
  assert.ok(fs.existsSync(path.join(dir, 'plugin/skills/html-slides/tools/check.mjs')));
  assert.match(provenance.commit, /^[0-9a-f]{40}$/);
  assert.match(provenance.version, /^\d+\.\d+\.\d+$/);
  assert.equal(provenance.content, folderHash(path.join(dir, 'plugin/skills/html-slides')), 'the record names the content that the session receives');
  assert.equal(typeof provenance.sameAsReleaseTag, 'boolean');
  fs.rmSync(dir, { recursive: true, force: true });
});

// A stand-in for the folder that Claude Desktop keeps the PowerPoint skill in.
function standInSkill(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-pptx-skill-'));
  fs.mkdirSync(path.join(dir, 'scripts/office'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), body);
  fs.writeFileSync(path.join(dir, 'scripts/office/validate.py'), 'print("ok")\n');
  return dir;
}

test('a skill folder has one hash for its files, whatever running its scripts left beside them', () => {
  const dir = standInSkill('one');
  const first = folderHash(dir);
  fs.mkdirSync(path.join(dir, 'scripts/office/__pycache__'));
  fs.writeFileSync(path.join(dir, 'scripts/office/__pycache__/validate.cpython-313.pyc'), 'x');
  fs.writeFileSync(path.join(dir, '.DS_Store'), 'x');
  assert.equal(folderHash(dir), first);
  fs.writeFileSync(path.join(dir, 'scripts/office/validate.py'), 'print("changed")\n');
  assert.notEqual(folderHash(dir), first, 'a changed script changes the hash');
  const second = folderHash(dir);
  fs.renameSync(path.join(dir, 'scripts/office/validate.py'), path.join(dir, 'scripts/office/check.py'));
  assert.notEqual(folderHash(dir), second, 'a renamed file changes the hash');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a pilot or a campaign keeps the copy of the PowerPoint skill made at its first run', () => {
  const installed = standInSkill('the skill on the first day');
  const runs = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-runs-test-'));
  const before = process.env.GATE_PPTX_SKILL;
  process.env.GATE_PPTX_SKILL = installed;
  try {
    const first = skillSource('pptx', runs);
    assert.equal(first.dir, path.join(runs, 'skills/pptx'));
    assert.equal(first.provenance.content, folderHash(installed));
    assert.equal(skillRefusal(first.provenance, [first.provenance]), null);
    // Claude Desktop replaces the installed skill: the runs folder still gives the first copy.
    fs.writeFileSync(path.join(installed, 'SKILL.md'), 'the skill a week later');
    const later = skillSource('pptx', runs);
    assert.equal(fs.readFileSync(path.join(later.dir, 'SKILL.md'), 'utf8'), 'the skill on the first day');
    assert.equal(later.provenance.content, first.provenance.content);
    assert.equal(later.provenance.copiedAt, first.provenance.copiedAt);
    assert.notEqual(skillSource('pptx').provenance.content, first.provenance.content, 'without a runs folder the installed copy is described');
    const staged = path.join(runs, 'plugin');
    assert.equal(stagePlugin('pptx', staged, runs).content, folderHash(path.join(staged, 'skills/pptx')));
    // A copy changed by hand is refused.
    fs.writeFileSync(path.join(runs, 'skills/pptx/SKILL.md'), 'edited in the runs folder');
    assert.match(skillRefusal(skillSource('pptx', runs).provenance, [first.provenance]), /was changed after it was made/);
    assert.equal(frozenPptxSkill(runs).content, first.provenance.content, 'the note keeps the hash of the copy as it was made');
  } finally {
    if (before === undefined) delete process.env.GATE_PPTX_SKILL; else process.env.GATE_PPTX_SKILL = before;
    fs.rmSync(installed, { recursive: true, force: true });
    fs.rmSync(runs, { recursive: true, force: true });
  }
});

test('a run is refused with a skill that its record would not describe', () => {
  const released = { skill: 'html-slides', version: '0.7.3', commit: 'a'.repeat(40), uncommittedChanges: false, releaseTag: 'v0.7.3', sameAsReleaseTag: true, content: '1'.repeat(64) };
  assert.equal(skillRefusal(released), null);
  assert.equal(skillRefusal(released, [released, { ...released }]), null);
  assert.match(skillRefusal({ ...released, uncommittedChanges: true }), /uncommitted changes/);
  assert.match(skillRefusal(released, [{ ...released, commit: 'b'.repeat(40), content: '2'.repeat(64) }]), /not the copy that earlier runs in this folder used \(0\.7\.3, bbbbbbb, content 22222222 then; 0\.7\.3, aaaaaaa, content 11111111 now\)/);
  const pptx = { skill: 'pptx', updatedAt: '2026-11-27T19:00:24Z', content: '3'.repeat(64) };
  assert.match(skillRefusal(pptx, [{ ...pptx, content: '4'.repeat(64) }]), /the pptx skill is not the copy/);
  assert.equal(skillRefusal(pptx, [{ skill: 'pptx' }]), null, 'a record made before the content was recorded says nothing');
});

test('a campaign waits for the release of the html-slides skill; a pilot does not', () => {
  const merged = { skill: 'html-slides', version: '0.7.3', commit: 'a'.repeat(40), uncommittedChanges: false, releaseTag: null, sameAsReleaseTag: false, content: '1'.repeat(64) };
  assert.equal(skillRefusal(merged), null);
  assert.match(skillRefusal(merged, [], { campaign: true }), /released skill.*no release tag v0\.7\.3/);
  assert.match(skillRefusal({ ...merged, releaseTag: 'v0.7.3' }, [], { campaign: true }), /differs from its release tag v0\.7\.3/);
  assert.equal(skillRefusal({ ...merged, releaseTag: 'v0.7.3', sameAsReleaseTag: true }, [], { campaign: true }), null);
  assert.equal(skillRefusal({ skill: 'pptx', content: '3'.repeat(64) }, [], { campaign: true }), null);
});

const call = (id, usage, extra = {}) => ({ type: 'assistant', message: { id, model: 'claude-opus-5-5', usage, content: [] }, ...extra });
const window = (status, fiveHour, sevenDay) => ({ type: 'rate_limit_event', rate_limit_info: { status, rateLimitType: 'five_hour', isUsingOverage: false, overageStatus: 'rejected',
  unifiedWindows: { five_hour: { utilization: fiveHour, resetsAt: 1795814400 }, seven_day: { utilization: sevenDay, resetsAt: 1796144400 } } } });

test('a session cut off before its report is charged from its stream, each model call once', () => {
  const list = [
    call('m1', { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 1000, cache_read_input_tokens: 0 }),
    call('m1', { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 1000, cache_read_input_tokens: 0 }),
    call('m2', { input_tokens: 2, output_tokens: 7, cache_creation_input_tokens: 0, cache_read_input_tokens: 1010 }),
    { type: 'user', message: { content: [] } }
  ];
  assert.deepEqual(usageFromStream(list).tokens, { input: 12, output: 12, cacheCreation: 1000, cacheRead: 1010, total: 2034 });
  assert.equal(usageFromStream([]).tokens.total, 0);
});

test('a model call still in progress at the cut-off is charged for what it had read', () => {
  // Found by the review of #134. The stream of a real session: a start event with the input and
  // cache tokens, then, when the answer ends, a delta event with the output tokens.
  const start = (id, usage, thread = null) => ({ type: 'stream_event', parent_tool_use_id: thread, event: { type: 'message_start', message: { id, model: 'claude-opus-5-5', usage } } });
  const end = (usage, thread = null) => ({ type: 'stream_event', parent_tool_use_id: thread, event: { type: 'message_delta', usage } });
  const first = { input_tokens: 2, cache_creation_input_tokens: 1604, cache_read_input_tokens: 649, output_tokens: 4 };
  const list = [
    start('m1', first), call('m1', first), end({ ...first, output_tokens: 900 }),
    start('s1', { input_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 300, output_tokens: 1 }, 'toolu_1'),
    start('m2', { input_tokens: 10, cache_creation_input_tokens: 1000, cache_read_input_tokens: 2253, output_tokens: 1 }),
    end({ input_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 300, output_tokens: 70 }, 'toolu_1')
  ];
  // m1 finished (900 output), the subagent's call s1 finished (70), m2 was cut off after its start (1).
  assert.deepEqual(usageFromStream(list).tokens, { input: 17, output: 971, cacheCreation: 2604, cacheRead: 3202, total: 6794 });
  assert.equal(usageFromStream([start('m9', { input_tokens: 10, cache_creation_input_tokens: 1000 })]).tokens.total, 1010, 'a session cut off during its first call');
});

test('the usage windows are read from the first and the last event of a session', () => {
  const seen = usageWindows([window('allowed', 0.58, 0.32), call('m1', {}), window('allowed', 0.62, 0.33)]);
  assert.deepEqual([seen.first.fiveHour, seen.last.fiveHour, seen.last.sevenDay, seen.last.usingOverage, seen.last.status], [0.58, 0.62, 0.33, false, 'allowed']);
  assert.deepEqual(usageWindows([]), { first: null, last: null }, 'an API key reports no window');
});

const failed = text => ({ type: 'result', is_error: true, api_error_status: null, result: text });
const cut = { list: [], result: null };   // a session that wrote no report: cut off, or it stopped by itself

test('the causes that void a run are the closed list of ADR-016, each with its evidence', () => {
  assert.deepEqual(VOID_CAUSES, ['usage-limit', 'network', 'sleep', 'shutdown']);
  let found = voidCause({ list: [window('rejected', 1, 0.5)], result: failed('x') });
  assert.equal(found.cause, 'usage-limit');
  assert.match(found.evidence, /"status":"rejected"/, 'the rate-limit event itself');
  assert.equal(voidCause({ list: [], result: { ...failed('You have reached your usage limit'), api_error_status: 429 } }).cause, 'usage-limit');
  found = voidCause({ list: [], result: failed('API Error: Connection error.') });
  assert.deepEqual([found.cause, /Connection error/.test(found.evidence)], ['network', true]);
  found = voidCause({ list: [{ type: 'system', subtype: 'api_retry', error_status: null, error: 'fetch failed: ENOTFOUND' }], result: null });
  assert.equal(found.cause, 'network');
  found = voidCause({ ...cut, sleeps: ["2026-11-28 07:54:04 +0100 Sleep Entering Sleep state due to 'Clamshell Sleep'"] });
  assert.deepEqual([found.cause, /Clamshell Sleep/.test(found.evidence)], ['sleep', true]);
});

test('an unlisted cause is a failure of the run, never a void run', () => {
  const ok = { type: 'result', is_error: false };
  assert.equal(voidCause({ list: [], result: ok }), null, 'a session that finished');
  assert.equal(voidCause({ list: [window('allowed_warning', 0.9, 0.5)], result: ok }), null, 'a warning is not a limit');
  assert.equal(voidCause({ list: [window('rejected', 1, 0.5)], result: ok }), null, 'a session that finished all the same is not void');
  assert.equal(voidCause(cut), null, 'the time limit, or a session that stopped without a word');
  assert.equal(voidCause({ list: [], result: failed('The model stopped: maximum output reached') }), null, 'a session that gives up');
  assert.equal(voidCause({ list: [call('m1', {}, { error: 'authentication_failed' })], result: failed('Not logged in · Please run /login') }), null, 'a lost login is not on the list');
  assert.equal(voidCause({ list: [], result: { ...failed('API Error: 529 overloaded'), api_error_status: 529 } }), null, 'an error answered by the service is not a network outage');
  assert.equal(voidCause({ list: [], result: { ...failed('API Error: 500 Internal server error'), api_error_status: 500 } }), null);
  assert.equal(voidCause({ list: [{ type: 'system', subtype: 'api_retry', error_status: 401, error: 'authentication_failed' }], result: null }), null);
});

test('the power log is read for the session\'s own minutes only', () => {
  const log = [
    "2026-11-28 07:54:04 +0100 Sleep               \tEntering Sleep state due to 'Maintenance Sleep':TCPKeepAlive=active Using Batt (Charge:90%) 127 secs  ",
    '2026-11-28 07:56:11 +0100 Wake                \tWake from Deep Idle [CDNVA]',
    "2026-11-28 09:10:00 +0100 Sleep               \tEntering Sleep state due to 'Clamshell Sleep'",
    '2026-11-28 07:54:06 +0100 Wake Requests       \t[process=mDNSResponder]'
  ].join('\n');
  const at = text => Date.parse(text);
  assert.equal(sleepsBetween(at('2026-11-28T07:50:00+01:00'), at('2026-11-28T08:00:00+01:00'), log).length, 1);
  assert.match(sleepsBetween(at('2026-11-28T09:00:00+01:00'), at('2026-11-28T09:30:00+01:00'), log)[0], /Clamshell Sleep/);
  assert.deepEqual(sleepsBetween(at('2026-11-28T08:00:00+01:00'), at('2026-11-28T09:00:00+01:00'), log), [], 'awake for the whole session');
});
