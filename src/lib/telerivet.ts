export type TelerivetSendResult = {
  id: string;
  status: string;
};

export async function sendWhatsAppMessage(input: {
  to: string;
  message: string;
}): Promise<TelerivetSendResult> {
  const apiKey = process.env.TELERIVET_API_KEY;
  const projectId = process.env.TELERIVET_PROJECT_ID;
  const routeId = process.env.TELERIVET_WHATSAPP_ROUTE_ID;

  if (!apiKey || !projectId || !routeId) {
    throw new Error("Telerivet WhatsApp is not configured.");
  }

  if (!/^\+[1-9]\d{7,14}$/.test(input.to)) {
    throw new Error("Recipient must be a valid E.164 phone number.");
  }

  if (!input.message.trim() || input.message.length > 4096) {
    throw new Error("Message must contain 1–4096 characters.");
  }

  const credentials = Buffer.from(`${apiKey}:`).toString("base64");

  const body = new URLSearchParams({
    to_number: input.to,
    content: input.message,
    message_type: "chat",
    route_id: routeId,
  });

  const response = await fetch(
    `https://api.telerivet.com/v1/projects/${encodeURIComponent(projectId)}/messages/send`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      `Telerivet rejected the message (HTTP ${response.status}).`
    );
  }

  if (!result?.id) {
    throw new Error("Telerivet returned no message ID.");
  }

  return {
    id: result.id,
    status: result.status ?? "unknown",
  };
}
