import { useRef, useState, type DragEvent, type FormEvent, type ReactNode, type SelectHTMLAttributes } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, File as FileIcon, X, ChevronDown, AlertCircle, CheckCircle } from "lucide-react";
import type { ResourceType } from "../types/forum";
import { uploadResource } from "../api/resourceApi";
import { getErrorMessage } from "../api/config";
import { RESOURCE_TYPE_LABELS, normalizeCourseCode } from "../utils/format";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // matches spring.servlet.multipart.max-file-size
const ACCEPTED = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.zip,.png,.jpg,.jpeg";

const inputClass =
  "w-full bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Field({ label, htmlFor, required, children }: { label: string; htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground mb-1.5">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {children}
    </div>
  );
}

function SelectBox({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${inputClass} appearance-none pr-9 cursor-pointer`}>
        {children}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
    </div>
  );
}

function UploadResource() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resourceType, setResourceType] = useState<ResourceType | "">("");
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [semester, setSemester] = useState("Semester 1");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadedTitle, setUploadedTitle] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  function pickFile(selected: File | undefined | null) {
    if (!selected) return;
    if (selected.size > MAX_FILE_SIZE) {
      setError("That file is larger than 50 MB.");
      return;
    }
    setError("");
    setFile(selected);
    // Pre-fill the title from the file name
    if (!title) setTitle(selected.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !courseCode.trim() || !file || !resourceType) {
      setError("Please add a file, a title, a course code and a resource type.");
      return;
    }
    setError("");
    setProgress(0);

    uploadResource(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        resourceType,
        courseCode: normalizeCourseCode(courseCode),
        courseName: courseName.trim() || undefined,
        year: year ? Number(year) : undefined,
        semester: semester || undefined,
        file,
      },
      setProgress
    )
      .then((created) => {
        setUploadedTitle(created.title);
        setTimeout(() => navigate(`/resources/${created.id}`), 1500);
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Upload failed. Please try again."));
        setProgress(null);
      });
  }

  if (uploadedTitle) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center max-w-sm px-4">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={32} className="text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-foreground font-bold mb-2 text-xl">Resource uploaded!</h2>
          <p className="text-muted-foreground text-sm mb-1">
            <strong className="text-foreground">{uploadedTitle}</strong> is now in the library.
          </p>
          <p className="text-muted-foreground text-xs">Opening your resource…</p>
        </div>
      </div>
    );
  }

  const uploading = progress !== null;
  const isValid = Boolean(file && title.trim() && courseCode.trim() && resourceType);
  const currentYear = new Date().getFullYear();

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-foreground mb-1 text-2xl font-bold">Upload Resource</h1>
        <p className="text-muted-foreground text-sm">Share your study materials with the Agora community</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* File drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !file && fileInput.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
            dragging
              ? "border-accent bg-accent/5 scale-[1.01] cursor-pointer"
              : file
                ? "border-green-400/50 bg-green-50/50 dark:bg-green-900/10"
                : "border-border hover:border-accent/40 hover:bg-muted/30 cursor-pointer"
          }`}
        >
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            aria-label="File"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <FileIcon size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-foreground font-medium text-sm truncate">{file.name}</p>
                <p className="text-muted-foreground text-xs">{formatSize(file.size)}</p>
              </div>
              <button
                type="button"
                aria-label="Remove file"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                }}
                className="ml-2 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <Upload size={24} className="text-accent" />
              </div>
              <p className="text-foreground font-semibold mb-1">
                {dragging ? "Drop it here!" : "Drop your file here, or click to browse"}
              </p>
              <p className="text-muted-foreground text-xs">PDF, Word, PowerPoint, Excel, images or ZIP · max 50 MB</p>
            </>
          )}
        </div>

        <Field label="Title" htmlFor="title" required>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="e.g. Data Structures — Week 3 Lecture Notes"
            className={inputClass}
          />
        </Field>

        <Field label="Description" htmlFor="description">
          <textarea
            id="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Briefly describe what this resource covers and how it might help other students…"
            className={`${inputClass} resize-none`}
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Course code" htmlFor="courseCode" required>
            <input
              id="courseCode"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              maxLength={20}
              placeholder="e.g. CS201"
              className={`${inputClass} uppercase placeholder:normal-case`}
            />
          </Field>
          <Field label="Resource Type" htmlFor="resourceType" required>
            <SelectBox
              id="resourceType"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as ResourceType)}
            >
              <option value="">Select type…</option>
              {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((t) => (
                <option key={t} value={t}>
                  {RESOURCE_TYPE_LABELS[t]}
                </option>
              ))}
            </SelectBox>
          </Field>
        </div>

        <Field label="Course name" htmlFor="courseName">
          <input
            id="courseName"
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            placeholder="e.g. Data Structures"
            className={inputClass}
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Academic Year" htmlFor="year">
            <SelectBox id="year" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">Not specified</option>
              {Array.from({ length: 8 }, (_, i) => currentYear - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </SelectBox>
          </Field>
          <Field label="Semester" htmlFor="semester">
            <SelectBox id="semester" value={semester} onChange={(e) => setSemester(e.target.value)}>
              <option value="">Not specified</option>
              <option value="Semester 1">Semester 1</option>
              <option value="Semester 2">Semester 2</option>
              <option value="Full Year">Full Year</option>
            </SelectBox>
          </Field>
        </div>

        <div className="flex items-start gap-2.5 bg-accent/5 border border-accent/20 rounded-xl p-3.5">
          <AlertCircle size={16} className="text-accent shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            By uploading, you confirm this resource does not violate any copyright or academic integrity policies. Only
            upload materials you have permission to share.
          </p>
        </div>

        {error && (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        )}

        {uploading && (
          <div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Uploading... {progress}%</p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate("/resources")}
            className="flex-1 bg-card border border-border text-foreground text-sm font-medium py-3 rounded-xl hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={uploading || !isValid}
            className="flex-1 bg-accent hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold py-3 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/20 flex items-center justify-center gap-2"
          >
            <Upload size={16} /> {uploading ? "Uploading..." : "Upload Resource"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default UploadResource;
