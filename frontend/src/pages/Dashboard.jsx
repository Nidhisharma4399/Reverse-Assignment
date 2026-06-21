import React, { useEffect, useState, useCallback } from "react";
import {
  getDashboard,
  getBookings,
  updateStatus,
  assignBooking,
} from "../api/client.js";

const STATUSES = ["Pending", "Assigned", "Collected", "Cancelled"];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [highPriorityOnly, setHighPriorityOnly] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [agentName, setAgentName] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  const loadSummary = useCallback(async () => {
    const res = await getDashboard();
    setSummary(res.data);
  }, []);

  const loadBookings = useCallback(async () => {
    const params = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (highPriorityOnly) params.high_priority = true;
    const res = await getBookings(params);
    setBookings(res.data);
  }, [search, statusFilter, highPriorityOnly]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const refreshAll = () => {
    loadSummary();
    loadBookings();
  };

  const handleStatusChange = async (id, newStatus) => {
    await updateStatus(id, newStatus);
    refreshAll();
  };

  const openAssign = (booking) => {
    setAssignTarget(booking);
    setAgentName(booking.agent_name || "");
    setVehicleId(booking.vehicle_id || "");
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    await assignBooking(assignTarget.id, agentName, vehicleId);
    setAssignTarget(null);
    refreshAll();
  };

  return (
    <div>
      <h1>Operations Dashboard</h1>

      {summary && (
        <div className="metrics">
          <Metric label="Total Bookings" value={summary.totalBookings} />
          <Metric label="Pending" value={summary.pending} />
          <Metric label="Assigned" value={summary.assigned} />
          <Metric label="Completed" value={summary.collected} />
          <Metric label="High Priority" value={summary.highPriority} highlight />
          <Metric
            label="Avg Packages / Booking"
            value={summary.averagePackagesPerBooking}
          />
        </div>
      )}

      <div className="filters">
        <input
          placeholder="Search by name, phone, email, address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={highPriorityOnly}
            onChange={(e) => setHighPriorityOnly(e.target.checked)}
          />
          High Priority Only
        </label>
      </div>

      <table className="booking-table">
        <thead>
          <tr>
            <th>Booking ID</th>
            <th>Customer</th>
            <th>Type</th>
            <th>Packages</th>
            <th>Date</th>
            <th>Status</th>
            <th>Agent</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} className={b.is_high_priority ? "high-priority" : ""}>
              <td title={b.id}>{b.id.slice(0, 8)}</td>
              <td>{b.customer_name}</td>
              <td>{b.collection_type}</td>
              <td>
                {b.estimated_package_count}
                {b.is_high_priority && <span className="badge">HIGH</span>}
              </td>
              <td>{new Date(b.preferred_collection_date).toLocaleDateString()}</td>
              <td>
                <select
                  value={b.status}
                  onChange={(e) => handleStatusChange(b.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
              <td>{b.agent_name || "-"}</td>
              <td>
                <button onClick={() => openAssign(b)}>Assign</button>
              </td>
            </tr>
          ))}
          {bookings.length === 0 && (
            <tr>
              <td colSpan="8" style={{ textAlign: "center" }}>
                No bookings found.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {assignTarget && (
        <div className="modal-backdrop" onClick={() => setAssignTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Assign Booking</h3>
            <form onSubmit={submitAssign}>
              <label>
                Agent Name
                <input
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  required
                />
              </label>
              <label>
                Vehicle ID
                <input
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  required
                />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setAssignTarget(null)}>
                  Cancel
                </button>
                <button type="submit">Save Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, highlight }) {
  return (
    <div className={`metric-card ${highlight ? "highlight" : ""}`}>
      <div className="metric-value">{value}</div>
      <div className="metric-label">{label}</div>
    </div>
  );
}
