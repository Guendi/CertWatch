import { z } from "zod";
import { integerSchema } from "../validation";

/** Longest retention period that can be set (about ten years). */
export const MAX_RETENTION_DAYS = 3650;

/** Form "Delete automatically after days"; 0 disables the deletion. */
export const retentionFormSchema = z.object({
  days: integerSchema(0, MAX_RETENTION_DAYS, "logs.retentionInvalid"),
});
