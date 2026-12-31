export interface OrderWhatsAppReceipt {
  orderNumber: string;
  customerName: string;
  recipientPhone: string;
  amount: string;
  paymentStatus: string;
  shippingAddress: string;
  mapsUrl: string;
}

export type WhatsAppSendResult =
  | { ok: true; messageId: string }
  | { ok: false; reason: string };

function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^['"]|['"]$/g, '');
}

export async function sendOrderConfirmationWhatsApp(
  receipt: OrderWhatsAppReceipt,
): Promise<WhatsAppSendResult> {
  const accessToken = cleanEnv(process.env.WHATSAPP_ACCESS_TOKEN);
  const phoneNumberId = cleanEnv(process.env.WHATSAPP_PHONE_NUMBER_ID);
  const templateName = cleanEnv(process.env.WHATSAPP_ORDER_TEMPLATE) || 'gitt_order_confirmation';
  const languageCode = cleanEnv(process.env.WHATSAPP_TEMPLATE_LANGUAGE) || 'en';
  const requestedVersion = cleanEnv(process.env.WHATSAPP_GRAPH_API_VERSION) || 'v27.0';
  const graphVersion = /^v\d+\.\d+$/.test(requestedVersion) ? requestedVersion : 'v27.0';

  if (!accessToken || !phoneNumberId) {
    return { ok: false, reason: 'WhatsApp Cloud API credentials are not configured.' };
  }
  if (!/^[A-Za-z0-9_]+$/.test(templateName)) {
    return { ok: false, reason: 'WhatsApp template name is invalid.' };
  }

  const recipient = receipt.recipientPhone.replace(/\D/g, '');
  if (recipient.length < 10 || recipient.length > 15) {
    return { ok: false, reason: 'Customer WhatsApp number is invalid.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: recipient,
          type: 'template',
          template: {
            name: templateName,
            language: { code: languageCode },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: receipt.customerName },
                  { type: 'text', text: receipt.orderNumber },
                  { type: 'text', text: `${receipt.paymentStatus} · ${receipt.amount}` },
                  { type: 'text', text: receipt.shippingAddress },
                  { type: 'text', text: receipt.mapsUrl },
                ],
              },
            ],
          },
        }),
        signal: controller.signal,
      },
    );

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { code?: number; message?: string };
    };
    if (!response.ok) {
      const code = data.error?.code;
      return { ok: false, reason: `WhatsApp rejected the order message${code ? ` (code ${code})` : ''}.` };
    }

    const messageId = data.messages?.[0]?.id;
    return messageId
      ? { ok: true, messageId }
      : { ok: false, reason: 'WhatsApp did not return a message ID.' };
  } catch {
    return { ok: false, reason: 'Could not reach WhatsApp Cloud API.' };
  } finally {
    clearTimeout(timeout);
  }
}
