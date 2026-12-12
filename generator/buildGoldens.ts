import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { type Case, parseCaseFile, validateUniqueIds } from './caseFile';
import { type CaseOutput, runCase } from './runCase';

export const SCHEMA_VERSION = 1;
const TASKS_DIR = path.resolve(__dirname, '../vendor/obsidian-tasks');

export interface Goldens {
    schema_version: number;
    tasks_version: string;
    tasks_commit: string;
    cases: CaseOutput[];
}

/** Version and commit of the Tasks checkout the goldens were produced from. */
export function tasksVersion(): { version: string; commit: string } {
    const pkg = JSON.parse(fs.readFileSync(path.join(TASKS_DIR, 'package.json'), 'utf8')) as { version: string };
    const commit = execFileSync('git', ['-C', TASKS_DIR, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    return { version: pkg.version, commit };
}

export function loadCases(casesDir: string): Case[] {
    const files = fs
        .readdirSync(casesDir)
        .filter((f) => f.endsWith('.json'))
        .sort();
    const cases = files.flatMap((f) =>
        parseCaseFile(JSON.parse(fs.readFileSync(path.join(casesDir, f), 'utf8')), path.join(casesDir, f)),
    );
    validateUniqueIds(cases);
    return cases.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export async function buildGoldens(casesDir: string): Promise<Goldens> {
    const { version, commit } = tasksVersion();
    const cases: CaseOutput[] = [];
    // Sequential on purpose: Tasks' settings and registries are global singletons.
    for (const c of loadCases(casesDir)) cases.push(await runCase(c));
    return { schema_version: SCHEMA_VERSION, tasks_version: version, tasks_commit: commit, cases };
}

/** The exact bytes written to out/parity-cases.json. */
export function serializeGoldens(goldens: Goldens): string {
    return JSON.stringify(goldens, null, 2) + '\n';
}

/**
 * Compare the committed goldens file with freshly generated goldens.
 * Returns one line per difference; empty means up to date.
 */
export function compareGoldens(committed: string, fresh: Goldens): string[] {
    if (committed === serializeGoldens(fresh)) return [];
    let old: Goldens;
    try {
        old = JSON.parse(committed) as Goldens;
    } catch {
        return ['changed: file is not valid JSON'];
    }
    const problems: string[] = [];
    for (const key of ['schema_version', 'tasks_version', 'tasks_commit'] as const) {
        if (old[key] !== fresh[key]) problems.push(`changed: ${key}`);
    }
    const oldById = new Map((old.cases ?? []).map((c) => [c.id, JSON.stringify(c)]));
    const freshById = new Map(fresh.cases.map((c) => [c.id, JSON.stringify(c)]));
    for (const id of freshById.keys()) if (!oldById.has(id)) problems.push(`added: ${id}`);
    for (const id of oldById.keys()) if (!freshById.has(id)) problems.push(`removed: ${id}`);
    for (const [id, json] of freshById) {
        if (oldById.has(id) && oldById.get(id) !== json) problems.push(`changed: ${id}`);
    }
    if (problems.length === 0) problems.push('changed: formatting or case order');
    return problems;
}
