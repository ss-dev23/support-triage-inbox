import { Navigate, Route, Routes } from "react-router-dom";
import { TicketDetailPage } from "../features/tickets/TicketDetailPage";
import { TicketsPage } from "../features/tickets/TicketsPage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/tickets" replace />} />
      <Route path="/tickets" element={<TicketsPage />} />
      <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
      <Route path="*" element={<Navigate to="/tickets" replace />} />
    </Routes>
  );
}
