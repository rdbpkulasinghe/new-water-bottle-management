import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";

import {
  getTodayProduction,
  getTodayProductionOut,
  getTodayDistribution,
  getFinancialSummary,
  getSalesBySource,
} from "../api/dashboardApi";

import TodayProduction from "../components/dashboard/TodayProduction";
import TodayProductionOut from "../components/dashboard/TodayProductionOut";
import TodayDistribution from "../components/dashboard/TodayDistribution";
import ProductionOverview from "../components/dashboard/ProductionOverview";
import RecentDistributionsTable from "../components/dashboard/RecentDistributionsTable";
import FinancialSummary from "../components/dashboard/FinancialSummary.jsx";
import SalesBySource from "../components/dashboard/SalesBySource";
import CollectionReminders from "../components/dashboard/CollectionReminders";
import InventoryAlerts from "../components/dashboard/InventoryAlerts";

export default function Dashboard() {
  const [productions, setProductions] = useState([]);
  const [productionOuts, setProductionOuts] = useState([]);

  const [distribution, setDistribution] = useState({
    total_orders: 0,
    total_quantity: 0,
  });
  const [summary, setSummary] = useState({
    today_sales: 0,
    monthly_sales: 0,
    total_sales: 0,
    pending_amount: 0,
    today_collections: 0,
  });

  const [sales, setSales] = useState([]);

  useEffect(() => {
    console.log("DASHBOARD LOADED");
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [
        productionRes,
        productionOutRes,
        distributionRes,
        financialRes,
        salesRes,
      ] = await Promise.all([
        getTodayProduction(),
        getTodayProductionOut(),
        getTodayDistribution(),
        getFinancialSummary(),
        getSalesBySource(),
      ]);

      setProductions(productionRes.data || []);
      setProductionOuts(productionOutRes.data || []);

      setDistribution(
        distributionRes.data || {
          total_orders: 0,
          total_quantity: 0,
        },
      );

      setSummary(financialRes.data?.data || {});
      setSales(salesRes.data?.data || []);
      console.log("FINANCIAL DATA:", financialRes.data);
      console.log("SALES DATA:", salesRes.data);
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
            <section className="w-full min-w-0">
              <FinancialSummary summary={summary} />
            </section>

            <section className="w-full">
              <CollectionReminders />
            </section>

            <section className="w-full min-w-0">
              <SalesBySource sales={sales} />
            </section>

            <section className="w-full">
              <InventoryAlerts />
            </section>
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
