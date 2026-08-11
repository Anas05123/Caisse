import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "../../../lib/errors.js";
import { requireAnyPermission, requireAuth, requirePermission } from "../auth.middleware.js";

const { getSessionUserMock } = vi.hoisted(() => ({
  getSessionUserMock: vi.fn(),
}));

vi.mock("../auth.session.js", () => ({
  getSessionUser: getSessionUserMock,
}));

describe("auth middleware hardening", () => {
  beforeEach(() => {
    getSessionUserMock.mockReset();
  });

  it("accepts bearer tokens from the Authorization header", async () => {
    const request: any = {
      headers: {
        authorization: "Bearer secure-token",
      },
      query: {
        authToken: "legacy-token",
      },
    };
    const next = vi.fn();
    getSessionUserMock.mockResolvedValue({
      token: "secure-token",
      user: { id: "user-1", permissions: ["dashboard.view"] },
    });

    await requireAuth(request, {} as never, next);

    expect(getSessionUserMock).toHaveBeenCalledWith("secure-token");
    expect(request.auth.user.id).toBe("user-1");
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects requests that only provide authToken in the query string", async () => {
    const request: any = {
      headers: {},
      query: {
        authToken: "legacy-token",
      },
    };
    const next = vi.fn();

    await requireAuth(request, {} as never, next);

    expect(getSessionUserMock).not.toHaveBeenCalled();
    const [error] = next.mock.calls[0];
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(401);
  });

  it("blocks missing permissions", () => {
    const request: any = {
      auth: {
        user: {
          permissions: ["dashboard.view"],
        },
      },
    };
    const next = vi.fn();

    requirePermission("settings.manage")(request, {} as never, next);

    const [error] = next.mock.calls[0];
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(403);
  });

  it("allows when one of the requested permissions is present", () => {
    const request: any = {
      auth: {
        user: {
          permissions: ["sales.manage"],
        },
      },
    };
    const next = vi.fn();

    requireAnyPermission(["purchases.manage", "sales.manage"])(request, {} as never, next);

    expect(next).toHaveBeenCalledWith();
  });
});
