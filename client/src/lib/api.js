export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError(
      data?.error?.message ?? 'Something went wrong. Please try again.',
      response.status,
      data?.error?.details,
    );
  }
  return data;
}

const publicPath = (token) => `/public/${encodeURIComponent(token)}`;

export const api = {
  status: () => request('/status'),
  me: () => request('/auth/me'),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  listAvailability: (when, page) => request(`/availability?when=${when}&page=${page}`),
  listBookings: (when, page) => request(`/bookings?when=${when}&page=${page}`),
  listLinks: (page) => request(`/links?page=${page}`),
  saveAvailability: (body) => request('/availability', { method: 'POST', body }),
  createLink: () => request('/links', { method: 'POST' }),
  dates: (token, month) => request(`${publicPath(token)}/dates?month=${month}`),
  slots: (token, date) => request(`${publicPath(token)}/slots?date=${date}`),
  book: (token, body) => request(`${publicPath(token)}/bookings`, { method: 'POST', body }),
};
