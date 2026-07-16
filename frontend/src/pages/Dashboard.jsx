import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";

import { getTodayProduction, getTodayProductionOut } from "../api/dashboardApi";

import TodayProduction from "../components/dashboard/TodayProduction";
import TodayProductionOut from "../components/dashboard/TodayProductionOut";

export default function AdminDashboard() {
  const [productions, setProductions] = useState([]);
  const [productionOuts, setProductionOuts] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [productionRes, productionOutRes] = await Promise.all([
        getTodayProduction(),
        getTodayProductionOut(),
      ]);

      setProductions(productionRes.data || []);
      setProductionOuts(productionOutRes.data || []);
    } catch (err) {
      console.log("Dashboard Error :", err);
    }
  };

  return (
    <MainLayout>
      <div className="p-6 space-y-6">
        <TodayProduction productions={productions} />

        <TodayProductionOut records={productionOuts} />
      </div>
    </MainLayout>
  );
}
