import { BrowserRouter, Routes, Route } from "react-router-dom";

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
import User from "./pages/user";
import Customer from "./pages/Customer";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/raw-materials" element={<RawMaterials />} />
        <Route path="/production_In" element={<ProductionIn />} />
        <Route path="/production_Out" element={<ProductionOut />} />
        <Route path="/finished-goods" element={<FinishedGoods />} />
        <Route path="/distribution" element={<Distribution />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/users" element={<User />} />
        <Route path="/raw-material-in" element={<RawMaterialIn />} />
        <Route path="/raw-material-stock" element={<RawMaterialStock />} />
        <Route path="/customer" element={<Customer />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
