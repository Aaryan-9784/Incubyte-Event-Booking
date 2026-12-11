import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from '../services/api/apiClient';

describe('resolveApiBaseUrl', () => {
  it('defaults to localhost /api when VITE_API_BASE_URL is undefined or empty', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('http://localhost:5000/api');
    expect(resolveApiBaseUrl('   ')).toBe('http://localhost:5000/api');
  });

  it('appends /api when omitted from the deployed backend origin', () => {
    expect(resolveApiBaseUrl('https://incubyte-event-booking.onrender.com')).toBe(
      'https://incubyte-event-booking.onrender.com/api',
    );
    expect(resolveApiBaseUrl('https://incubyte-event-booking.onrender.com/')).toBe(
      'https://incubyte-event-booking.onrender.com/api',
    );
  });

  it('preserves /api without duplicating when already configured', () => {
    expect(resolveApiBaseUrl('https://incubyte-event-booking.onrender.com/api')).toBe(
      'https://incubyte-event-booking.onrender.com/api',
    );
    expect(resolveApiBaseUrl('https://incubyte-event-booking.onrender.com/api/')).toBe(
      'https://incubyte-event-booking.onrender.com/api',
    );
  });
});
