export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  socketUrl: import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000',
  useMocks:
    String(import.meta.env.VITE_USE_MOCKS ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true',
  requestTimeout: Number(import.meta.env.VITE_REQUEST_TIMEOUT || 15000),
}

if (import.meta.env.PROD && env.useMocks) {
  console.warn('EventSphere is running a production build with mock mode enabled.')
}
