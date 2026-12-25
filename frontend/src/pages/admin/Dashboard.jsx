
import { useEffect, useState } from "react";

import {
  getTodayProduction,
  getTodayProductionOut,
  getTodayDistribution,
  getFinancialSummary,
  getSalesBySource,
} from "../../api/dashboardApi";

import InventoryAlerts from "../../components/dashboard/InventoryAlerts";
import CollectionReminders from "../../components/dashboard/CollectionReminders";
import FinancialSummary from "../../components/dashboard/FinancialSummary";
import SalesBySource from "../../components/dashboard/SalesBySource";
import TodayProduction from "../../components/dashboard/TodayProduction";
import TodayProductionOut from "../../components/dashboard/TodayProductionOut";
import TodayDistribution from "../../components/dashboard/TodayDistribution";
import ProductionOverview from "../../components/dashboard/ProductionOverview";
import RecentDistributionsTable from "../../components/dashboard/RecentDistributionsTable";

export default function AdminDashboard() {
  const [productions, setProductions] = useState([]);
  const [productionOuts, setProductionOuts] = useState([]);
  const [summary, setSummary] = useState({});
  const [sales, setSales] = useState([]);

  const [distribution, setDistribution] = useState({
    total_orders: 0,
    total_quantity: 0,
  });

  useEffect(() => {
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
        }
      );

      setSummary(financialRes.data?.data || {});
      setSales(salesRes.data?.data || []);
    } catch (err) {
      console.error("Admin Dashboard Error:", err);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="p-4 sm:p-5 lg:p-6 xl:p-8 space-y-5 lg:space-y-6">

        {/* DASHBOARD HEADER */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Admin Dashboard
          </h1>

          <section className="w-full">
            <FinancialSummary summary={summary} />
          </section>

          <section className="w-full">
            <CollectionReminders />
          </section>

           <section className="w-full">
            <SalesBySource sales={sales} />
          </section>

          <section className="w-full">
            <InventoryAlerts />
          </section>
 
        </div>

        {/* PRODUCTION OVERVIEW */}
        <section className="w-full">
          <ProductionOverview />
        </section>

        {/* DISTRIBUTION + RECENT */}
        <section className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-6">
          <div className="xl:col-span-1">
            <TodayDistribution distribution={distribution} />
          </div>

          <div className="xl:col-span-2 min-w-0">
            <RecentDistributionsTable />
          </div>
        </section>

        {/* TODAY'S PRODUCTION */}
        <section className="w-full min-w-0">
          <TodayProduction productions={productions} />
        </section>

        {/* TODAY'S PRODUCTION OUT */}
        <section className="w-full min-w-0">
          <TodayProductionOut records={productionOuts} />
        </section>

      </div>
    </div>
  );
}
