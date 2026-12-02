import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronLeft, CheckCircle, CheckCircle2, MessageSquare, Pencil, Trash2, Share2, Check } from "lucide-react";
import type { ThreadResponse, ReplyResponse, VoteTargetType } from "../types/forum";
import {
  getThreadById,
  getRepliesForThread,
  castVote,
  acceptReply,
  deleteThread,
  deleteReply,
  updateReply,
} from "../api/forumApi";
import { getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";
import VoteButtons from "../components/VoteButtons";
import ReplyBox from "../components/ReplyBox";
import Avatar from "../components/Avatar";
import RichText from "../components/RichText";
import BookmarkButton from "../components/BookmarkButton";
import { formatDate, pluralize, timeAgo } from "../utils/format";

function ThreadDetail() {
  const { id } = useParams();
  const threadId = Number(id);
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [thread, setThread] = useState<ThreadResponse | null>(null);
  const [replies, setReplies] = useState<ReplyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getThreadById(threadId), getRepliesForThread(threadId)])
      .then(([threadData, repliesData]) => {
        if (cancelled) return;
        setThread(threadData);
        setReplies(repliesData);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load this thread. Is the backend running?"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Reload when the user logs in/out so their own votes are shown
  }, [threadId, token]);

  const refreshReplies = useCallback(() => {
    getRepliesForThread(threadId)
      .then((data) => {
        setReplies(data);
        setThread((t) => (t ? { ...t, replyCount: data.length, isResolved: data.some((r) => r.isAccepted) } : t));
      })
      .catch(() => undefined);
  }, [threadId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-sm text-muted-foreground">Loading thread...</p>
        <div className="bg-card border border-border rounded-2xl p-6 mt-4 animate-pulse">
          <div className="h-5 bg-muted rounded w-2/3 mb-4" />
          <div className="h-3 bg-muted rounded w-full mb-2" />
          <div className="h-3 bg-muted rounded w-5/6" />
        </div>
      </div>
    );
  }

  if (error || !thread) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-destructive">{error || "Thread not found."}</p>
        <Link to="/discussions" className="text-accent underline">
          Back to Discussions
        </Link>
      </div>
    );
  }

  const isThreadAuthor = user?.id === thread.authorId;
  const isModerator = user?.role === "MODERATOR" || user?.role === "ADMIN";

  function voteHandler(targetType: VoteTargetType, targetId: number, authorId: number) {
    if (!token) return undefined;
    if (user && user.id === authorId) return undefined;
    return (value: 1 | -1) => {
      setActionError("");
      castVote(targetType, targetId, value)
        .then((result) => {
          if (targetType === "THREAD") {
            setThread((t) => (t ? { ...t, voteScore: result.voteScore, userVote: result.userVote } : t));
          } else {
            setReplies((rs) =>
              rs.map((r) => (r.id === targetId ? { ...r, voteScore: result.voteScore, userVote: result.userVote } : r))
            );
          }
        })
        .catch((err) => setActionError(getErrorMessage(err, "Your vote could not be saved.")));
    };
  }

  function voteDisabledReason(authorId: number) {
    if (!token) return "Log in to vote";
    if (user?.id === authorId) return "You can't vote on your own post";
    return undefined;
  }

  function handleAccept(replyId: number) {
    setActionError("");
    acceptReply(threadId, replyId)
      .then(refreshReplies)
      .catch((err) => setActionError(getErrorMessage(err, "Could not update the accepted answer.")));
  }

  function handleDeleteThread() {
    if (!window.confirm("Delete this question and all its replies? This cannot be undone.")) return;
    deleteThread(threadId)
      .then(() => navigate("/discussions"))
      .catch((err) => setActionError(getErrorMessage(err, "Could not delete the thread.")));
  }

  function handleDeleteReply(replyId: number) {
    if (!window.confirm("Delete this reply?")) return;
    deleteReply(replyId)
      .then(refreshReplies)
      .catch((err) => setActionError(getErrorMessage(err, "Could not delete the reply.")));
  }

  function handleCopyLink() {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => undefined);
  }

  const actionBtn = "inline-flex items-center gap-1 hover:text-foreground transition-colors";

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link
        to="/discussions"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> Back to Discussions
      </Link>

      {/* Title */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {thread.courseTag && (
            <Link
              to={`/discussions?course=${encodeURIComponent(thread.courseTag)}`}
              className="bg-secondary text-secondary-foreground text-xs px-2.5 py-1 rounded-full font-medium hover:bg-accent/15"
            >
              {thread.courseTag}
            </Link>
          )}
          {thread.isResolved && (
            <span className="bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 text-xs px-2.5 py-1 rounded-full">
              ✓ Answered
            </span>
          )}
        </div>
        <h1 className="text-foreground leading-snug text-[1.35rem] font-bold">{thread.title}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-muted-foreground">
          <span>
            Asked by <span className="text-foreground font-medium">{thread.authorName}</span>
          </span>
          <span title={formatDate(thread.createdAt)}>{timeAgo(thread.createdAt)}</span>
          <span>{pluralize(thread.viewCount, "view")}</span>
          <span>{pluralize(thread.voteScore, "vote")}</span>
        </div>
      </div>

      {/* Question */}
      <article className="bg-card border border-border rounded-2xl p-6 mb-4">
        <div className="flex gap-4">
          <div className="flex flex-col items-center gap-1 shrink-0">
            <VoteButtons
              voteScore={thread.voteScore}
              userVote={thread.userVote}
              onVote={voteHandler("THREAD", thread.id, thread.authorId)}
              disabledReason={voteDisabledReason(thread.authorId)}
            />
            {token && (
              <div className="mt-2">
                <BookmarkButton
                  threadId={thread.id}
                  bookmarked={!!thread.bookmarked}
                  onChange={(bookmarked) => setThread((t) => (t ? { ...t, bookmarked } : t))}
                  showLabel={false}
                />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <RichText text={thread.body} className="text-foreground/85 text-sm leading-relaxed mb-4" />
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <button onClick={handleCopyLink} className={actionBtn}>
                {copied ? <Check size={14} /> : <Share2 size={14} />}
                {copied ? "Copied!" : "Share"}
              </button>
              {isThreadAuthor && (
                <Link to={`/threads/${thread.id}/edit`} className={actionBtn}>
                  <Pencil size={14} /> Edit
                </Link>
              )}
              {(isThreadAuthor || isModerator) && (
                <button
                  onClick={handleDeleteThread}
                  className="inline-flex items-center gap-1 hover:text-destructive transition-colors"
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <Avatar name={thread.authorName} id={thread.authorId} size="sm" />
                <span className="text-foreground font-medium">{thread.authorName}</span>
                <span title={formatDate(thread.createdAt)}>{timeAgo(thread.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </article>

      {actionError && (
        <div
          className="mb-4 bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-xl px-4 py-2"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {/* Answers */}
      <h2 className="text-foreground font-semibold text-sm mb-3 flex items-center gap-2">
        <MessageSquare size={16} className="text-accent" /> {pluralize(replies.length, "Answer")}
      </h2>

      {replies.length === 0 && (
        <p className="text-sm text-muted-foreground bg-card border border-dashed border-border rounded-2xl p-6 text-center mb-8">
          No answers yet. Know the answer? Help a coursemate out!
        </p>
      )}

      <div className="space-y-4 mb-8">
        {replies.map((reply) => (
          <ReplyItem
            key={reply.id}
            reply={reply}
            canAccept={isThreadAuthor}
            canEdit={user?.id === reply.authorId}
            canDelete={user?.id === reply.authorId || isModerator}
            onVote={voteHandler("REPLY", reply.id, reply.authorId)}
            voteDisabledReason={voteDisabledReason(reply.authorId)}
            onAccept={() => handleAccept(reply.id)}
            onDelete={() => handleDeleteReply(reply.id)}
            onUpdated={(updated) =>
              setReplies((rs) => rs.map((r) => (r.id === updated.id ? { ...r, body: updated.body } : r)))
            }
          />
        ))}
      </div>

      {token ? (
        <ReplyBox threadId={threadId} onReplyAdded={refreshReplies} />
      ) : (
        <div className="bg-card border border-border rounded-2xl p-5 text-center text-sm text-muted-foreground">
          <Link to="/login" state={{ from: `/threads/${threadId}` }} className="text-accent font-medium hover:underline">
            Log in
          </Link>{" "}
          or{" "}
          <Link to="/register" className="text-accent font-medium hover:underline">
            create an account
          </Link>{" "}
          to answer and vote.
        </div>
      )}
    </div>
  );
}

interface ReplyItemProps {
  reply: ReplyResponse;
  canAccept: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onVote?: (value: 1 | -1) => void;
  voteDisabledReason?: string;
  onAccept: () => void;
  onDelete: () => void;
  onUpdated: (reply: ReplyResponse) => void;
}

function ReplyItem({
  reply,
  canAccept,
  canEdit,
  canDelete,
  onVote,
  voteDisabledReason,
  onAccept,
  onDelete,
  onUpdated,
}: ReplyItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(reply.body);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function save() {
    if (!draft.trim()) return;
    setSaving(true);
    setError("");
    updateReply(reply.id, { body: draft.trim() })
      .then((updated) => {
        onUpdated(updated);
        setEditing(false);
      })
      .catch((err) => setError(getErrorMessage(err, "Could not save your changes.")))
      .finally(() => setSaving(false));
  }

  return (
    <div
      className={`rounded-2xl p-6 border ${
        reply.isAccepted
          ? "bg-green-50/50 dark:bg-green-900/10 border-green-200/60 dark:border-green-800/30"
          : "bg-card border-border"
      }`}
    >
      {reply.isAccepted && (
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
          <span className="text-green-700 dark:text-green-400 text-xs font-semibold">Accepted Answer</span>
        </div>
      )}
      <div className="flex gap-4">
        <div className="flex flex-col items-center gap-1 shrink-0">
          <VoteButtons
            voteScore={reply.voteScore}
            userVote={reply.userVote}
            onVote={onVote}
            disabledReason={voteDisabledReason}
          />
          {canAccept && (
            <button
              onClick={onAccept}
              title={reply.isAccepted ? "Unmark as accepted answer" : "Mark as the accepted answer"}
              aria-label={reply.isAccepted ? "Unmark accepted answer" : "Accept this answer"}
              className={`mt-1 p-1 rounded-lg transition-colors ${
                reply.isAccepted
                  ? "text-green-600 dark:text-green-400"
                  : "text-muted-foreground/40 hover:text-green-600 hover:bg-green-500/10"
              }`}
            >
              <CheckCircle2 size={20} />
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {editing ? (
            <div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={4}
                aria-label="Edit reply"
                className="w-full bg-background border border-border rounded-xl p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
              />
              {error && <p className="text-destructive text-xs mt-1">{error}</p>}
              <div className="flex gap-2 mt-2 mb-3">
                <button
                  onClick={save}
                  disabled={saving || !draft.trim()}
                  className="bg-accent hover:bg-accent/90 text-white text-xs font-medium px-3 py-1.5 rounded-lg disabled:opacity-40"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
                <button
                  onClick={() => {
                    setDraft(reply.body);
                    setEditing(false);
                  }}
                  className="text-xs text-muted-foreground px-3 py-1.5 hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <RichText text={reply.body} className="text-foreground/85 text-sm leading-relaxed mb-4" />
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-3 border-t border-border/50">
            {!editing && canEdit && (
              <button
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
              >
                <Pencil size={14} /> Edit
              </button>
            )}
            {!editing && canDelete && (
              <button onClick={onDelete} className="inline-flex items-center gap-1 hover:text-destructive transition-colors">
                <Trash2 size={14} /> Delete
              </button>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <Avatar name={reply.authorName} id={reply.authorId} size="sm" />
              <span className="text-foreground font-medium">{reply.authorName}</span>
              <span title={formatDate(reply.createdAt)}>{timeAgo(reply.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ThreadDetail;
