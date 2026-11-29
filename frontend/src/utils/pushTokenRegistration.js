import { API_URL } from '../lib/api';

const MAX_ATTEMPTS = 3;
const RETRYABLE_STATUS_CODES = new Set([408, 425, 429]);

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function saveFcmToken(token, accessToken) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    let response;
    try {
      response = await fetch(`${API_URL}/api/push/register`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });
    } catch (error) {
      if (attempt === MAX_ATTEMPTS - 1) throw error;
      await wait(1000 * (attempt + 1));
      continue;
    }

    if (response.ok) {
      localStorage.setItem('cashhub_fcm_token', token);
      return;
    }

    const error = new Error(`FCM token registration failed (${response.status})`);
    const retryable = response.status >= 500 || RETRYABLE_STATUS_CODES.has(response.status);
    if (!retryable || attempt === MAX_ATTEMPTS - 1) throw error;
    await wait(1000 * (attempt + 1));
  }
}
