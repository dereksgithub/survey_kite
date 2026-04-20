import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CreatorExperience } from "@/components/creator-experience";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
  }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let fetchMock: ReturnType<typeof vi.fn>;

describe("CreatorExperience", () => {
  beforeEach(() => {
    push.mockReset();
    fetchMock = vi.fn(() => Promise.resolve(jsonResponse({})));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders pricing quote results", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        response_price: "1.89",
        platform_fee: "0.21",
        total_creator_cost: "2.10",
        currency: "USDC",
        factors: { urgency: 1.2 },
      }),
    );

    render(<CreatorExperience />);
    await userEvent.click(screen.getByRole("button", { name: /request pricing quote/i }));

    expect(await screen.findByText("2.10")).toBeInTheDocument();
    expect(screen.getAllByText(/urgency/i).length).toBeGreaterThan(0);
  });

  it("renders validation failures inline and in the summary", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          detail: [
            {
              loc: ["body", "total_budget"],
              msg: "must be >= price_per_response * target_response_count",
              type: "value_error",
            },
          ],
        },
        400,
      ),
    );

    render(<CreatorExperience />);
    await userEvent.click(screen.getByRole("button", { name: /run validation/i }));

    expect(
      (
        await screen.findAllByText(
          /must be >= price_per_response \* target_response_count/i,
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/total_budget/i).length).toBeGreaterThan(0);
  });

  it("redirects to the report page after creation", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: "srv_demo_01" }, 201));

    render(<CreatorExperience />);
    await userEvent.click(screen.getByRole("button", { name: /publish survey/i }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/surveys/srv_demo_01");
    });
  });
});
