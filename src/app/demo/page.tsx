import type { Metadata } from 'next'
import { DemoSandboxClient } from '@/components/demo/demo-sandbox-client'

export const metadata: Metadata = {
  title: 'Nhóm mẫu | Sổ Chung',
  description:
    'Trải nghiệm chia tiền phòng trọ, rút gọn số lệnh chuyển khoản và tạo mã VietQR ngay trên trình duyệt.',
}

export default function DemoPage() {
  return <DemoSandboxClient />
}
