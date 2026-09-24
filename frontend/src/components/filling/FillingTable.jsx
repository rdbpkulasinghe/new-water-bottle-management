import { Edit, Trash2, Eye } from "lucide-react";

export default function FillingTable({
  fillings = [],
  onEdit,
  onDelete,
  onView,
  loading = false,
}) {
  if (loading) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white py-12 text-center">
        <p className="text-sm text-gray-500">Loading filling records...</p>
      </div>
    );
  }

  if (!fillings || fillings.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white py-12 text-center">
        <p className="text-sm text-gray-500">No filling records found</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">
              #
            </th>

            <th className="px-4 py-3 text-left font-semibold text-gray-700">
              Customer
            </th>

            <th className="px-4 py-3 text-left font-semibold text-gray-700">
              Bottle Size
            </th>

            <th className="px-4 py-3 text-center font-semibold text-gray-700">
              Quantity
            </th>

            <th className="px-4 py-3 text-left font-semibold text-gray-700">
              Filling Date
            </th>

            <th className="px-4 py-3 text-center font-semibold text-gray-700">
              Status
            </th>

            <th className="px-4 py-3 text-center font-semibold text-gray-700">
              Actions
            </th>
          </tr>
        </thead>

        <tbody>
          {fillings.map((filling, index) => {
            const status = String(
              filling.status || "PENDING"
            ).toUpperCase();

            return (
              <tr
                key={filling.filling_id}
                className="border-t border-gray-200 transition hover:bg-gray-50"
              >
                <td className="px-4 py-3 text-gray-600">
                  {index + 1}
                </td>

                <td className="px-4 py-3 font-medium text-gray-800">
                  {filling.customer_name || "-"}
                </td>

                <td className="px-4 py-3 text-gray-700">
                  {filling.size || "-"}
                </td>

                <td className="px-4 py-3 text-center font-medium">
                  {filling.quantity ?? 0}
                </td>

                <td className="px-4 py-3 text-gray-700">
                  {filling.filling_date
                    ? new Date(
                        filling.filling_date
                      ).toLocaleDateString()
                    : "-"}
                </td>

                {/* STATUS */}
                <td className="px-4 py-3 text-center">
                  <StatusBadge status={status} />
                </td>

                {/* ACTIONS */}
                <td className="px-4 py-3">
                  <div className="flex justify-center gap-1">
                    {/* VIEW */}
                    <button
                      type="button"
                      onClick={() => onView(filling)}
                      className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                      title="View"
                    >
                      <Eye size={17} />
                    </button>

                    {/* EDIT + DELETE ONLY FOR PENDING */}
                    {status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(filling)}
                          className="rounded-lg p-2 text-green-600 transition hover:bg-green-50"
                          title="Edit"
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(filling)}
                          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 size={17} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// =========================
// STATUS BADGE
// Same colors as ProductionTable
// =========================

function StatusBadge({ status }) {
  const normalizedStatus = String(status || "PENDING").toUpperCase();

  const statusColor = (status) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-500";

      case "IN_PROGRESS":
        return "bg-blue-500";

      case "COMPLETED":
        return "bg-green-600";

      case "CANCELLED":
        return "bg-red-500";

      default:
        return "bg-gray-400";
    }
  };

  return (
    <span
      className={`${statusColor(
        normalizedStatus
      )} text-white text-xs px-3 py-1 rounded`}
    >
      {normalizedStatus}
    </span>
  );
}