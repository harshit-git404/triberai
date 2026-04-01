import client from '@/services/api/client';

export const sendMessageToAI = async (message: string) => {
  const res = await client.post('/ai/converse', {
    message,
  });

  return res.data;
};
