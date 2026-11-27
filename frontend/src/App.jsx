import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import { CartBar, RequireStaff, StaffNav } from './components/ui.jsx';
import { useAuth } from './store/auth.jsx';
import Catalog from './pages/client/Catalog.jsx';
import Product from './pages/client/Product.jsx';
import Cart from './pages/client/Cart.jsx';
import OrderStatus from './pages/client/OrderStatus.jsx';
import NotFound from './pages/client/NotFound.jsx';
import Login from './pages/staff/Login.jsx';
import Orders from './pages/staff/Orders.jsx';
import OrderCard from './pages/staff/OrderCard.jsx';
import DayReport from './pages/staff/DayReport.jsx';
import Products from './pages/staff/Products.jsx';
import ProductForm from './pages/staff/ProductForm.jsx';
import Stock from './pages/staff/Stock.jsx';
import Categories from './pages/staff/Categories.jsx';
import { loadCategories } from './store/categories.js';

export default function App() {
  const { isStaff } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    loadCategories({ staff: isStaff });
  }, [isStaff]);

  const staffPage = (el) => <RequireStaff>{el}</RequireStaff>;

  return (
    <div className={isStaff && !pathname.startsWith('/order/') ? 'with-nav' : ''}>
      <Header />
      <Routes>
        <Route path="/" element={<Catalog />} />
        <Route path="/product/:art" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/order/:token" element={<OrderStatus />} />
        <Route path="/staff" element={<Login />} />
        <Route path="/staff/login" element={<Login />} />
        <Route path="/staff/orders" element={staffPage(<Orders />)} />
        <Route path="/staff/orders/:number" element={staffPage(<OrderCard />)} />
        <Route path="/staff/day" element={staffPage(<DayReport />)} />
        <Route path="/staff/products" element={staffPage(<Products />)} />
        <Route path="/staff/products/new" element={staffPage(<ProductForm />)} />
        <Route path="/staff/products/:art" element={staffPage(<ProductForm />)} />
        <Route path="/staff/stock" element={staffPage(<Stock />)} />
        <Route path="/staff/categories" element={staffPage(<Categories />)} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!pathname.startsWith('/staff') && <CartBar />}
      {!pathname.startsWith('/order/') && <StaffNav />}
    </div>
  );
}
