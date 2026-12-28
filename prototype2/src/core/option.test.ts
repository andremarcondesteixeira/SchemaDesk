/**
 * An Option holds a value (`Some`) or says there is none (`None`), and its methods chain as Rust's
 * do: on `Some` they work on the value, on `None` they give `None` again, or what is given in its
 * place.
 */
import { expect, test, vi } from 'vitest';
import { none, some, type Option } from './option';
import { err, ok } from './result';

test('some gives an Option that is Some, and holds the value', () => {
    const option = some('Sales');

    expect(option.isSome()).toBe(true);
    expect(option.isNone()).toBe(false);
    expect(option.isSome() && option.value).toBe('Sales');
});

test('none gives an Option that is None', () => {
    const option = none<string>();

    expect(option.isNone()).toBe(true);
    expect(option.isSome()).toBe(false);
});

test('map changes the value of a Some, and gives None for None without calling the change', () => {
    const shouted = vi.fn<(value: string) => string>((value) => value.toUpperCase());

    expect(some('Sales').map(shouted)).toStrictEqual(some('SALES'));
    expect(none<string>().map(shouted)).toStrictEqual(none());
    expect(shouted).toHaveBeenCalledOnce();
});

test('andThen gives what the next step gives for the value of a Some, and gives None for None without calling the next step', () => {
    const firstLetter = vi.fn<(value: string) => Option<string>>((value) => (value.length > 0 ? some(value.charAt(0)) : none()));

    expect(some('Sales').andThen(firstLetter)).toStrictEqual(some('S'));
    expect(some('').andThen(firstLetter)).toStrictEqual(none());
    expect(none<string>().andThen(firstLetter)).toStrictEqual(none());
    expect(firstLetter).toHaveBeenCalledTimes(2);
});

test('unwrapOr gives the value of a Some, and the value given in its place for None', () => {
    expect(some('Sales').unwrapOr('Unnamed')).toBe('Sales');
    expect(none<string>().unwrapOr('Unnamed')).toBe('Unnamed');
});

test('okOr gives Ok with the value of a Some, and Err with the error given for None', () => {
    expect(some('Sales').okOr('There is no name.')).toStrictEqual(ok('Sales'));
    expect(none<string>().okOr('There is no name.')).toStrictEqual(err('There is no name.'));
});

test('match gives what the arm of the side the Option is on gives', () => {
    const arms = { some: (value: string) => `named ${value}`, none: () => 'unnamed' };

    expect(some('Sales').match(arms)).toBe('named Sales');
    expect(none<string>().match(arms)).toBe('unnamed');
});
