import MainLayout from "../layouts/MainLayout";

export default function Dashboard() {
  return (
    <MainLayout>
      <div>
        <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Raw Materials</h2>

            <p className="text-3xl font-bold mt-2">120</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Production</h2>

            <p className="text-3xl font-bold mt-2">450</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Finished Goods</h2>

            <p className="text-3xl font-bold mt-2">300</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Distribution</h2>

            <p className="text-3xl font-bold mt-2">150</p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
