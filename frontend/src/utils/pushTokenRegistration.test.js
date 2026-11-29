import { saveFcmToken } from './pushTokenRegistration';

describe('saveFcmToken', () => {
  const originalFetch = global.fetch;
  const originalSetTimeout = global.setTimeout;

  beforeEach(() => {
    localStorage.removeItem('cashhub_fcm_token');
    global.setTimeout = (callback) => {
      callback();
      return 0;
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    global.setTimeout = originalSetTimeout;
  });

  it('retries transient server failures and saves the token after success', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, status: 200 });

    await saveFcmToken('fcm-token', 'access-token');

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem('cashhub_fcm_token')).toBe('fcm-token');
  });

  it('does not retry authentication failures', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });

    await expect(saveFcmToken('fcm-token', 'expired-token'))
      .rejects.toThrow('FCM token registration failed (401)');

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('cashhub_fcm_token')).toBeNull();
  });
});
