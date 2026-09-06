import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";

import {
  getTodayProduction,
  getTodayProductionOut,
  getTodayDistribution,
} from "../api/dashboardApi";

import TodayProduction from "../components/dashboard/TodayProduction";
import TodayProductionOut from "../components/dashboard/TodayProductionOut";
import TodayDistribution from "../components/dashboard/TodayDistribution";
import ProductionOverview from "../components/dashboard/ProductionOverview";
import RecentDistributionsTable from "../components/dashboard/RecentDistributionsTable";

export default function Dashboard() {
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
      console.error("Dashboard Error:", err);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-full w-full bg-gray-50 overflow-x-hidden">
        <div className="w-full min-w-0 p-3 sm:p-5 lg:p-6 xl:p-8 space-y-4 sm:space-y-5 lg:space-y-6">
          {/* ================================
              DASHBOARD HEADER
          ================================= */}

          <div className="w-full">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800">
              Dashboard
            </h1>

            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Overview of today's production and distribution
            </p>
          </div>

          {/* ================================
              PRODUCTION OVERVIEW
          ================================= */}

          <section className="w-full min-w-0">
            <ProductionOverview />
          </section>

          {/* ================================
              DISTRIBUTION + RECENT
          ================================= */}

          <section className="w-full min-w-0 grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            {/* TODAY DISTRIBUTION */}

            <div className="w-full min-w-0 xl:col-span-1">
              <TodayDistribution distribution={distribution} />
            </div>

            {/* RECENT DISTRIBUTIONS */}

            <div className="w-full min-w-0 xl:col-span-2">
              <RecentDistributionsTable />
            </div>
          </section>

          {/* ================================
              TODAY PRODUCTION
          ================================= */}

          <section className="w-full min-w-0">
            <TodayProduction productions={productions} />
          </section>

          {/* ================================
              TODAY PRODUCTION OUT
          ================================= */}

          <section className="w-full min-w-0">
            <TodayProductionOut records={productionOuts} />
          </section>
        </div>
      </div>
    </MainLayout>
  );
}
