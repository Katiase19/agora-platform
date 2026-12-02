import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import Landing from "../pages/Landing";
import Dashboard from "../pages/Dashboard";
import ResourceDetail from "../pages/ResourceDetail";
import { AuthProvider } from "../api/AuthContext";

const threads = [
  {
    id: 1,
    title: "How does binary search work?",
    body: "Help",
    courseTag: "CS201",
    isResolved: true,
    voteScore: 10,
    viewCount: 100,
    replyCount: 3,
    authorName: "Ama Owusu",
    authorId: 101,
    createdAt: "2026-06-20T09:15:00",
  },
  {
    id: 2,
    title: "Past questions for Database Systems?",
    body: "Anyone?",
    courseTag: "CS305",
    isResolved: false,
    voteScore: 5,
    viewCount: 89,
    replyCount: 0,
    authorName: "Kwame Asante",
    authorId: 102,
    createdAt: "2026-06-22T14:30:00",
  },
];

const resource = {
  id: 9,
  title: "Data Structures Lecture Notes",
  description: "Arrays, linked lists and trees.",
  fileUrl: "/uploads/notes.pdf",
  fileName: "notes.pdf",
  fileType: "PDF",
  resourceType: "LECTURE_NOTES",
  courseCode: "CS201",
  courseName: "Data Structures",
  year: 2026,
  semester: "Semester 1",
  averageRating: 0,
  downloadCount: 12,
  viewCount: 30,
  uploaderName: "Kofi Boateng",
  uploaderId: 104,
  createdAt: "2026-06-01T10:00:00",
};

vi.mock("../api/forumApi", () => ({
  getThreads: vi.fn(() => Promise.resolve(threads)),
}));

vi.mock("../api/resourceApi", () => ({
  getResources: vi.fn(() => Promise.resolve([resource])),
  getTrendingResources: vi.fn(() => Promise.resolve([resource])),
  getResourceById: vi.fn(() => Promise.resolve(resource)),
  openResourceDownload: vi.fn(() => Promise.resolve()),
  deleteResource: vi.fn(),
}));

vi.mock("../api/bookmarkApi", () => ({
  getBookmarks: vi.fn(() => Promise.resolve([threads[1]])),
}));

vi.mock("../api/notificationApi", () => ({
  getUnreadCount: vi.fn(() => Promise.resolve(2)),
}));

vi.mock("../api/authApi", () => ({
  getCurrentUser: vi.fn(() =>
    Promise.resolve({
      id: 101,
      firstName: "Ama",
      lastName: "Owusu",
      email: "ama@acity.edu.gh",
      role: "STUDENT",
      reputationScore: 25,
      courseOfStudy: "Computer Science",
      academicYear: 3,
      createdAt: "2026-01-01T00:00:00",
    })
  ),
}));

function renderAt(path: string, element: React.ReactNode, routePath = path) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={routePath} element={element} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("Landing page", () => {
  it("shows real counts, trending resources and active discussions", async () => {
    renderAt("/", <Landing />);

    expect(await screen.findByText("Data Structures Lecture Notes")).toBeInTheDocument();
    expect(screen.getByText("How does binary search work?")).toBeInTheDocument();

    const answered = screen.getByText("Answered Questions").parentElement!;
    expect(within(answered).getByText("1")).toBeInTheDocument();
    const courses = screen.getByText("Courses").parentElement!;
    expect(within(courses).getByText("2")).toBeInTheDocument();
  });
});

describe("Dashboard", () => {
  it("greets the student and shows their stats", async () => {
    localStorage.setItem("token", "fake-token");
    renderAt("/", <Dashboard />);

    expect(await screen.findByText(/Ama 👋/)).toBeInTheDocument();
    expect(await screen.findByText("You have 2 new notifications waiting.")).toBeInTheDocument();

    const reputation = screen.getByText("Reputation").parentElement!;
    expect(within(reputation).getByText("25")).toBeInTheDocument();
    const saved = screen.getByText("Questions Saved").parentElement!;
    expect(within(saved).getByText("1")).toBeInTheDocument();
    // Recommended resource from someone else
    expect(screen.getByText("Data Structures Lecture Notes")).toBeInTheDocument();
  });
});

describe("Resource detail", () => {
  it("shows the resource with a download button and preview", async () => {
    renderAt("/resources/9", <ResourceDetail />, "/resources/:id");

    expect(await screen.findByText("Data Structures Lecture Notes")).toBeInTheDocument();
    expect(screen.getByText("Arrays, linked lists and trees.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download PDF/ })).toBeInTheDocument();
    expect(screen.getByTitle("Preview of Data Structures Lecture Notes")).toBeInTheDocument();
    // Not the uploader, so no delete button
    expect(screen.queryByLabelText("Delete resource")).not.toBeInTheDocument();
  });
});
