/**
 * Wraps the selected text in a textarea with Markdown markers (e.g. ** for bold),
 * or inserts an empty pair at the cursor, then puts the cursor back inside.
 */
export function wrapSelection(
  textarea: HTMLTextAreaElement,
  before: string,
  after: string,
  setValue: (value: string) => void
) {
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  const selected = value.slice(start, end);
  const next = value.slice(0, start) + before + selected + after + value.slice(end);
  setValue(next);

  // Restore the selection after React re-renders the textarea
  requestAnimationFrame(() => {
    textarea.focus();
    textarea.setSelectionRange(start + before.length, end + before.length);
  });
}
