/**
 * A Result holds what something gave (`Ok`) or the error it failed with (`Err`), and its methods
 * chain as Rust's do: on `Ok` they work on the value, on `Err` they hand the error on untouched.
 */
import { expect, test, vi } from 'vitest';
import { err, ok, type Result } from './result';

test('ok gives a Result that is Ok, and holds the value', () => {
    const result = ok(3);

    expect(result.isOk()).toBe(true);
    expect(result.isErr()).toBe(false);
    expect(result.isOk() && result.value).toBe(3);
});

test('err gives a Result that is Err, and holds the error', () => {
    const result = err('The disk is full.');

    expect(result.isErr()).toBe(true);
    expect(result.isOk()).toBe(false);
    expect(result.isErr() && result.error).toBe('The disk is full.');
});

test('map changes the value of an Ok, and leaves an Err as it is without calling the change', () => {
    const doubled = vi.fn<(value: number) => number>((value) => value * 2);

    expect(ok(3).map(doubled)).toStrictEqual(ok(6));
    expect(err<string, number>('The disk is full.').map(doubled)).toStrictEqual(err('The disk is full.'));
    expect(doubled).toHaveBeenCalledOnce();
});

test('mapErr changes the error of an Err, and leaves an Ok as it is without calling the change', () => {
    const explained = vi.fn<(error: string) => string>((error) => `Not stored: ${error}`);

    expect(err('The disk is full.').mapErr(explained)).toStrictEqual(err('Not stored: The disk is full.'));
    expect(ok<number, string>(3).mapErr(explained)).toStrictEqual(ok(3));
    expect(explained).toHaveBeenCalledOnce();
});

test('andThen gives what the next step gives for the value of an Ok, and leaves an Err as it is without calling the next step', () => {
    const halved = vi.fn<(value: number) => Result<number, string>>((value) => (value % 2 === 0 ? ok(value / 2) : err(`${value} is odd.`)));

    expect(ok<number, string>(6).andThen(halved)).toStrictEqual(ok(3));
    expect(ok<number, string>(3).andThen(halved)).toStrictEqual(err('3 is odd.'));
    expect(err<string, number>('The disk is full.').andThen(halved)).toStrictEqual(err('The disk is full.'));
    expect(halved).toHaveBeenCalledTimes(2);
});

test('unwrapOr gives the value of an Ok, and the value given in its place for an Err', () => {
    expect(ok(3).unwrapOr(0)).toBe(3);
    expect(err<string, number>('The disk is full.').unwrapOr(0)).toBe(0);
});

test('match gives what the arm of the side the Result is on gives', () => {
    const arms = { ok: (value: number) => `got ${value}`, err: (error: string) => `failed: ${error}` };

    expect(ok<number, string>(3).match(arms)).toBe('got 3');
    expect(err<string, number>('The disk is full.').match(arms)).toBe('failed: The disk is full.');
});
