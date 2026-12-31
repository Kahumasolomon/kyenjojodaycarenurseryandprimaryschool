import { del } from "@vercel/blob";
import { prisma } from "@/lib/db";

type AttachmentCleanupTarget = {
  messageIds?: string[];
  conversationId?: string;
  attachmentIds?: string[];
};

/**
 * Mark only the selected message attachments for removal, then delete their
 * exact Vercel Blob pathnames. Failed deletions remain pending for the
 * authenticated cleanup cron to retry.
 *
 * storageScope keeps the original environment while recording cleanup state,
 * so a Preview cleanup can never consume Production blobs (or vice versa).
 */
export async function deleteMessageAttachments(target: AttachmentCleanupTarget) {
  const where = target.attachmentIds?.length
    ? { id: { in: target.attachmentIds } }
    : target.conversationId
      ? { message: { conversationId: target.conversationId } }
      : target.messageIds?.length
        ? { messageId: { in: target.messageIds } }
        : null;

  if (!where) return { checked: 0, deleted: 0, failed: 0 };

  const attachments = await prisma.conversationAttachment.findMany({
    where,
    select: { id: true, blobPathname: true, storageScope: true, deletedAt: true },
  });

  const currentScope = process.env.VERCEL_ENV === "preview" ? "PREVIEW" : "PRODUCTION";
  let deleted = 0;
  let failed = 0;
  for (const attachment of attachments) {
    if (attachment.storageScope.endsWith("_DELETED")) continue;
    const baseScope = attachment.storageScope.replace(/_PENDING_DELETE$/, "");
    // The database can contain records created in another deployment
    // environment; never send those pathnames to this environment's token.
    if (baseScope !== currentScope) continue;
    const pendingScope = baseScope + "_PENDING_DELETE";

    try {
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, storageScope: attachment.storageScope },
        data: { deletedAt: attachment.deletedAt ?? new Date(), storageScope: pendingScope },
      });
      await del(attachment.blobPathname);
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, storageScope: pendingScope },
        data: { storageScope: baseScope + "_DELETED" },
      });
      deleted += 1;
    } catch (error) {
      // Keep the row pending; the scheduled cleanup will retry the exact blob.
      console.error("Message attachment deletion queued for retry", attachment.id, error);
      failed += 1;
    }
  }

  return { checked: attachments.length, deleted, failed };
}
