import fs from 'node:fs';
import path from 'node:path';
import { buildGoldens, compareGoldens, serializeGoldens } from './buildGoldens';

// Entry point for `yarn generate` and `yarn check-goldens`. Runs under vitest only because
// that is how Tasks code runs outside Obsidian (obsidian mock, jsdom, TZ=UTC setup).
// PARITY_CHECK=1 (yarn check-goldens) writes nothing and fails if the committed goldens are stale.
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'out/parity-cases.json');
const CHECK = process.env.PARITY_CHECK === '1';

it(CHECK ? 'out/parity-cases.json is up to date' : 'generates out/parity-cases.json', async () => {
    const goldens = await buildGoldens(path.join(ROOT, 'cases'));
    if (CHECK) {
        const committed = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
        const problems = compareGoldens(committed, goldens);
        if (problems.length > 0) {
            throw new Error(`goldens are stale, run \`yarn generate\`:\n  ${problems.join('\n  ')}`);
        }
        console.log(`goldens up to date (${goldens.cases.length} cases, Tasks ${goldens.tasks_version})`);
        return;
    }
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, serializeGoldens(goldens));
    console.log(`wrote ${goldens.cases.length} cases (Tasks ${goldens.tasks_version}) to ${path.relative(ROOT, OUT)}`);
});
