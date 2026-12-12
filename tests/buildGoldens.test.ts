import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildGoldens, compareGoldens, serializeGoldens, tasksVersion } from '../generator/buildGoldens';

function dirWith(files: Record<string, unknown>) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cases-'));
    for (const [name, json] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), JSON.stringify(json));
    return dir;
}
const c = (id: string) => ({ id, description: 'd', operation: 'parse', today: '2026-01-01', input: { lines: ['- [ ] a'] } });

describe('buildGoldens', () => {
    it('stamps the pinned Tasks version and commit', async () => {
        const out = await buildGoldens(dirWith({ 'a.json': { cases: [c('a')] } }));
        expect(out.schema_version).toEqual(1);
        expect(out.tasks_version).toEqual(tasksVersion().version);
        expect(out.tasks_commit).toMatch(/^[0-9a-f]{40}$/);
    });

    it('collects all case files and sorts cases by id for stable diffs', async () => {
        const out = await buildGoldens(dirWith({ 'b.json': { cases: [c('zeta'), c('alpha')] }, 'a.json': { cases: [c('mid')] } }));
        expect(out.cases.map((x) => x.id)).toEqual(['alpha', 'mid', 'zeta']);
    });

    it('rejects duplicate ids across files', async () => {
        await expect(buildGoldens(dirWith({ 'a.json': { cases: [c('x')] }, 'b.json': { cases: [c('x')] } }))).rejects.toThrow(
            /duplicate/,
        );
    });

    it('serializes deterministically with a trailing newline', async () => {
        const out = await buildGoldens(dirWith({ 'a.json': { cases: [c('a')] } }));
        expect(serializeGoldens(out)).toEqual(JSON.stringify(out, null, 2) + '\n');
    });
});

describe('compareGoldens', () => {
    it('reports nothing when the committed file matches', async () => {
        const out = await buildGoldens(dirWith({ 'a.json': { cases: [c('a')] } }));
        expect(compareGoldens(serializeGoldens(out), out)).toEqual([]);
    });

    it('names added, removed and changed case ids', async () => {
        const before = await buildGoldens(dirWith({ 'a.json': { cases: [c('keep'), c('gone'), c('edit')] } }));
        const changed = { ...c('edit'), input: { lines: ['- [x] a'] } };
        const after = await buildGoldens(dirWith({ 'a.json': { cases: [c('keep'), c('new'), changed] } }));
        expect(compareGoldens(serializeGoldens(before), after)).toEqual([
            'added: new',
            'removed: gone',
            'changed: edit',
        ]);
    });

    it('reports a header change such as the Tasks version', async () => {
        const out = await buildGoldens(dirWith({ 'a.json': { cases: [c('a')] } }));
        const stale = serializeGoldens({ ...out, tasks_version: '0.0.0' });
        expect(compareGoldens(stale, out)).toEqual(['changed: tasks_version']);
    });
});
