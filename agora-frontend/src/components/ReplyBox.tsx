import { useRef, useState, type FormEvent } from "react";
import { Bold, Italic, Code, SquareCode, MessageSquare } from "lucide-react";
import { createReply } from "../api/forumApi";
import { getErrorMessage } from "../api/config";
import { wrapSelection } from "../utils/editor";

interface ReplyBoxProps {
  threadId: number;
  onReplyAdded: () => void;
}

const MAX_LENGTH = 5000;

const FORMATS = [
  { icon: Bold, label: "Bold", before: "**", after: "**" },
  { icon: Italic, label: "Italic", before: "*", after: "*" },
  { icon: Code, label: "Inline code", before: "`", after: "`" },
  { icon: SquareCode, label: "Code block", before: "```\n", after: "\n```" },
];

function ReplyBox({ threadId, onReplyAdded }: ReplyBoxProps) {
  const [replyText, setReplyText] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    if (replyText.trim() === "" || submitting) return;
    setError("");
    setSubmitting(true);

    createReply(threadId, { body: replyText.trim() })
      .then(() => {
        setReplyText("");
        onReplyAdded();
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Failed to post reply. Make sure you're logged in."));
      })
      .finally(() => setSubmitting(false));
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center gap-1 p-3 border-b border-border bg-muted/20">
        <span className="text-xs text-muted-foreground mr-2">Format:</span>
        {FORMATS.map(({ icon: Icon, label, before, after }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onClick={() => textareaRef.current && wrapSelection(textareaRef.current, before, after, setReplyText)}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <Icon size={14} />
          </button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {replyText.length}/{MAX_LENGTH}
        </span>
      </div>
      <textarea
        ref={textareaRef}
        value={replyText}
        onChange={(e) => setReplyText(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter posts the reply
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
        }}
        placeholder="Write your answer here… Be specific, clear, and helpful."
        aria-label="Your answer"
        maxLength={MAX_LENGTH}
        rows={5}
        className="w-full bg-transparent px-5 py-4 text-sm text-foreground placeholder:text-muted-foreground outline-none resize-none"
      />
      {error && <p className="text-destructive text-sm px-5 pb-2">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-t border-border bg-muted/10">
        <span className="text-xs text-muted-foreground">
          **bold**, *italic*, `code` and ``` blocks supported · Ctrl+Enter to post
        </span>
        <button
          type="submit"
          disabled={submitting || replyText.trim() === ""}
          className="bg-accent hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium px-5 py-2 rounded-xl transition-all flex items-center gap-2"
        >
          <MessageSquare size={16} /> {submitting ? "Posting..." : "Post Reply"}
        </button>
      </div>
    </form>
  );
}

export default ReplyBox;
