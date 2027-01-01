import type { Validated } from './validate.js'

interface Attempt {
    input: unknown
    dropped: boolean
    moves: boolean
    answer: Promise<boolean>
}

type Write<TResult> = (result: TResult, open: boolean) => boolean

export class PendingCommit<TResult = Validated> {
    #current: Attempt | null = null

    repeated(input: unknown): Promise<boolean> | null {
        const current = this.#current
        return current && Object.is(current.input, input) ? current.answer : null
    }

    drop(): void {
        if (this.#current) this.#current.dropped = true
        this.#current = null
    }

    leave(): void {
        this.#current = null
    }

    claimMove(): boolean {
        if (!this.#current || this.#current.moves) return false
        this.#current.moves = true
        return true
    }

    wait(input: unknown, result: Promise<TResult>, write: Write<TResult>): Promise<boolean> {
        this.drop()
        const attempt: Attempt = {
            input,
            dropped: false,
            moves: false,
            answer: Promise.resolve(false)
        }
        const settle = (): boolean => {
            const open = this.#current === attempt
            if (open) this.#current = null
            return open
        }
        attempt.answer = result.then(
            (value) => {
                const open = settle()
                return attempt.dropped ? false : write(value, open)
            },
            (cause: unknown) => {
                settle()
                throw cause
            }
        )
        this.#current = attempt
        return attempt.answer
    }
}
