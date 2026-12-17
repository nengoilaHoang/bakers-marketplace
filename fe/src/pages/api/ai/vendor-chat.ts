import type { NextApiRequest, NextApiResponse } from 'next';
import { proxyAiChat } from '@/lib/proxyAiChat';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  return proxyAiChat(req, res, '/ai/vendor-chat');
}
