export default async function NewExpensePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <div className="p-4">
      <p className="text-gray-500">Tao Khoan Chi moi — Nhom: {id} — Coming soon</p>
    </div>
  )
}