/**
 * Option, as Rust has it (A-20): a value that may be absent. It is either `Some`, with the value,
 * or `None`. No code of ours uses `undefined` or `null` to mean "no value" (A-21): a value that may
 * be absent is an `Option`, so that the type says that it may be absent, and the compiler makes the
 * caller handle it.
 *
 * Its methods chain as Rust's do. On a `Some` they work on the value; on `None` they give `None`
 * again, or what is given in its place. Each side is a class of its own with the behavior of that
 * side, so that no method asks which side it is on.
 */
import { err, ok, type Result } from './result';

/** A value (`Some`), or none (`None`). */
export type Option<T> = Some<T> | None<T>;

/**
 * An Option that holds a value.
 *
 * @param value The value.
 */
export function some<T>(value: T): Option<T> {
    return new Some(value);
}

/** An Option that holds no value. */
export function none<T>(): Option<T> {
    return new None<T>();
}

/** What each arm of `match` does with the side it is given. */
type TheArmsOfAMatch<T, R> = {
    /** What to give for the value of a `Some`. */
    readonly some: (value: T) => R;
    /** What to give when there is no value. */
    readonly none: () => R;
};

/** The side of an Option that holds a value. Only `some` makes one. */
class Some<T> {
    /** @param value The value. */
    constructor(readonly value: T) {}

    /** True: this Option is a `Some`, and its `value` can be read. */
    isSome(): this is Some<T> {
        return true;
    }

    /** False: this Option holds a value. */
    isNone(): this is None<T> {
        return false;
    }

    /** A `Some` with the value changed by `change`. */
    map<U>(change: (value: T) => U): Option<U> {
        return some(change(this.value));
    }

    /** What the next step gives for the value. */
    andThen<U>(next: (value: T) => Option<U>): Option<U> {
        return next(this.value);
    }

    /** The value. */
    unwrapOr(_valueInItsPlace: T): T {
        return this.value;
    }

    /** An `Ok` with the value. */
    okOr<E>(_errorInItsPlace: E): Result<T, E> {
        return ok(this.value);
    }

    /** What the `some` arm gives for the value. */
    match<R>(arms: TheArmsOfAMatch<T, R>): R {
        return arms.some(this.value);
    }
}

/** The side of an Option that holds no value. Only `none` makes one. */
class None<T> {
    /** False: this Option holds no value. */
    isSome(): this is Some<T> {
        return false;
    }

    /** True: this Option is `None`. */
    isNone(): this is None<T> {
        return true;
    }

    /** `None` again: there is no value to change. */
    map<U>(_change: (value: T) => U): Option<U> {
        return none();
    }

    /** `None` again: the next step is not taken. */
    andThen<U>(_next: (value: T) => Option<U>): Option<U> {
        return none();
    }

    /** The value given in place of the one that is missing. */
    unwrapOr(valueInItsPlace: T): T {
        return valueInItsPlace;
    }

    /** An `Err` with the error given in place of the missing value. */
    okOr<E>(errorInItsPlace: E): Result<T, E> {
        return err(errorInItsPlace);
    }

    /** What the `none` arm gives. */
    match<R>(arms: TheArmsOfAMatch<T, R>): R {
        return arms.none();
    }
}

export type { None, Some };
