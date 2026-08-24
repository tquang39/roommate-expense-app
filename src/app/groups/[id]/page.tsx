export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <div className="p-4">
      <p className="text-gray-500">Dashboard Nhom ID: {id} — Coming soon</p>
    </div>
  )
}