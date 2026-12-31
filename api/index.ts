import type { IncomingMessage, ServerResponse } from 'node:http';
import apiApp from '../server.ts';

// Disable Vercel's default body parser so Express can read raw JSON buffers
// for Razorpay webhook HMAC signature verification (/api/webhooks/razorpay).
export const config = {
  api: {
    bodyParser: false,
  },
};

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return apiApp(
    req as Parameters<typeof apiApp>[0],
    res as Parameters<typeof apiApp>[1],
  );
}
