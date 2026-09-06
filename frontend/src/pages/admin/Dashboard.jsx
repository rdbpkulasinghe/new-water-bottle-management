import { useEffect, useState } from "react";

import {
  getTodayProduction,
  getTodayProductionOut,
  getTodayDistribution,
} from "../../api/dashboardApi";

import TodayProduction from "../../components/dashboard/TodayProduction";
import TodayProductionOut from "../../components/dashboard/TodayProductionOut";
import TodayDistribution from "../../components/dashboard/TodayDistribution";
import ProductionOverview from "../../components/dashboard/ProductionOverview";
import RecentDistributionsTable from "../../components/dashboard/RecentDistributionsTable";

export default function AdminDashboard() {
  const [productions, setProductions] = useState([]);
  const [productionOuts, setProductionOuts] = useState([]);

  const [distribution, setDistribution] = useState({
    total_orders: 0,
    total_quantity: 0,
  });

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [productionRes, productionOutRes, distributionRes] =
        await Promise.all([
          getTodayProduction(),
          getTodayProductionOut(),
          getTodayDistribution(),
        ]);

      setProductions(productionRes.data || []);

      setProductionOuts(productionOutRes.data || []);

      setDistribution(
        distributionRes.data || {
          total_orders: 0,
          total_quantity: 0,
        },
      );
    } catch (err) {
      console.error("Admin Dashboard Error:", err);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="p-4 sm:p-5 lg:p-6 xl:p-8 space-y-5 lg:space-y-6">
        {/* ================================
            DASHBOARD HEADER
        ================================= */}

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Admin Dashboard
          </h1>
        </div>

        {/* ================================
            PRODUCTION OVERVIEW
        ================================= */}

        <section className="w-full">
          <ProductionOverview />
        </section>

        {/* ================================
            DISTRIBUTION + RECENT
        ================================= */}

        <section className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-6">
          {/* TODAY DISTRIBUTION */}

          <div className="xl:col-span-1">
            <TodayDistribution distribution={distribution} />
          </div>

          {/* RECENT DISTRIBUTIONS */}

          <div className="xl:col-span-2 min-w-0">
            <RecentDistributionsTable />
          </div>
        </section>

        {/* ================================
            TODAY'S PRODUCTION
        ================================= */}

        <section className="w-full min-w-0">
          <TodayProduction productions={productions} />
        </section>

        {/* ================================
            TODAY'S PRODUCTION OUT
        ================================= */}

        <section className="w-full min-w-0">
          <TodayProductionOut records={productionOuts} />
        </section>
      </div>
    </div>
  );
}
