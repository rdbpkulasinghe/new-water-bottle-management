import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import Suppliers from "./pages/Suppliers";
import RawMaterials from "./pages/RawMaterials";
import ProductionIn from "./pages/ProductionIn";
import ProductionOut from "./pages/ProductionOut";
import FinishedGoods from "./pages/FinishedGoods";
import Distribution from "./pages/Distribution";
import Reports from "./pages/Reports";
import RawMaterialIn from "./pages/RawMaterialIn";
import RawMaterialStock from "./pages/RawMaterialStock";
import User from "./pages/User";
import Customer from "./pages/Customer";
import Damage from "./pages/Damage";

import Login from "./pages/auth/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import Products from "./pages/Products";
import Payment from "./pages/payment";
import Filling from "./pages/filling";
import LorryOperatorDashboard from "./pages/lorry/LorryOperatorDashboard";
import LorryStockManagement from "./components/lorry/LorryStockManagement";
import LorryOperatorLayout from "./pages/lorry/LorryOperatorLayout";
import LorryOperatorStock from "./pages/lorry/LorryOperatorStock";
import LorryOperatorDistribution from "./pages/lorry/LorryOperatorDistribution";
import LorryOperatorDistributions from "./pages/lorry/LorryOperatorDistributions";
import LorryOperatorEditDistribution from "./pages/lorry/LorryOperatorEditDistribution";
import LorryOperatorPayments from "./pages/lorry/LorryOperatorPayments";
import LorryOperatorShopReturn from "./pages/lorry/LorryOperatorShopReturn";
import LorryOperatorCustomer from "./pages/lorry/Customer";
// ADMIN
import AdminDashboard from "./pages/admin/Dashboard";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminRoute from "./routes/AdminRoute";
import AdRawMaterialStock from "./pages/admin/RawMaterialStock";
import AdFinishedGoods from "./pages/admin/FinishedGoods";
import AdProductionIn from "./pages/admin/ProductionIn";
import AdProductionOut from "./pages/admin/ProductionOut";
import AdminSuppliers from "./pages/admin/Suppliers";
import AdCustomer from "./pages/admin/Customer";
import AdRawMaterialIn from "./pages/admin/RawMaterialIn";
import AdDistribution from "./pages/admin/Distribution";
import AdRawMaterial from "./pages/admin/RawMaterial";
import AdUser from "./pages/admin/User";
import AdProducts from "./pages/admin/Products";
import AdPayments from "./pages/admin/payment";
import AdFilling from "./pages/admin/Filling";
import BatchNumberSettings from "./pages/admin/BatchNumberSettings";
import AdLorry from "./pages/admin/Lorry";

function HomeRoute() {
  const token = localStorage.getItem("token");
  const roleId = Number(localStorage.getItem("role_id"));

  if (!token) {
    return <Login />;
  }

  if (roleId === 1) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (roleId === 4) {
    return <Navigate to="/lorry-operator/dashboard" replace />;
  }

  return <Navigate to="/dashboard" replace />;
}

// LORRY OPERATOR ROUTE PROTECTION
function LorryOperatorRoute({ children }) {
  const token = localStorage.getItem("token");
  const roleId = Number(localStorage.getItem("role_id"));

  if (!token || roleId !== 4) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function OperatorRoute({ children }) {
  const token = localStorage.getItem("token");
  const roleId = Number(localStorage.getItem("role_id"));

  if (!token || roleId !== 2) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* LOGIN */}
        <Route path="/" element={<HomeRoute />} />

        {/* PROTECTED ROUTES */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/lorry-operator/dashboard"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorDashboard />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/stock"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorStock />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/shop-return"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorShopReturn />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/distribution"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorDistribution />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/distributions"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorDistributions />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/payments"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorPayments />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />
        <Route
          path="/lorry-operator/customer"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorCustomer />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />

        {/* ADMIN DASHBOARD */}
        <Route
          path="/admin/dashboard"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/settings/batch-number"
          element={
            <AdminRoute>
              <AdminLayout>
                <BatchNumberSettings />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/damage"
          element={
            <AdminRoute>
              <AdminLayout>
                <Damage />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/raw-material-stock"
          element={
            <ProtectedRoute>
              <AdRawMaterialStock />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/finished-goods"
          element={
            <ProtectedRoute>
              <AdFinishedGoods />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/filling"
          element={
            <ProtectedRoute>
              <AdFilling />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/production_In"
          element={
            <ProtectedRoute>
              <AdProductionIn />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/production_Out"
          element={
            <ProtectedRoute>
              <AdProductionOut />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/suppliers"
          element={
            <ProtectedRoute>
              <AdminSuppliers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customer"
          element={
            <ProtectedRoute>
              <AdCustomer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/lorries"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdLorry />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/lorries"
          element={
            <OperatorRoute>
              <MainLayout>
                <AdLorry />
              </MainLayout>
            </OperatorRoute>
          }
        />
        <Route
          path="/admin/raw-material-in"
          element={
            <ProtectedRoute>
              <AdRawMaterialIn />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distribution"
          element={
            <ProtectedRoute>
              <AdDistribution />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/raw-materials"
          element={
            <ProtectedRoute>
              <AdRawMaterial />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <AdUser />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <ProtectedRoute>
              <AdProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payments"
          element={
            <ProtectedRoute>
              <AdPayments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lorry-stock"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <LorryStockManagement />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/suppliers"
          element={
            <ProtectedRoute>
              <Suppliers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/raw-materials"
          element={
            <ProtectedRoute>
              <RawMaterials />
            </ProtectedRoute>
          }
        />

        <Route
          path="/production_In"
          element={
            <ProtectedRoute>
              <ProductionIn />
            </ProtectedRoute>
          }
        />

        <Route
          path="/production_Out"
          element={
            <ProtectedRoute>
              <ProductionOut />
            </ProtectedRoute>
          }
        />

        <Route
          path="/finished-goods"
          element={
            <ProtectedRoute>
              <FinishedGoods />
            </ProtectedRoute>
          }
        />

        <Route
          path="/distribution"
          element={
            <ProtectedRoute>
              <Distribution />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <User />
            </ProtectedRoute>
          }
        />

        <Route
          path="/raw-material-in"
          element={
            <ProtectedRoute>
              <RawMaterialIn />
            </ProtectedRoute>
          }
        />

        <Route
          path="/raw-material-stock"
          element={
            <ProtectedRoute>
              <RawMaterialStock />
            </ProtectedRoute>
          }
        />

        <Route
          path="/customer"
          element={
            <ProtectedRoute>
              <Customer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedRoute>
              <Products />
            </ProtectedRoute>
          }
        />
        <Route
          path="/damage"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Damage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute>
              <Payment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/filling"
          element={
            <ProtectedRoute>
              <Filling />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lorry-operator/distributions/edit/:id"
          element={
            <LorryOperatorRoute>
              <LorryOperatorLayout>
                <LorryOperatorEditDistribution />
              </LorryOperatorLayout>
            </LorryOperatorRoute>
          }
        />

        {/* fallback */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
