import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import { AppProviders } from "../../../src/providers/AppProviders";

import { LandingPage } from "../../../src/pages/landing/LandingPage";

function renderWithProviders(component: React.ReactElement) {
  return render(
    <MemoryRouter>
      <AppProviders>
        {component}
      </AppProviders>
    </MemoryRouter>
  );
}
describe("LandingPage", () => {
  describe("Navbar", () => {
    it("should display the Abhivyakti brand", () => {
      renderWithProviders(<LandingPage />);

      const navbar = screen.getByRole("navigation");

      expect(
        within(navbar).getByText(/^abhivyakti\.?$/i)
      ).toBeInTheDocument();
    });

    it("should provide a Get Started link to events", () => {
      renderWithProviders(<LandingPage />);

      const navbar = screen.getByRole("navigation");

      expect(
        within(navbar).getByRole("link", {
          name: /get started/i,
        })
      ).toHaveAttribute("href", "/events");
    });
  });

  describe("Hero section", () => {
    it("should display the hero headline", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByRole("heading", {
          level: 1,
          name: /life happens beyond the screen/i,
        })
      ).toBeInTheDocument();
    });

    it("should display the hero description", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(
          /discover exciting events, book your tickets/i
        )
      ).toBeInTheDocument();
    });

    it("should display the Explore Events CTA", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByRole("link", {
          name: /explore events/i,
        })
      ).toHaveAttribute("href", "/events");
    });
  });

  describe("Deployment note", () => {
    it("should display the deployment note heading", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByRole("heading", {
          name: /so close, yet so far/i,
        })
      ).toBeInTheDocument();
    });

    it("should explain the SMTP email delivery issue", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(
          /smtp and nodemailer had other plans/i
        )
      ).toBeInTheDocument();
    });

    it("should explain why authentication is unavailable", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(
          /otp emails wouldn't go through/i
        )
      ).toBeInTheDocument();
    });

    it("should inform users that local setup is available", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(
          /the application works locally/i
        )
      ).toBeInTheDocument();
    });

    it("should link to the project repository", () => {
      renderWithProviders(<LandingPage />);

      const link = screen.getByRole("link", {
        name: /project repository/i,
      });

      expect(link).toHaveAttribute(
        "href",
        "https://github.com/vismay1307/abhivyakti-incubyte"
      );
    });

    it("should open the project repository safely", () => {
      renderWithProviders(<LandingPage />);

      const link = screen.getByRole("link", {
        name: /project repository/i,
      });

      expect(link).toHaveAttribute("target", "_blank");

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noopener")
      );

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noreferrer")
      );
    });
  });

  describe("Social links", () => {
    it("should display the developer's GitHub profile link", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByRole("link", {
          name: /github profile/i,
        })
      ).toHaveAttribute(
        "href",
        "https://github.com/vismay1307"
      );
    });

    it("should open GitHub safely in a new tab", () => {
      renderWithProviders(<LandingPage />);

      const link = screen.getByRole("link", {
        name: /github profile/i,
      });

      expect(link).toHaveAttribute("target", "_blank");

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noopener")
      );

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noreferrer")
      );
    });

it("should display the developer's LinkedIn profile link", () => {
  renderWithProviders(<LandingPage />);

  expect(
    screen.getByRole("link", {
      name: /linkedin profile/i,
    })
  ).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/vismay-thakkar-03536a254/"
  );
});
    it("should open LinkedIn safely in a new tab", () => {
      renderWithProviders(<LandingPage />);

      const link = screen.getByRole("link", {
        name: /linkedin profile/i,
      });

      expect(link).toHaveAttribute("target", "_blank");

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noopener")
      );

      expect(link).toHaveAttribute(
        "rel",
        expect.stringContaining("noreferrer")
      );
    });
  });

  describe("Theme toggle", () => {
    it("should display an accessible theme toggle", () => {
      renderWithProviders(<LandingPage />);

      const navbar = screen.getByRole("navigation");

      expect(
        within(navbar).getByRole("button", {
          name: /theme|dark|light/i,
        })
      ).toBeInTheDocument();
    });

    it("should switch between light and dark themes", async () => {
      const user = userEvent.setup();

      renderWithProviders(<LandingPage />);

      const initialDarkMode =
        document.documentElement.classList.contains("dark");

      const navbar = screen.getByRole("navigation");

      await user.click(
        within(navbar).getByRole("button", {
          name: /theme|dark|light/i,
        })
      );

      await waitFor(() => {
        expect(
          document.documentElement.classList.contains("dark")
        ).toBe(!initialDarkMode);
      });

      await user.click(
        within(navbar).getByRole("button", {
          name: /theme|dark|light/i,
        })
      );

      await waitFor(() => {
        expect(
          document.documentElement.classList.contains("dark")
        ).toBe(initialDarkMode);
      });
    });
  });

  describe("Footer", () => {
    it("should display the developer credit", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(
          /designed & developed by vismay thakkar/i
        )
      ).toBeInTheDocument();
    });

    it("should mention that the project was built with TDD", () => {
      renderWithProviders(<LandingPage />);

      expect(
        screen.getByText(/built with tdd/i)
      ).toBeInTheDocument();
    });
  });
});