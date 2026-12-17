import type { NextApiRequest, NextApiResponse } from 'next';
import { Agent } from 'undici';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://backend:4000/api';

const aiChatDispatcher = new Agent({
  headersTimeout: 0,
  bodyTimeout: 0,
});

export async function proxyAiChat(
  req: NextApiRequest,
  res: NextApiResponse,
  targetPath: '/ai/chat' | '/ai/vendor-chat',
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }

  req.setTimeout(0);
  res.setTimeout(0);

  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  try {
    const upstream = await fetch(`${BASE_URL}${targetPath}`, {
      method: 'POST',
      headers: {
        'content-type': req.headers['content-type'] ?? 'application/json',
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
        ...(req.headers.authorization
          ? { authorization: req.headers.authorization }
          : {}),
      },
      body: JSON.stringify(req.body ?? {}),
      signal: controller.signal,
      dispatcher: aiChatDispatcher,
    } as RequestInit);

    const text = await upstream.text();
    res.status(upstream.status);
    const contentType = upstream.headers.get('content-type');
    if (contentType) {
      res.setHeader('content-type', contentType);
    }
    return res.send(text);
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }
    console.error(`[proxyAiChat] ${targetPath} failed:`, error);
    return res.status(502).json({ message: 'Không thể kết nối tới máy chủ.' });
  }
}
