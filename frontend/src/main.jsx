import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import BookingForm from "./pages/BookingForm.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import "./styles.css";

function App() {
  return (
    <BrowserRouter>
      <nav className="navbar">
        <div className="brand">REVERSE</div>
        <div className="links">
          <NavLink to="/" end>
            New Booking
          </NavLink>
          <NavLink to="/dashboard">Operations Dashboard</NavLink>
        </div>
      </nav>
      <main className="container">
        <Routes>
          <Route path="/" element={<BookingForm />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
