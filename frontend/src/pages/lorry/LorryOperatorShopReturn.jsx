
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getMyLorryDistributions,
} from "../../api/lorryApi";
import ShopReturnForm from "../../components/damage/ShopReturnForm";

export default function LorryOperatorShopReturn() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDistributions = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));

      if (!user?.id) {
        setError("Operator user not found.");
        return;
      }

      setUserId(user.id);

      const response = await getMyLorryDistributions(user.id);
      setRecords(response.data || []);
    } catch (err) {
      console.error("Load Distributions Error:", err);
      setError("Failed to load distributions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDistributions();
  }, []);

  if (loading) {
    return <div className="p-6">Loading distributions...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-600">{error}</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Shop Return</h1>

        <button
          onClick={() => navigate("/lorry-operator/stock")}
          className="rounded bg-gray-500 px-4 py-2 text-white hover:bg-gray-600"
        >
          Back to Stock
        </button>
      </div>

      <ShopReturnForm
        records={records}
        userId={userId}
        onClose={() => navigate("/lorry-operator/stock")}
        reload={loadDistributions}
      />
    </div>
  );
}
