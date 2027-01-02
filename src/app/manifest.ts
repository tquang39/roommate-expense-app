import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sổ Chung — Cùng chia sẻ, cùng thoải mái',
    short_name: 'Sổ Chung',
    description:
      'Ứng dụng chia tiền phòng trọ, rút gọn số lệnh chuyển khoản và hỗ trợ VietQR Napas247.',
    id: '/',
    scope: '/',
    start_url: '/groups',
    display: 'standalone',
    background_color: '#faf9f7',
    theme_color: '#059669',
    icons: [
      {
        src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'
      },
      {
        src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'
      },
      {
        src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'
      }
    ],
  }
}
