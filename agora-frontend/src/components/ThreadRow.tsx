import { Link } from "react-router-dom";
import { Clock, MessageSquare } from "lucide-react";
import type { ThreadResponse } from "../types/forum";
import { timeAgo } from "../utils/format";

/** Compact discussion row used on the landing page and dashboard. */
function ThreadRow({ thread: t, showAuthor = true }: { thread: ThreadResponse; showAuthor?: boolean }) {
  return (
    <Link
      to={`/threads/${t.id}`}
      className="bg-card border border-border rounded-xl p-4 sm:p-5 flex items-start gap-4 hover:shadow-sm hover:border-accent/30 transition-all group"
    >
      <span className="flex flex-col items-center shrink-0 min-w-[40px]">
        <span className="text-accent font-bold text-lg leading-tight">{t.voteScore}</span>
        <span className="text-xs text-muted-foreground">votes</span>
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-foreground font-medium text-sm leading-snug mb-2 group-hover:text-accent transition-colors line-clamp-2">
          {t.title}
        </span>
        <span className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
          {t.courseTag && (
            <span className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full font-medium">{t.courseTag}</span>
          )}
          {t.isResolved && (
            <span className="bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 px-2 py-0.5 rounded-full">
              ✓ Answered
            </span>
          )}
          <span className="flex items-center gap-1">
            <MessageSquare size={12} /> {t.replyCount} {t.replyCount === 1 ? "reply" : "replies"}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} /> {timeAgo(t.createdAt)}
            {showAuthor && <> · {t.authorName}</>}
          </span>
        </span>
      </span>
    </Link>
  );
}

export default ThreadRow;
