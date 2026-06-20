import { Request, Response } from "express";
import { processPayloadCmsHook } from "../../utils/webhookHandler";

/**
 * Express gateway router handler representing the Payload CMS Payload Hook endpoint.
 * Binds standard Payload CMS afterChange/afterDelete collection hooks.
 */
export async function handlePayloadCmsWebhook(req: Request, res: Response) {
  try {
    const { collection, operation, doc } = req.body;

    if (!collection || !operation || !doc) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Missing essential payload collections (collection, operation, or doc is null)."
      });
    }

    // Convert to target WebhookPayload structure
    const webhookPayload = {
      event: `PayloadCMS_${operation}`,
      timestamp: new Date().toISOString(),
      collection: String(collection),
      documentId: String(doc.id || doc._id || "unknown_doc"),
      data: doc
    };

    // Process using our core asynchronous webhook handler
    const result = await processPayloadCmsHook(webhookPayload);

    return res.status(200).json({
      success: true,
      message: `Payload Node successfully processed. Operation: ${operation}.`,
      webhookState: result
    });
  } catch (error: any) {
    console.error("❌ [Payload Webhook Endpoint Error]:", error);
    return res.status(500).json({
      success: false,
      error: "Internal Server Error",
      message: error.message
    });
  }
}
