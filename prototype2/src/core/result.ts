/**
 * Result, as Rust has it (A-20): the value of something that can fail. It is either `Ok`, with
 * what the thing gave, or `Err`, with the error it failed with. A failure that can be expected is
 * never thrown (A-22): it is an `Err`, so that the type says that the thing can fail, and the
 * compiler makes the caller handle it.
 *
 * Its methods chain as Rust's do. On an `Ok` they work on the value; on an `Err` they hand the
 * error on untouched, so that a chain of steps stops at the first one that fails. Each side is a
 * class of its own with the behavior of that side, so that no method asks which side it is on.
 */

/** What something gave (`Ok`), or the error it failed with (`Err`). */
export type Result<T, E> = Ok<T, E> | Err<T, E>;

/**
 * A Result that holds what something gave.
 *
 * @param value What it gave.
 */
export function ok<T, E = never>(value: T): Result<T, E> {
    return new Ok<T, E>(value);
}

/**
 * A Result that holds the error something failed with.
 *
 * @param error The error, which explains itself (principle 17).
 */
export function err<E, T = never>(error: E): Result<T, E> {
    return new Err<T, E>(error);
}

/** What each arm of `match` does with the side it is given. */
type TheArmsOfAMatch<T, E, R> = {
    /** What to give for the value of an `Ok`. */
    readonly ok: (value: T) => R;
    /** What to give for the error of an `Err`. */
    readonly err: (error: E) => R;
};

/** The side of a Result that holds what something gave. Only `ok` makes one. */
class Ok<T, E> {
    /** @param value What the thing gave. */
    constructor(readonly value: T) {}

    /** True: this Result is an `Ok`, and its `value` can be read. */
    isOk(): this is Ok<T, E> {
        return true;
    }

    /** False: this Result is not an `Err`. */
    isErr(): this is Err<T, E> {
        return false;
    }

    /** An `Ok` with the value changed by `change`. */
    map<U>(change: (value: T) => U): Result<U, E> {
        return ok(change(this.value));
    }

    /** This `Ok`, as it is: there is no error to change. */
    mapErr<F>(_change: (error: E) => F): Result<T, F> {
        return ok(this.value);
    }

    /** What the next step gives for the value. */
    andThen<U>(next: (value: T) => Result<U, E>): Result<U, E> {
        return next(this.value);
    }

    /** The value. */
    unwrapOr(_valueInItsPlace: T): T {
        return this.value;
    }

    /** What the `ok` arm gives for the value. */
    match<R>(arms: TheArmsOfAMatch<T, E, R>): R {
        return arms.ok(this.value);
    }
}

/** The side of a Result that holds the error something failed with. Only `err` makes one. */
class Err<T, E> {
    /** @param error The error the thing failed with. */
    constructor(readonly error: E) {}

    /** False: this Result is not an `Ok`. */
    isOk(): this is Ok<T, E> {
        return false;
    }

    /** True: this Result is an `Err`, and its `error` can be read. */
    isErr(): this is Err<T, E> {
        return true;
    }

    /** This `Err`, as it is: there is no value to change. */
    map<U>(_change: (value: T) => U): Result<U, E> {
        return err(this.error);
    }

    /** An `Err` with the error changed by `change`. */
    mapErr<F>(change: (error: E) => F): Result<T, F> {
        return err(change(this.error));
    }

    /** This `Err`, as it is: the next step is not taken. */
    andThen<U>(_next: (value: T) => Result<U, E>): Result<U, E> {
        return err(this.error);
    }

    /** The value given in place of the one that is missing. */
    unwrapOr(valueInItsPlace: T): T {
        return valueInItsPlace;
    }

    /** What the `err` arm gives for the error. */
    match<R>(arms: TheArmsOfAMatch<T, E, R>): R {
        return arms.err(this.error);
    }
}

export type { Err, Ok };
