/**
 * T01.01.01: TypeScript's strict options that `strict` does not turn on (T-5).
 *
 * This file is read by the type check: each `@ts-expect-error` line must be refused by TypeScript. When an
 * option is turned off, the line is accepted, the `@ts-expect-error` above it is unused, and the type check
 * fails. The test itself only makes the file part of the Vitest run.
 */
import { expect, test } from 'vitest';

test('TypeScript refuses an unchecked index access and an inexact optional property', () => {
    const numbers: readonly number[] = [1];
    // @ts-expect-error noUncheckedIndexedAccess: a value read by index may be missing
    const firstNumber: number = numbers[0];

    interface PersonWithOptionalNickname { readonly nickname?: string }
    // @ts-expect-error exactOptionalPropertyTypes: an optional property can be left out, not set to undefined
    const personWithUndefinedNickname: PersonWithOptionalNickname = { nickname: undefined };

    expect([firstNumber, personWithUndefinedNickname]).toHaveLength(2);
});
