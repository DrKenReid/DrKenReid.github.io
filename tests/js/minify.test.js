/**
 * min/*.js means what js/*.js means: each pair is parsed and the two
 * trees compared, positions aside. Run with Node's own test runner:
 *   node --test "tests/js/*.test.js"
 *
 * The parser is the copy of acorn inside Node (internal/deps/acorn),
 * which only a Node started with --expose-internals hands out, so the
 * comparison runs in a second process.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');

const COMPARE = `
const fs = require('fs'), path = require('path');
let acorn;
try { acorn = require('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { console.log(JSON.stringify({ skip: String(e) })); process.exit(0); }
const root = process.argv[1], out = { pairs: 0, comments: [], differ: [] };
const tree = (file, onComment) => JSON.stringify(
    acorn.parse(fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n'), { ecmaVersion: 'latest', onComment }),
    (key, value) => key === 'start' || key === 'end' ? undefined : typeof value === 'bigint' ? String(value) : value);
for (const f of fs.readdirSync(path.join(root, 'min'), { recursive: true })) {
    if (!f.endsWith('.js')) continue;
    const comments = [];
    out.pairs++;
    if (tree(path.join(root, 'js', f)) !== tree(path.join(root, 'min', f), comments)) out.differ.push(f);
    if (comments.length !== 1) out.comments.push(f);
}
console.log(JSON.stringify(out));
`;

test('every copy in min/ parses to the same program as its source', (t) => {
    const run = spawnSync(process.execPath, ['--expose-internals', '-e', COMPARE, ROOT],
        { encoding: 'utf8', maxBuffer: 1 << 24 });
    assert.strictEqual(run.status, 0, run.stderr);
    const got = JSON.parse(run.stdout);
    if (got.skip) { t.skip(got.skip); return; }
    assert.ok(got.pairs > 40, `only ${got.pairs} pairs`);
    assert.deepStrictEqual(got.differ, []);
    // One comment is left in each: the banner that names the source.
    assert.deepStrictEqual(got.comments, []);
});
