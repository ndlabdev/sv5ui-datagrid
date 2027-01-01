import { describe, expect, it } from 'vitest'
import { splitClipboardText } from './clipboard-text.js'

describe('splitClipboardText', () => {
    it('splits rows on newlines and cells on tabs', () => {
        expect(splitClipboardText('a\tb\n\tc')).toEqual([
            ['a', 'b'],
            ['', 'c']
        ])
    })

    it('keeps a cell holding a line break in one piece', () => {
        expect(splitClipboardText('"line 1\nline 2"\tx\nnext\ty')).toEqual([
            ['line 1\nline 2', 'x'],
            ['next', 'y']
        ])
    })

    it('keeps a tab and a doubled quote inside a quoted cell', () => {
        expect(splitClipboardText('"a\tb ""c"""\td')).toEqual([['a\tb "c"', 'd']])
    })

    it('leaves quotes that are part of the text', () => {
        expect(splitClipboardText('"hello"\tsay "hi"')).toEqual([['"hello"', 'say "hi"']])
        expect(splitClipboardText('"unclosed\nnext')).toEqual([['"unclosed'], ['next']])
        expect(splitClipboardText('"a" and\n"b" too')).toEqual([['"a" and'], ['"b" too']])
    })

    it('keeps blank rows and is empty for empty text', () => {
        expect(splitClipboardText('a\n\nb')).toEqual([['a'], [''], ['b']])
        expect(splitClipboardText('')).toEqual([])
    })
})
