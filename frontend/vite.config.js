import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy: front-end gọi /api/... và /uploads/... như cùng một website,
// Vite chuyển tiếp sang backend ở cổng 5000 => không cần cấu hình CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
