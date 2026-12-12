/**
 * Input case files (cases/*.json): parsing and validation.
 * The format is specified in docs/CASE-FORMAT.md; keep the two in sync.
 */

export const OPERATIONS = ['parse', 'serialize-roundtrip', 'toggle', 'set-status', 'edit'] as const;
export type Operation = (typeof OPERATIONS)[number];

/** Settings a case may override. Anything omitted takes Tasks' own default. */
export interface CaseSettings {
    globalFilter?: string;
    removeGlobalFilter?: boolean;
    taskFormat?: 'tasksPluginEmoji' | 'dataview';
    recurrenceOnNextLine?: boolean;
    removeScheduledDateOnRecurrence?: boolean;
    setCreatedDate?: boolean;
    setDoneDate?: boolean;
    setCancelledDate?: boolean;
    /**
     * Statuses added after Tasks' four default ones, as Tasks' settings store them:
     * [symbol, name, nextStatusSymbol, type].
     */
    customStatuses?: CustomStatus[];
}
export type CustomStatus = [string, string, string, StatusTypeName];
export const STATUS_TYPES = ['TODO', 'DONE', 'IN_PROGRESS', 'CANCELLED', 'NON_TASK', 'ON_HOLD'] as const;
export type StatusTypeName = (typeof STATUS_TYPES)[number];

export const SETTING_KEYS: readonly (keyof CaseSettings)[] = [
    'globalFilter',
    'removeGlobalFilter',
    'taskFormat',
    'recurrenceOnNextLine',
    'removeScheduledDateOnRecurrence',
    'setCreatedDate',
    'setDoneDate',
    'setCancelledDate',
    'customStatuses',
];

/**
 * Fields of Tasks' "Create or edit task" modal (src/ui/EditableTask.ts) a case may set.
 * Dates are YYYY-MM-DD, or "" to clear. `description` is what the user sees and types
 * in the modal: without the global filter.
 */
export interface CaseEdits {
    description?: string;
    status?: string;
    priority?: 'highest' | 'high' | 'medium' | 'none' | 'low' | 'lowest';
    recurrenceRule?: string;
    onCompletion?: '' | 'keep' | 'delete';
    createdDate?: string;
    startDate?: string;
    scheduledDate?: string;
    dueDate?: string;
    doneDate?: string;
    cancelledDate?: string;
}
export const DATE_EDIT_KEYS = [
    'createdDate',
    'startDate',
    'scheduledDate',
    'dueDate',
    'doneDate',
    'cancelledDate',
] as const;
const EDIT_KEYS = ['description', 'status', 'priority', 'recurrenceRule', 'onCompletion', ...DATE_EDIT_KEYS];
const PRIORITIES = ['highest', 'high', 'medium', 'none', 'low', 'lowest'];

export interface CaseInput {
    lines: string[];
    newStatusSymbol?: string;
    edits?: CaseEdits;
}

export interface Case {
    id: string;
    description: string;
    operation: Operation;
    today: string;
    settings: CaseSettings;
    input: CaseInput;
    links?: string[];
}

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCaseFile(json: unknown, file: string): Case[] {
    const root = json as { cases?: unknown };
    if (!root || !Array.isArray(root.cases)) {
        throw new Error(`${file}: expected an object with a "cases" array`);
    }
    return root.cases.map((raw, i) => parseCase(raw, `${file}: cases[${i}]`));
}

function parseCase(raw: unknown, where: string): Case {
    const fail = (msg: string): never => {
        throw new Error(`${where}: ${msg}`);
    };
    const c = raw as Record<string, unknown>;
    if (!c || typeof c !== 'object') fail('case must be an object');

    const id = c.id;
    if (typeof id !== 'string' || !ID_RE.test(id)) fail(`id must be kebab-case [a-z0-9-], got ${JSON.stringify(id)}`);
    where = `${where} (${id as string})`;

    if (typeof c.description !== 'string' || c.description.trim() === '') fail('description is required');
    if (!OPERATIONS.includes(c.operation as Operation)) {
        fail(`operation must be one of ${OPERATIONS.join(', ')}, got ${JSON.stringify(c.operation)}`);
    }
    const operation = c.operation as Operation;
    if (typeof c.today !== 'string' || !DATE_RE.test(c.today)) fail('today must be YYYY-MM-DD');

    const settings = (c.settings ?? {}) as Record<string, unknown>;
    for (const key of Object.keys(settings)) {
        if (!SETTING_KEYS.includes(key as keyof CaseSettings)) fail(`unknown setting "${key}"`);
    }

    const input = c.input as Record<string, unknown> | undefined;
    const lines = input?.lines;
    if (!Array.isArray(lines) || lines.length === 0 || !lines.every((l) => typeof l === 'string')) {
        fail('input.lines must be a non-empty array of strings');
    }
    if (settings.customStatuses !== undefined) validateCustomStatuses(settings.customStatuses, fail);

    if (['toggle', 'set-status', 'edit'].includes(operation) && (lines as string[]).length !== 1) {
        fail(`${operation} takes exactly one input line`);
    }
    if (operation === 'set-status') {
        if (typeof input?.newStatusSymbol !== 'string' || [...input.newStatusSymbol].length !== 1) {
            fail('set-status requires input.newStatusSymbol (a single character)');
        }
    } else if (input?.newStatusSymbol !== undefined) {
        fail('input.newStatusSymbol is only valid for set-status');
    }
    if (operation === 'edit') {
        validateEdits(input?.edits, fail);
    } else if (input?.edits !== undefined) {
        fail('input.edits is only valid for edit');
    }
    if (c.links !== undefined && (!Array.isArray(c.links) || !c.links.every((l) => typeof l === 'string'))) {
        fail('links must be an array of strings');
    }

    const result: Case = {
        id: id as string,
        description: c.description as string,
        operation,
        today: c.today as string,
        settings: settings as CaseSettings,
        input: { lines: lines as string[] },
    };
    if (operation === 'set-status') result.input.newStatusSymbol = input!.newStatusSymbol as string;
    if (operation === 'edit') result.input.edits = input!.edits as CaseEdits;
    if (c.links) result.links = c.links as string[];
    return result;
}

function validateCustomStatuses(raw: unknown, fail: (msg: string) => never): void {
    const ok =
        Array.isArray(raw) &&
        raw.every(
            (s) =>
                Array.isArray(s) &&
                s.length === 4 &&
                s.every((x) => typeof x === 'string') &&
                [...(s[0] as string)].length === 1 &&
                STATUS_TYPES.includes(s[3] as StatusTypeName),
        );
    if (!ok) fail(`customStatuses must be [symbol, name, nextSymbol, ${STATUS_TYPES.join('|')}][]`);
}

function validateEdits(raw: unknown, fail: (msg: string) => never): void {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('edit requires input.edits (an object)');
    const edits = raw as Record<string, unknown>;
    for (const [key, value] of Object.entries(edits)) {
        if (!EDIT_KEYS.includes(key)) fail(`unknown edit field "${key}"`);
        if (typeof value !== 'string') fail(`edit field ${key} must be a string`);
    }
    for (const key of DATE_EDIT_KEYS) {
        const v = edits[key];
        if (v !== undefined && v !== '' && !DATE_RE.test(v as string)) fail(`edit field ${key} must be YYYY-MM-DD or ""`);
    }
    if (edits.priority !== undefined && !PRIORITIES.includes(edits.priority as string)) {
        fail(`edit field priority must be one of ${PRIORITIES.join(', ')}`);
    }
    if (edits.onCompletion !== undefined && !['', 'keep', 'delete'].includes(edits.onCompletion as string)) {
        fail('edit field onCompletion must be "", "keep" or "delete"');
    }
    if (edits.status !== undefined && [...(edits.status as string)].length !== 1) {
        fail('edit field status must be a single status symbol');
    }
}

export function validateUniqueIds(cases: { id: string }[]): void {
    const seen = new Set<string>();
    for (const { id } of cases) {
        if (seen.has(id)) throw new Error(`duplicate case id: ${id}`);
        seen.add(id);
    }
}
