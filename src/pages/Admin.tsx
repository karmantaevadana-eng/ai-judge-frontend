import { useEffect, useState } from "react";
import type { AuditEvent, Role, User } from "../types";
import { fmtDate, useApp } from "../context";
import { api } from "../services/api";
import { Card } from "../components/ui";

export function UsersAdmin() {
  const { t, user, toast } = useApp();
  const [users, setUsers] = useState<User[]>([]);
  useEffect(() => {
    api.listUsers(user).then(setUsers);
  }, [user]);
  return (
    <div className="page">
      <h1>{t.navUsers}</h1>
      <Card>
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>{t.email}</th>
              <th>{t.role}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="mono">{u.id}</td>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    disabled={u.id === user.id}
                    onChange={async (e) => {
                      setUsers(await api.setRole(user, u.id, e.target.value as Role));
                      toast("Role updated and logged");
                    }}
                  >
                    <option value="citizen">{t.citizen}</option>
                    <option value="specialist">{t.specialist}</option>
                    <option value="admin">{t.admin}</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">Administrators manage accounts and roles but cannot open the content of citizens' cases (data minimisation).</p>
      </Card>
    </div>
  );
}

export function AuditLog() {
  const { t, user } = useApp();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filter, setFilter] = useState<"" | AuditEvent["outcome"]>("");
  useEffect(() => {
    api.listAudit(user).then(setEvents);
  }, [user]);
  const shown = filter ? events.filter((e) => e.outcome === filter) : events;
  return (
    <div className="page">
      <div className="row-between">
        <h1>{t.navAudit}</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="">All outcomes</option>
          <option value="success">success</option>
          <option value="warning">warning</option>
          <option value="denied">denied</option>
        </select>
      </div>
      <Card>
        <table className="table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.id}>
                <td>{fmtDate(e.at)}</td>
                <td>{e.actor}</td>
                <td className="mono">{e.action}</td>
                <td>{e.target}</td>
                <td>
                  <span className={`badge ${e.outcome === "success" ? "badge-ok" : e.outcome === "warning" ? "badge-warn" : "badge-err"}`}>{e.outcome}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">The log stores events only — document contents are never written to it.</p>
      </Card>
    </div>
  );
}
