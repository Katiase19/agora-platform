import { useRef, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Bold, Italic, Code, SquareCode } from "lucide-react";
import { createThread, getThreadById, updateThread } from "../api/forumApi";
import { getErrorMessage } from "../api/config";
import RichText from "../components/RichText";
import { wrapSelection } from "../utils/editor";
import { normalizeCourseCode } from "../utils/format";

const DRAFT_KEY = "agora:thread-draft";
const TITLE_MAX = 200;
const BODY_MAX = 10000;

interface Draft {
  title: string;
  body: string;
  courseTag: string;
}

function loadDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      return { title: saved.title ?? "", body: saved.body ?? "", courseTag: saved.courseTag ?? "" };
    }
  } catch {
    // ignore corrupt drafts
  }
  return { title: "", body: "", courseTag: "" };
}

/** Used both for asking a new question (/create) and editing one (/threads/:id/edit). */
function CreateThread() {
  const { id } = useParams();
  const editId = id ? Number(id) : null;
  const isEditing = editId !== null;

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [initial] = useState<Draft>(() => (isEditing ? { title: "", body: "", courseTag: "" } : loadDraft()));
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [courseTag, setCourseTag] = useState(initial.courseTag);
  const [preview, setPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingThread, setLoadingThread] = useState(isEditing);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Edit mode: load the existing question
  useEffect(() => {
    if (editId === null) return;
    getThreadById(editId)
      .then((thread) => {
        setTitle(thread.title);
        setBody(thread.body);
        setCourseTag(thread.courseTag ?? "");
      })
      .catch((err) => setError(getErrorMessage(err, "Could not load this question.")))
      .finally(() => setLoadingThread(false));
  }, [editId]);

  // Create mode: keep an autosaved draft so nothing is lost on refresh
  useEffect(() => {
    if (isEditing) return;
    if (title || body || courseTag) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, body, courseTag }));
    } else {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [isEditing, title, body, courseTag]);

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    if (title.trim() === "" || body.trim() === "") {
      setError("Please add a title and some details for your question.");
      return;
    }
    if (submitting) return;
    setError("");
    setSubmitting(true);

    const payload = {
      title: title.trim(),
      body: body.trim(),
      courseTag: normalizeCourseCode(courseTag),
    };

    const request = editId !== null ? updateThread(editId, payload) : createThread(payload);
    request
      .then((thread) => {
        if (!isEditing) localStorage.removeItem(DRAFT_KEY);
        navigate(thread?.id ? `/threads/${thread.id}` : "/");
      })
      .catch((err) => {
        setError(
          getErrorMessage(
            err,
            isEditing ? "Failed to save your changes." : "Failed to create thread. Make sure you're logged in."
          )
        );
      })
      .finally(() => setSubmitting(false));
  }

  if (loadingThread) {
    return <div className="max-w-2xl mx-auto px-4 py-8 text-sm text-muted-foreground">Loading question...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to={isEditing ? `/threads/${editId}` : "/discussions"}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> {isEditing ? "Back to question" : "Back to Discussions"}
      </Link>

      <h1 className="text-2xl font-bold mb-1 text-foreground">
        {isEditing ? "Edit your question" : "Ask a Question"}
      </h1>
      {!isEditing && (
        <p className="text-sm text-muted-foreground mb-5">
          Be specific: say what you tried and where you got stuck. Good questions get faster answers.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 mt-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-foreground mb-1.5">Title</label>
          <input
            id="title"
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. How does recursion work in Java?"
            className="w-full border border-border rounded-xl px-4 py-2.5 bg-card text-foreground placeholder:text-muted-foreground outline-none text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
          />
          <p className="text-xs text-muted-foreground/70 mt-1 text-right">
            {title.length}/{TITLE_MAX}
          </p>
        </div>

        <div>
          <label htmlFor="courseTag" className="block text-sm font-medium text-foreground mb-1.5">Course Tag</label>
          <input
            id="courseTag"
            type="text"
            value={courseTag}
            maxLength={20}
            onChange={(e) => setCourseTag(e.target.value)}
            placeholder="e.g. CS201"
            className="w-full sm:w-60 border border-border rounded-xl px-4 py-2.5 bg-card text-foreground placeholder:text-muted-foreground outline-none text-sm uppercase placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
          />
          <p className="text-xs text-muted-foreground/70 mt-1">Optional. Helps coursemates find your question.</p>
        </div>

        <div>
          <div className="flex justify-between items-end mb-1">
            <label htmlFor="body" className="block text-sm font-medium text-foreground">Details</label>
            <div className="flex text-xs bg-muted/50 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setPreview(false)}
                className={`px-3 py-1 rounded-md font-medium ${!preview ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
              >
                Write
              </button>
              <button
                type="button"
                onClick={() => setPreview(true)}
                className={`px-3 py-1 rounded-md font-medium ${preview ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
              >
                Preview
              </button>
            </div>
          </div>
          {preview ? (
            <div className="min-h-40 border border-border rounded-xl p-4 bg-card">
              {body.trim() ? <RichText text={body} className="text-sm" /> : <p className="text-sm text-muted-foreground/70">Nothing to preview yet.</p>}
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-accent/30 focus-within:border-accent/50">
              <div className="flex items-center gap-1 px-3 py-2 border-b border-border bg-muted/20">
                <span className="text-xs text-muted-foreground mr-2">Format:</span>
                {[
                  { icon: Bold, label: "Bold", before: "**", after: "**" },
                  { icon: Italic, label: "Italic", before: "*", after: "*" },
                  { icon: Code, label: "Inline code", before: "`", after: "`" },
                  { icon: SquareCode, label: "Code block", before: "```\n", after: "\n```" },
                ].map(({ icon: Icon, label, before, after }) => (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => bodyRef.current && wrapSelection(bodyRef.current, before, after, setBody)}
                    className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>
              <textarea
                ref={bodyRef}
                id="body"
                value={body}
                maxLength={BODY_MAX}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe your question in detail..."
                rows={9}
                className="w-full bg-transparent px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none resize-y"
              />
            </div>
          )}
          <div className="flex justify-between text-xs text-muted-foreground/70 mt-1">
            <span>
              **bold**, *italic*, `code` and ``` code blocks are supported.
            </span>
            <span>
              {body.length}/{BODY_MAX}
            </span>
          </div>
        </div>

        {error && <p className="text-destructive text-sm" role="alert">{error}</p>}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent text-white text-sm font-semibold px-6 py-3 rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg hover:shadow-accent/20 disabled:opacity-40"
          >
            {submitting ? (isEditing ? "Saving..." : "Posting...") : isEditing ? "Save Changes" : "Post Question"}
          </button>
          {!isEditing && (title || body || courseTag) && (
            <button
              type="button"
              onClick={() => {
                setTitle("");
                setBody("");
                setCourseTag("");
              }}
              className="text-sm text-muted-foreground hover:text-destructive"
            >
              Discard draft
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default CreateThread;
