import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sổ Chung — Cùng chia sẻ, cùng thoải mái',
    short_name: 'Sổ Chung',
    description:
      'Ứng dụng chia tiền phòng trọ, rút gọn số lệnh chuyển khoản và hỗ trợ VietQR Napas247.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf9f7',
    theme_color: '#059669',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  }
}
