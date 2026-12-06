import { z } from "zod";

/** Private messages (ADR 0005). The database re-checks everything; these give quick, friendly errors. */
export const MESSAGE_MAX = 2000;
export const messageSchema = z.object({
  conversationId: z.uuid(),
  body: z.string().trim().min(1, "writeMessageFirst").max(MESSAGE_MAX, "messageTooLong"),
});
export const reportSchema = z.object({ conversationId: z.uuid(), reason: z.string().trim().max(500).optional() });

export const MESSAGE_ERRORS: Record<string, string> = {
  not_found: "conversationIsntAvailable",
  blocked: "conversationBlockedSoNew",
  business_closed: "salonHasClosedSo",
  invalid_message: "messageTooLong",
  rate_limited: "youreSendingMessagesQuickly",
  own_business: "thatsOwnSalonCustomers",
  not_allowed: "cantDoConversation",
};

const conversationRow = z.object({ id: z.string(), lastMessageAt: z.string().nullable(), blockedBy: z.enum(["customer", "business"]).nullable(), preview: z.string().nullable(), unread: z.boolean() });
export const myConversationSchema = conversationRow.extend({ businessName: z.string(), businessSlug: z.string(), timezone: z.string() });
export const businessConversationSchema = conversationRow.extend({ customerName: z.string(), openReports: z.number() });
export type MyConversation = z.infer<typeof myConversationSchema>;
export type BusinessConversation = z.infer<typeof businessConversationSchema>;
export type ChatMessage = { id: number; senderKind: "customer" | "staff"; senderName: string; body: string; masked: boolean; createdAt: string };
