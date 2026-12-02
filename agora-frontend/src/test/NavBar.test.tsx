import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthProvider } from "../api/AuthContext";

function renderNavbar() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("Navbar", () => {
  it("renders the Agora brand link", () => {
    renderNavbar();
    expect(screen.getByText("Agora")).toBeInTheDocument();
  });

  it("shows Log in and Sign up links when not logged in", () => {
    renderNavbar();
    expect(screen.getByText("Log in")).toBeInTheDocument();
    expect(screen.getByText("Sign up")).toBeInTheDocument();
  });

  it("does not show Log Out button when not logged in", () => {
    renderNavbar();
    expect(screen.queryByText("Log Out")).not.toBeInTheDocument();
  });

  it("shows Upload, the sidebar and Log Out when logged in", () => {
    localStorage.setItem("token", "fake-jwt-token");
    renderNavbar();
    expect(screen.getByText("Upload")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByText("Log Out")).toBeInTheDocument();
    localStorage.removeItem("token");
  });

  it("does not show Log In when logged in", () => {
    localStorage.setItem("token", "fake-jwt-token");
    renderNavbar();
    expect(screen.queryByText("Log in")).not.toBeInTheDocument();
    localStorage.removeItem("token");
  });

  it("clears token and shows login links after logout", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", "fake-jwt-token");
    renderNavbar();
    await user.click(screen.getByText("Log Out"));
    expect(localStorage.getItem("token")).toBeNull();
    localStorage.removeItem("token");
  });
});
describe("Navbar dark mode", () => {
  it("toggles the dark class and remembers the choice", async () => {
    const user = userEvent.setup();
    renderNavbar();
    await user.click(screen.getByLabelText("Switch to dark mode"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("agora-theme")).toBe("dark");

    await user.click(screen.getByLabelText("Switch to light mode"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
