import "server-only";

import { timingSafeEqual } from "node:crypto";

const MIN_ADMIN_TOKEN_LENGTH = 32;

export const getAdminToken = () => {
  const token = process.env.MIX_METADATA_SYNC_TOKEN?.trim();

  if (!token || token.length < MIN_ADMIN_TOKEN_LENGTH) {
    throw new Error(
      `MIX_METADATA_SYNC_TOKEN must be at least ${MIN_ADMIN_TOKEN_LENGTH} characters long`,
    );
  }

  return token;
};

export const hasValidAdminToken = (submittedToken: string | null) => {
  if (!submittedToken) {
    return false;
  }

  const expectedToken = getAdminToken();
  const submittedBytes = Buffer.from(submittedToken);
  const expectedBytes = Buffer.from(expectedToken);

  return (
    submittedBytes.length === expectedBytes.length &&
    timingSafeEqual(submittedBytes, expectedBytes)
  );
};
