
function renderMarks(text, marks = []) {
    return marks.reduce((result, mark) => {
        switch (mark.type) {
            case 'strong':
                return `**${result}**`;
            case 'em':
                return `*${result}*`;
            case 'code':
                return `\`${result}\``;
            case 'strike':
                return `~~${result}~~`;
            case 'underline':
                return `<u>${result}</u>`;
            case 'link':
                return `[${result}](${mark.attrs?.href || ''})`;
            default:
                return result;
        }
    }, text);
}

function renderInline(node) {
    switch (node.type) {
        case 'text':
            return renderMarks(node.text || '', node.marks);

        case 'hardBreak':
            return '\n';

        case 'status':
            return node.attrs?.text || '';

        case 'inlineCard':
            return node.attrs?.url || '';

        default:
            return (node.content || []).map(renderInline).join('');
    }
}

function renderList(node, ordered = false) {
    const items = node.content || [];

    return items.map((item, index) => {
        const content = renderBlock(item);
        const prefix = ordered ? `${index + 1}. ` : '- ';

        return `${prefix}${content.replace(/\n/g, '\n  ')}`;
    }).join('\n');
}

function renderBlock(node) {
    const children = node.content || [];

    switch (node.type) {
        case 'doc':
            return children.map(renderBlock).filter(Boolean).join('\n\n');

        case 'paragraph':
            return children.map(renderInline).join('');

        case 'heading': {
            const level = Math.min(node.attrs?.level || 1, 6);
            return `${'#'.repeat(level)} ${children.map(renderInline).join('')}`;
        }

        case 'bulletList':
            return renderList(node);

        case 'orderedList':
            return renderList(node, true);

        case 'listItem':
            return children.map(renderBlock).join('\n');

        case 'codeBlock': {
            const language = node.attrs?.language || '';
            const code = children.map(renderInline).join('');
            return `\`\`\`${language}\n${code}\n\`\`\``;
        }

        case 'blockquote':
            return children
                .map(renderBlock)
                .join('\n\n')
                .split('\n')
                .map(line => `> ${line}`)
                .join('\n');

        case 'rule':
            return '---';

        case 'panel':
            return children.map(renderBlock).join('\n\n');

        case 'table':
            return children.map(renderBlock).join('\n');

        case 'tableRow':
            return `| ${children.map(renderBlock).join(' | ')} |`;

        case 'tableHeader':
        case 'tableCell':
            return children.map(renderBlock).join(' ');

        default:
            return children.map(renderBlock).join('\n');
    }
}

export function adfToMarkdown(adf) {
    if (!adf) return '';

    if (typeof adf === 'string') return adf;

    if (adf.type !== 'doc') {
        return renderBlock(adf);
    }

    return renderBlock(adf).trim();
}
