export interface XmlElement {
    attributes: string
    body: string | undefined
}

const ENDS_NAME = new Set([' ', '\t', '\n', '\r', '/', '>'])

export function* elementsOf(xml: string, name: string): Generator<XmlElement> {
    const open = `<${name}`
    const close = `</${name}>`

    let at = xml.indexOf(open)
    while (at >= 0) {
        const afterName = at + open.length
        if (!ENDS_NAME.has(xml[afterName] ?? '')) {
            at = xml.indexOf(open, afterName)
            continue
        }

        const tagEnd = xml.indexOf('>', afterName)
        if (tagEnd < 0) return

        if (xml[tagEnd - 1] === '/') {
            yield { attributes: xml.slice(afterName, tagEnd - 1), body: undefined }
            at = xml.indexOf(open, tagEnd + 1)
            continue
        }

        const bodyEnd = xml.indexOf(close, tagEnd + 1)
        if (bodyEnd < 0) return

        yield {
            attributes: xml.slice(afterName, tagEnd),
            body: xml.slice(tagEnd + 1, bodyEnd)
        }
        at = xml.indexOf(open, bodyEnd + close.length)
    }
}

export function firstBody(xml: string, name: string): string | undefined {
    for (const element of elementsOf(xml, name)) return element.body
    return undefined
}

export function attributeOf(attributes: string, name: string): string | undefined {
    const key = `${name}="`
    let at = attributes.indexOf(key)
    while (at > 0) {
        if (/\s/.test(attributes[at - 1]!)) {
            const start = at + key.length
            const end = attributes.indexOf('"', start)
            return end < 0 ? undefined : attributes.slice(start, end)
        }
        at = attributes.indexOf(key, at + 1)
    }
    return undefined
}
