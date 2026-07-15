import { useEffect, useState } from "react";

import {
  getTodayProduction,
  getTodayProductionOut,
} from "../../api/dashboardApi";

import TodayProduction from "../../components/dashboard/TodayProduction";
import TodayProductionOut from "../../components/dashboard/TodayProductionOut";

export default function AdminDashboard() {
  const [productions, setProductions] = useState([]);

  const [productionOuts, setProductionOuts] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [production, productionOut] = await Promise.all([
        getTodayProduction(),
        getTodayProductionOut(),
      ]);

      setProductions(production.data);

      setProductionOuts(productionOut.data);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="space-y-6">
      <TodayProduction productions={productions} />

      <TodayProductionOut records={productionOuts} />
    </div>
  );
}
