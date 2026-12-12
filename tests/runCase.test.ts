import { parseCaseFile } from '../generator/caseFile';
import { runCase } from '../generator/runCase';

// These tests check the generator's plumbing (settings isolation, date pinning,
// which upstream entry point is used). The behaviour itself always comes from Tasks.

function one(c: Record<string, unknown>) {
    return parseCaseFile({ cases: [{ description: 'test', today: '2023-06-15', ...c }] }, 'test.json')[0];
}

describe('runCase', () => {
    it('parse: reports parsed fields', async () => {
        const out = await runCase(
            one({ id: 'p', operation: 'parse', input: { lines: ['  - [ ] hello ⏫ 📅 2023-07-01 #tag'] } }),
        );
        expect(out.expected.lines).toBeUndefined();
        expect(out.expected.tasks).toHaveLength(1);
        const t = out.expected.tasks[0]!;
        expect(t.indentation).toEqual('  ');
        expect(t.status).toEqual({ symbol: ' ', name: 'Todo', type: 'TODO', nextStatusSymbol: 'x' });
        expect(t.description).toEqual('hello #tag');
        expect(t.priority).toEqual('high');
        expect(t.dates.due).toEqual('2023-07-01');
        expect(t.dates.scheduled).toBeNull();
        expect(t.tags).toEqual(['#tag']);
    });

    it('parse: non-task lines become null', async () => {
        const out = await runCase(one({ id: 'p', operation: 'parse', input: { lines: ['just text'] } }));
        expect(out.expected.tasks).toEqual([null]);
    });

    it('serialize-roundtrip: emits the re-serialised line', async () => {
        const out = await runCase(
            one({ id: 'r', operation: 'serialize-roundtrip', input: { lines: ['- [ ] a 📅 2023-07-01 ⏫'] } }),
        );
        expect(out.expected.lines).toEqual(['- [ ] a ⏫ 📅 2023-07-01']);
    });

    it('edit: applies modal edits through EditableTask', async () => {
        const out = await runCase(
            one({
                id: 'e',
                operation: 'edit',
                settings: { globalFilter: '#task' },
                input: { lines: ['- [ ] #task a 📅 2023-07-01'], edits: { dueDate: '2023-07-09', priority: 'high' } },
            }),
        );
        expect(out.expected.lines).toEqual(['- [ ] #task a ⏫ 📅 2023-07-09']);
        expect(out.expected.tasks[0]!.dates.due).toEqual('2023-07-09');
    });

    it('edit: creating a task on a blank line prepends the global filter', async () => {
        const out = await runCase(
            one({
                id: 'e2',
                operation: 'edit',
                settings: { globalFilter: '#task' },
                input: { lines: [''], edits: { description: 'new one' } },
            }),
        );
        expect(out.expected.lines).toEqual(['- [ ] #task new one']);
    });

    it('edit: completing a recurring task in the modal creates the next occurrence', async () => {
        const out = await runCase(
            one({
                id: 'e3',
                operation: 'edit',
                input: { lines: ['- [ ] a 🔁 every day 📅 2023-06-15'], edits: { status: 'x' } },
            }),
        );
        expect(out.expected.lines).toEqual(['- [ ] a 🔁 every day 📅 2023-06-16', '- [x] a 🔁 every day 📅 2023-06-15 ✅ 2023-06-15']);
    });

    it('custom statuses: are registered after the defaults and do not leak', async () => {
        const custom = await runCase(
            one({
                id: 'c1',
                operation: 'toggle',
                settings: { customStatuses: [['?', 'Question', 'x', 'TODO']] },
                input: { lines: ['- [?] a'] },
            }),
        );
        expect(custom.expected.tasks[0]!.status.name).toEqual('Done');
        expect(custom.settings.customStatuses).toEqual([['?', 'Question', 'x', 'TODO']]);

        const parsed = await runCase(one({ id: 'c2', operation: 'parse', input: { lines: ['- [?] a'] } }));
        expect(parsed.expected.tasks[0]!.status.name).toEqual('Unknown');
    });

    it('toggle: done date is the pinned today, not the real clock', async () => {
        const out = await runCase(one({ id: 't', operation: 'toggle', input: { lines: ['- [ ] a'] } }));
        expect(out.expected.lines).toEqual(['- [x] a ✅ 2023-06-15']);
    });

    it('settings: global filter applies and does not leak into the next case', async () => {
        const filtered = await runCase(
            one({ id: 'g1', operation: 'parse', settings: { globalFilter: '#task' }, input: { lines: ['- [ ] a'] } }),
        );
        expect(filtered.expected.tasks).toEqual([null]);
        expect(filtered.settings.globalFilter).toEqual('#task');

        const unfiltered = await runCase(one({ id: 'g2', operation: 'parse', input: { lines: ['- [ ] a'] } }));
        expect(unfiltered.expected.tasks[0]).not.toBeNull();
        expect(unfiltered.settings.globalFilter).toEqual('');
    });

    it('emits fully resolved settings so consumers need not know Tasks defaults', async () => {
        const out = await runCase(one({ id: 's', operation: 'parse', input: { lines: ['- [ ] a'] } }));
        expect(out.settings).toEqual({
            globalFilter: '',
            removeGlobalFilter: false,
            taskFormat: 'tasksPluginEmoji',
            recurrenceOnNextLine: false,
            removeScheduledDateOnRecurrence: false,
            setCreatedDate: false,
            setDoneDate: true,
            setCancelledDate: true,
            customStatuses: [],
        });
    });

    it('set-status: applies the status with the pinned today', async () => {
        const out = await runCase(
            one({ id: 'ss', operation: 'set-status', input: { lines: ['- [ ] a'], newStatusSymbol: '-' } }),
        );
        expect(out.expected.lines).toEqual(['- [-] a ❌ 2023-06-15']);
    });
});
