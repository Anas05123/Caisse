import type { Request } from "express";

import type { UserRecord } from "@grossiste/shared";

export interface AuthenticatedRequest extends Request {
  auth?: {
    token: string;
    user: UserRecord;
  };
}
