import { parseCaseFile, validateUniqueIds } from '../generator/caseFile';

const valid = {
    id: 'parse-simple',
    description: 'a simple task',
    operation: 'parse',
    today: '2026-11-14',
    input: { lines: ['- [ ] hello'] },
};

describe('parseCaseFile', () => {
    it('accepts a valid case and fills default settings to {}', () => {
        const [c] = parseCaseFile({ cases: [valid] }, 'x.json');
        expect(c.id).toEqual('parse-simple');
        expect(c.settings).toEqual({});
    });

    it.each([
        ['unknown operation', { ...valid, operation: 'explode' }, /operation/],
        ['bad today', { ...valid, today: '14/11/2026' }, /today/],
        ['bad id', { ...valid, id: 'Has Spaces' }, /id/],
        ['no lines', { ...valid, input: { lines: [] } }, /lines/],
        ['toggle with two lines', { ...valid, operation: 'toggle', input: { lines: ['a', 'b'] } }, /exactly one/],
        ['set-status without symbol', { ...valid, operation: 'set-status' }, /newStatusSymbol/],
        ['unknown setting', { ...valid, settings: { globalFiltre: '#task' } }, /globalFiltre/],
        ['edit without edits', { ...valid, operation: 'edit' }, /edits/],
        ['edit with unknown field', { ...valid, operation: 'edit', input: { lines: ['- [ ] a'], edits: { due: 'x' } } }, /due/],
        ['edit with bad date', { ...valid, operation: 'edit', input: { lines: ['- [ ] a'], edits: { dueDate: '20/11/2026' } } }, /dueDate/],
        ['edits on another operation', { ...valid, input: { lines: ['- [ ] a'], edits: {} } }, /edits/],
        ['bad custom status', { ...valid, settings: { customStatuses: [['?', 'Q']] } }, /customStatuses/],
        ['bad custom status type', { ...valid, settings: { customStatuses: [['?', 'Q', ' ', 'WEIRD']] } }, /customStatuses/],
    ])('rejects %s', (_name, bad, message) => {
        expect(() => parseCaseFile({ cases: [bad] }, 'x.json')).toThrow(message);
    });

    it('accepts an edit case with every editable field', () => {
        const edits = {
            description: 'x',
            status: 'x',
            priority: 'high',
            recurrenceRule: 'every day',
            onCompletion: 'delete',
            createdDate: '2026-01-01',
            startDate: '',
            scheduledDate: '2026-01-02',
            dueDate: '2026-01-03',
            doneDate: '',
            cancelledDate: '',
        };
        const [c] = parseCaseFile({ cases: [{ ...valid, operation: 'edit', input: { lines: [''], edits } }] }, 'x.json');
        expect(c.input.edits).toEqual(edits);
    });

    it('accepts custom statuses', () => {
        const customStatuses = [['?', 'Question', ' ', 'TODO']];
        const [c] = parseCaseFile({ cases: [{ ...valid, settings: { customStatuses } }] }, 'x.json');
        expect(c.settings.customStatuses).toEqual(customStatuses);
    });

    it('names the file in errors', () => {
        expect(() => parseCaseFile({ cases: [{ ...valid, id: '' }] }, 'cases/foo.json')).toThrow(/cases\/foo.json/);
    });
});

describe('validateUniqueIds', () => {
    it('rejects duplicate ids', () => {
        const c = parseCaseFile({ cases: [valid] }, 'x.json');
        expect(() => validateUniqueIds([...c, ...c])).toThrow(/duplicate.*parse-simple/i);
    });
});
