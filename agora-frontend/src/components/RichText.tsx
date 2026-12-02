import type { ReactNode } from "react";

/**
 * Renders user-written text safely (no HTML injection) with light Markdown-style formatting:
 *   ```code blocks```, `inline code`, **bold** and *italic*.
 * Line breaks are preserved.
 */
function RichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.split(/```/);

  return (
    <div className={`text-foreground/85 leading-relaxed break-words ${className}`}>
      {blocks.map((block, index) => {
        // Odd segments are inside ``` fences
        if (index % 2 === 1) {
          // Drop an optional language name on the first line (```java)
          const code = block.replace(/^[a-zA-Z0-9+#-]*\n/, "");
          return (
            <pre
              key={index}
              className="my-2 bg-[#0f1c2e] text-[#e8edf5] text-xs font-mono rounded-xl p-4 overflow-x-auto border border-border"
            >
              <code>{code.replace(/\n$/, "")}</code>
            </pre>
          );
        }
        if (!block) return null;
        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}

/** Inline code first (so ** inside code stays literal), then bold/italic. */
function renderInline(text: string): ReactNode[] {
  return text.split(/(`[^`\n]+`)/).flatMap((part, i): ReactNode[] =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2
      ? [
          <code key={`c${i}`} className="bg-muted text-accent px-1.5 py-0.5 rounded font-mono text-[0.85em]">
            {part.slice(1, -1)}
          </code>,
        ]
      : renderEmphasis(part, `t${i}`)
  );
}

function renderEmphasis(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${keyPrefix}-${i}`} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={`${keyPrefix}-${i}`}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export default RichText;
