import type { Metadata } from 'next'
import { GroupsWorkspaceClient } from '@/components/group/groups-workspace-client'

export const metadata: Metadata = {
  title: 'Nhóm của bạn — Sổ Chung',
}

export default function GroupsPage() {
  return <GroupsWorkspaceClient />
}
