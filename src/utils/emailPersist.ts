export interface AastaCleanEmail {
  id: string;
  quoteId: string;
  recipient: string;
  subject: string;
  templateType: string;
  bodyPreview: string;
  timestamp: string;
  status: "delivered" | "bounced" | "queued";
  sender: "Cleaner System" | "Admin Office";
  metadata?: any;
}

/**
 * Persists an outbound transactional email into centralized storage
 * allowing live synchronized feedback inside the Customer Dashboard and Admin Panel.
 */
export function saveSentEmail(email: {
  quoteId: string;
  recipient: string;
  subject: string;
  templateType: string;
  bodyPreview: string;
  sender: "Cleaner System" | "Admin Office";
  status?: "delivered" | "bounced" | "queued";
  metadata?: any;
}) {
  try {
    const existing = localStorage.getItem("aastaclean_sent_emails");
    const emailsList = existing ? JSON.parse(existing) : [];
    
    const newEmail: AastaCleanEmail = {
      id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      status: email.status || "delivered",
      timestamp: new Date().toLocaleString(),
      ...email
    };
    
    emailsList.unshift(newEmail);
    localStorage.setItem("aastaclean_sent_emails", JSON.stringify(emailsList));
    
    // Dispatch instant global storage-sync event to notify components running in the same browser tab
    window.dispatchEvent(new Event("aastaclean_email_sent"));
    console.log("💾 [Email Persistence] Registered outbound transactional node:", newEmail);
    return newEmail;
  } catch (e) {
    console.error("Failed to persist outbound transactional node:", e);
    return null;
  }
}

/**
 * Retrieves the complete synchronized communication list for a customer or general audit
 */
export function getSentEmails(recipientEmail?: string): AastaCleanEmail[] {
  try {
    const existing = localStorage.getItem("aastaclean_sent_emails");
    if (!existing) {
      // Seed some default diagnostic notifications for the default user (Sarah Reynolds)
      const diagnostics: AastaCleanEmail[] = [
        {
          id: "email_seed_1",
          quoteId: "quote_seed_1",
          recipient: "sarah.reynolds@enterprise.com.au",
          subject: "✨ Booking Confirmation: Commercial Deep Clean | Sydney CBD (2000)",
          templateType: "confirmation",
          bodyPreview: "We are pleased to confirm your high-touch sterilized clean has been scheduled. Your SLA response time is locked at 30 minutes with our central St Georges Corridor hub.",
          timestamp: new Date(Date.now() - 3600000 * 24).toLocaleString(),
          sender: "Admin Office",
          status: "delivered"
        },
        {
          id: "email_seed_2",
          quoteId: "quote_seed_2",
          recipient: "sarah.reynolds@enterprise.com.au",
          subject: "🛡️ ISO Sterile Compliance Certificate: Case #3182-B | Joondalup (6027)",
          templateType: "hygiene",
          bodyPreview: "The hygiene audit results for clean case #3182 are finalized. WorkSafe WA heavy-metal dust scrubbing benchmarks succeeded across 9 structural indexes. Attached: Signed PDF certificate.",
          timestamp: new Date(Date.now() - 3600000 * 4).toLocaleString(),
          sender: "Cleaner System",
          status: "delivered"
        }
      ];
      localStorage.setItem("aastaclean_sent_emails", JSON.stringify(diagnostics));
      return recipientEmail 
        ? diagnostics.filter(e => e.recipient.toLowerCase() === recipientEmail.toLowerCase())
        : diagnostics;
    }
    
    const list: AastaCleanEmail[] = JSON.parse(existing);
    if (recipientEmail) {
      return list.filter(e => e.recipient.toLowerCase() === recipientEmail.toLowerCase());
    }
    return list;
  } catch {
    return [];
  }
}
