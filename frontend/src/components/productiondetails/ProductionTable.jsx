export default function ProductionTable({ productions, handleDelete }) {
  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th>ID</th>
            <th>Date</th>
            <th>Shift</th>
            <th>Operator</th>
            <th>Remarks</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {productions.map((p) => (
            <tr key={p.prod_in_id} className="border-b">
              <td>{p.prod_in_id}</td>
              <td>{p.in_date?.split("T")[0]}</td>
              <td>{p.shift_name}</td>
              <td>{p.operator_name}</td>
              <td>{p.remarks}</td>

              <td>
                <button
                  onClick={() => handleDelete(p.prod_in_id)}
                  className="bg-red-500 text-white px-3 py-1 rounded"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
