"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPenToSquare, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { api, ApiError } from "@/lib/api";

type Violation = {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  isActive: boolean;
  updatedAt: string;
};
type FineRule = {
  id: string;
  violationTypeId: string;
  violation: string;
  amount: number;
  effectiveFrom: string;
  status: string;
};
type Area = { id: string; name: string; code: string; isActive: boolean };
type Manager = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  area: string;
  areaId: string | null;
  temporaryPassword?: string;
};
type Audit = {
  id: string;
  actor: string;
  action: string;
  resourceType: string;
  createdAt: string;
};
type Overview = {
  metrics: { label: string; value: string; detail: string }[];
  recentAudit: Audit[];
};
type ModalState =
  | { kind: "violation"; item: Violation }
  | { kind: "fine"; item: FineRule }
  | { kind: "delete-manager"; item: Manager }
  | { kind: "edit-manager-area"; item: Manager }
  | null;
const tabs = [
  "Overview",
  "Violation types",
  "Fine schedules",
  "Area managers",
  "Audit trail",
] as const;
type Tab = (typeof tabs)[number];

export function AdminConsole() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Overview");
  const [overview, setOverview] = useState<Overview>();
  const [violations, setViolations] = useState<Violation[]>([]);
  const [rules, setRules] = useState<FineRule[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const reload = async () => {
    setLoading(true);
    try {
      const [o, v, f, m, a, l] = await Promise.all([
        api<Overview>("/admin/overview"),
        api<Violation[]>("/admin/violation-types"),
        api<FineRule[]>("/admin/fine-rules"),
        api<Manager[]>("/admin/area-managers"),
        api<Area[]>("/admin/areas"),
        api<Audit[]>("/admin/audit-logs"),
      ]);
      setOverview(o);
      setViolations(v);
      setRules(f);
      setManagers(m);
      setAreas(a);
      setAudit(l);
    } catch {
      router.replace("/staff/sign-in");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    reload();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const activeViolations = useMemo(
    () => violations.filter((item) => item.isActive),
    [violations],
  );
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  async function post(path: string, body: unknown, successMessage: string) {
    setError("");
    setNotice("");
    try {
      await api(path, { method: "POST", body: JSON.stringify(body) });
      setNotice(successMessage);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not save that change.",
      );
    }
  }
  async function deactivate(id: string) {
    setError("");
    try {
      await api(`/admin/violation-types/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: false }),
      });
      setNotice(
        "Violation type deactivated. Historic challans remain unchanged.",
      );
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update the violation type.",
      );
    }
  }
  async function patch(path: string, body: unknown, message: string) {
    setError("");
    setNotice("");
    try {
      await api(path, { method: "PATCH", body: JSON.stringify(body) });
      setNotice(message);
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not save that change.",
      );
    }
  }
  async function removeManager(id: string) {
    setError("");
    try {
      await api(`/admin/area-managers/${id}`, { method: "DELETE" });
      setNotice("Area manager account and active area assignments removed.");
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not remove that account.",
      );
    }
  }
  if (loading && !overview)
    return (
      <main className="admin-loading">
        <span className="admin-spinner" /> Loading administration workspace…
      </main>
    );
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/">
          <span>T</span>
          <b>TARS</b>
        </a>
        <div className="admin-user">
          <div className="admin-avatar">AR</div>
          <div>
            <strong>Ananya Rao</strong>
            <small>System administrator</small>
          </div>
        </div>
        <nav>
          {tabs.map((item) => (
            <button
              key={item}
              className={tab === item ? "admin-nav active" : "admin-nav"}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </nav>
        <button className="admin-logout" onClick={logout}>
          <span>↪</span> Log out
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-head">
          <div>
            <p className="admin-kicker">System administration</p>
            <h1>{tab}</h1>
            <p>
              Configure policy, access and jurisdiction with a complete audit
              trail.
            </p>
          </div>
          <div className="admin-live">
            <i /> Secure session
          </div>
        </header>
        {notice && <div className="admin-notice success">{notice}</div>}
        {error && <div className="admin-notice error">{error}</div>}
        {tab === "Overview" && (
          <OverviewPanel
            metrics={overview?.metrics ?? []}
            audit={overview?.recentAudit ?? []}
            setTab={setTab}
          />
        )}
        {tab === "Violation types" && (
          <ViolationsPanel
            violations={violations}
            onCreate={(value) =>
              post(
                "/admin/violation-types",
                value,
                "Violation type created and made available to officers.",
              )
            }
            onDeactivate={deactivate}
            onEdit={(item) => setModal({ kind: "violation", item })}
          />
        )}
        {tab === "Fine schedules" && (
          <FineRulesPanel
            rules={rules}
            violations={activeViolations}
            onCreate={(value) =>
              post(
                "/admin/fine-rules",
                value,
                "Future-dated fine schedule created. Existing challan amounts remain unchanged.",
              )
            }
            onEdit={(item) => setModal({ kind: "fine", item })}
            onDeactivate={(id) =>
              patch(
                `/admin/fine-rules/${id}`,
                { status: "inactive" },
                "Fine rule deactivated. Historic challans remain unchanged.",
              )
            }
          />
        )}
        {tab === "Area managers" && (
          <ManagersPanel
            managers={managers}
            areas={areas}
            onCreate={(value) =>
              post(
                "/admin/area-managers",
                value,
                "Area manager account created with a temporary password.",
              )
            }
            onAssign={(value) =>
              post(
                "/admin/area-manager-assignments",
                value,
                "Area assignment saved and applied immediately.",
              )
            }
            onEditArea={(item) => setModal({ kind: "edit-manager-area", item })}
            onDelete={(item) => setModal({ kind: "delete-manager", item })}
          />
        )}
        {tab === "Audit trail" && <AuditPanel audit={audit} />}
      </main>
      {modal?.kind === "violation" && (
        <EditViolationModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSave={(value) =>
            patch(
              `/admin/violation-types/${modal.item.id}`,
              value,
              "Violation type updated and recorded in the audit trail.",
            )
          }
        />
      )}
      {modal?.kind === "fine" && (
        <EditFineModal
          item={modal.item}
          violations={activeViolations}
          onClose={() => setModal(null)}
          onSave={(value) =>
            patch(
              `/admin/fine-rules/${modal.item.id}`,
              value,
              "Fine schedule updated and recorded in the audit trail.",
            )
          }
        />
      )}
      {modal?.kind === "delete-manager" && (
        <ConfirmDeleteModal
          item={modal.item}
          onClose={() => setModal(null)}
          onConfirm={() => removeManager(modal.item.id)}
        />
      )}
      {modal?.kind === "edit-manager-area" && (
        <EditManagerAreaModal
          item={modal.item}
          areas={areas}
          onClose={() => setModal(null)}
          onSave={async (value) => {
            await post(
              "/admin/area-manager-assignments",
              value,
              "Area assignment updated and applied immediately.",
            );
            setModal(null);
          }}
        />
      )}
    </div>
  );
}

function OverviewPanel({
  metrics,
  audit,
  setTab,
}: {
  metrics: Overview["metrics"];
  audit: Audit[];
  setTab: (tab: Tab) => void;
}) {
  return (
    <>
      <section className="admin-metrics">
        {metrics.map((metric) => (
          <article key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.detail}</small>
          </article>
        ))}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <p className="admin-kicker">Administration tools</p>
            <h2>Safely manage system policy</h2>
          </div>
        </div>
        <div className="admin-action-grid">
          {[
            [
              "Violation types",
              "Create, update and deactivate traffic violations.",
            ],
            [
              "Fine schedules",
              "Set effective-dated fine rules without rewriting history.",
            ],
            [
              "Area managers",
              "Provision managers and assign their jurisdiction.",
            ],
          ].map(([name, detail]) => (
            <button key={name} onClick={() => setTab(name as Tab)}>
              <span>↗</span>
              <strong>{name}</strong>
              <p>{detail}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <p className="admin-kicker">Recent activity</p>
            <h2>Audit timeline</h2>
          </div>
          <button
            className="admin-text-link"
            onClick={() => setTab("Audit trail")}
          >
            View all
          </button>
        </div>
        {audit.length ? (
          <AuditList audit={audit} />
        ) : (
          <p className="admin-empty">
            Configuration changes will appear here with their actor and
            timestamp.
          </p>
        )}
      </section>
    </>
  );
}
function ViolationsPanel({
  violations,
  onCreate,
  onDeactivate,
  onEdit,
}: {
  violations: Violation[];
  onCreate: (value: Omit<Violation, "id" | "isActive" | "updatedAt">) => void;
  onDeactivate: (id: string) => void;
  onEdit: (item: Violation) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section className="admin-toolbar">
        <div>
          <h2>Traffic violation catalogue</h2>
          <p>
            Active types are available when police officers issue an e-challan.
          </p>
        </div>
        <button className="admin-primary" onClick={() => setOpen(!open)}>
          + Add violation type
        </button>
      </section>
      {open && (
        <ViolationForm
          onSubmit={(value) => {
            onCreate(value);
            setOpen(false);
          }}
        />
      )}
      <section className="admin-panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Violation</th>
              <th>Code</th>
              <th>Category</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {violations.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </td>
                <td>
                  <code>{item.code}</code>
                </td>
                <td>{item.category}</td>
                <td>
                  <span
                    className={
                      item.isActive ? "status active" : "status inactive"
                    }
                  >
                    {item.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      className="admin-row-action"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    {item.isActive && (
                      <button
                        className="admin-row-action danger"
                        onClick={() => onDeactivate(item.id)}
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
function FineRulesPanel({
  rules,
  violations,
  onCreate,
  onEdit,
  onDeactivate,
}: {
  rules: FineRule[];
  violations: Violation[];
  onCreate: (value: {
    violationTypeId: string;
    amount: number;
    effectiveFrom: string;
  }) => void;
  onEdit: (item: FineRule) => void;
  onDeactivate: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section className="admin-toolbar">
        <div>
          <h2>Effective-dated fine schedules</h2>
          <p>
            A fine rule affects only challans issued from its effective date
            onward.
          </p>
        </div>
        <button className="admin-primary" onClick={() => setOpen(!open)}>
          + New fine rule
        </button>
      </section>
      {open && (
        <FineRuleForm
          violations={violations}
          onSubmit={(value) => {
            onCreate(value);
            setOpen(false);
          }}
        />
      )}
      <section className="admin-panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Violation</th>
              <th>Fine amount</th>
              <th>Effective from</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td>
                  <strong>{rule.violation}</strong>
                </td>
                <td className="money">
                  ₹{rule.amount.toLocaleString("en-IN")}
                </td>
                <td>
                  {new Date(
                    `${rule.effectiveFrom}T00:00:00`,
                  ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td>
                  <span
                    className={
                      rule.status === "active"
                        ? "status active"
                        : "status inactive"
                    }
                  >
                    {rule.status}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      className="admin-row-action"
                      onClick={() => onEdit(rule)}
                    >
                      Edit
                    </button>
                    {rule.status === "active" && (
                      <button
                        className="admin-row-action danger"
                        onClick={() => onDeactivate(rule.id)}
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
function ManagersPanel({
  managers,
  areas,
  onCreate,
  onAssign,
  onEditArea,
  onDelete,
}: {
  managers: Manager[];
  areas: Area[];
  onCreate: (value: { name: string; email: string }) => void;
  onAssign: (value: {
    managerId: string;
    areaId: string;
    activeFrom: string;
  }) => void;
  onEditArea: (item: Manager) => void;
  onDelete: (item: Manager) => void;
}) {
  const [mode, setMode] = useState<"create" | "assign" | null>(null);
  return (
    <>
      <section className="admin-toolbar">
        <div>
          <h2>Area manager accounts</h2>
          <p>
            Provision credentials and immediately assign each manager to an
            active jurisdiction.
          </p>
        </div>
        <div className="toolbar-buttons">
          <button
            className="admin-secondary"
            onClick={() => setMode(mode === "assign" ? null : "assign")}
          >
            Assign area
          </button>
          <button
            className="admin-primary"
            onClick={() => setMode(mode === "create" ? null : "create")}
          >
            + Create manager
          </button>
        </div>
      </section>
      {mode === "create" && (
        <ManagerForm
          onSubmit={(value) => {
            onCreate(value);
            setMode(null);
          }}
        />
      )}
      {mode === "assign" && (
        <AssignmentForm
          managers={managers}
          areas={areas}
          onSubmit={(value) => {
            onAssign(value);
            setMode(null);
          }}
        />
      )}
      <section className="manager-grid">
        {managers.map((manager) => (
          <article key={manager.id}>
            <div className="manager-card-actions">
              <button
                className="manager-edit"
                aria-label={`Edit ${manager.name} area`}
                onClick={() => onEditArea(manager)}
              >
                <FontAwesomeIcon icon={faPenToSquare} />
              </button>
              <button
                className="manager-delete"
                aria-label={`Remove ${manager.name}`}
                onClick={() => onDelete(manager)}
              >
                <FontAwesomeIcon icon={faTrashCan} />
              </button>
            </div>
            <div className="manager-avatar">
              {manager.name
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </div>
            <h3>{manager.name}</h3>
            <p>{manager.email}</p>
            <div className="manager-area">
              <small>Assigned area</small>
              <strong>{manager.area}</strong>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
function AuditPanel({ audit }: { audit: Audit[] }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <p className="admin-kicker">Immutable activity</p>
          <h2>Administration audit trail</h2>
        </div>
      </div>
      {audit.length ? (
        <AuditList audit={audit} />
      ) : (
        <p className="admin-empty">
          No changes have been recorded in this session yet.
        </p>
      )}
    </section>
  );
}
function AuditList({ audit }: { audit: Audit[] }) {
  return (
    <div className="audit-list">
      {audit.map((event) => (
        <article key={event.id}>
          <span className="audit-dot" />
          <div>
            <strong>{event.action.replaceAll("_", " ")}</strong>
            <p>
              {event.actor} · {event.resourceType.replaceAll("_", " ")}
            </p>
          </div>
          <time>
            {new Date(event.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </article>
      ))}
    </div>
  );
}
function ModalFrame({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function EditViolationModal({
  item,
  onClose,
  onSave,
}: {
  item: Violation;
  onClose: () => void;
  onSave: (value: {
    code: string;
    name: string;
    category: string;
    description: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      code: String(form.get("code")),
      name: String(form.get("name")),
      category: String(form.get("category")),
      description: String(form.get("description")),
    });
  };
  return (
    <ModalFrame title="Edit violation type" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <label>
          Violation name
          <input name="name" defaultValue={item.name} required />
        </label>
        <label>
          Unique code
          <input name="code" defaultValue={item.code} required />
        </label>
        <label>
          Category
          <input name="category" defaultValue={item.category} required />
        </label>
        <label>
          Description
          <input name="description" defaultValue={item.description} required />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save changes</button>
        </div>
      </form>
    </ModalFrame>
  );
}
function EditFineModal({
  item,
  violations,
  onClose,
  onSave,
}: {
  item: FineRule;
  violations: Violation[];
  onClose: () => void;
  onSave: (value: {
    violationTypeId: string;
    amount: number;
    effectiveFrom: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      violationTypeId: String(form.get("violationTypeId")),
      amount: Number(form.get("amount")),
      effectiveFrom: String(form.get("effectiveFrom")),
    });
  };
  return (
    <ModalFrame title="Edit fine schedule" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <label>
          Violation type
          <select name="violationTypeId" defaultValue={item.violationTypeId}>
            {violations.map((violation) => (
              <option key={violation.id} value={violation.id}>
                {violation.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fine amount (INR)
          <input
            name="amount"
            type="number"
            min="1"
            defaultValue={item.amount}
            required
          />
        </label>
        <label>
          Effective from
          <input
            name="effectiveFrom"
            type="date"
            defaultValue={item.effectiveFrom}
            required
          />
        </label>
        <p className="form-hint">
          Saved changes apply to future challans. Historic fine snapshots are
          preserved.
        </p>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save changes</button>
        </div>
      </form>
    </ModalFrame>
  );
}
function ConfirmDeleteModal({
  item,
  onClose,
  onConfirm,
}: {
  item: Manager;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalFrame title="Remove area manager" onClose={onClose}>
      <div className="confirm-content">
        <p>
          Remove <strong>{item.name}</strong> and their active area assignment?
          This account will no longer be able to sign in.
        </p>
        <div className="modal-actions">
          <button className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-danger" onClick={onConfirm}>
            Remove account
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
function EditManagerAreaModal({
  item,
  areas,
  onClose,
  onSave,
}: {
  item: Manager;
  areas: Area[];
  onClose: () => void;
  onSave: (value: { managerId: string; areaId: string; activeFrom: string }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      managerId: item.id,
      areaId: String(form.get("areaId")),
      activeFrom: String(form.get("activeFrom")),
    });
  };
  return (
    <ModalFrame title="Edit assigned area" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <p className="form-hint">
          Updating <strong>{item.name}</strong>. Only the area assignment can be changed here.
        </p>
        <label>
          Assigned area
          <select name="areaId" defaultValue={item.areaId ?? ""} required>
            <option value="" disabled>Select an area</option>
            {areas.filter((area) => area.isActive).map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
          </select>
        </label>
        <label>
          Active from
          <input name="activeFrom" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>Cancel</button>
          <button className="admin-primary">Save assignment</button>
        </div>
      </form>
    </ModalFrame>
  );
}
function ViolationForm({
  onSubmit,
}: {
  onSubmit: (value: {
    code: string;
    name: string;
    category: string;
    description: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      code: String(form.get("code")),
      name: String(form.get("name")),
      category: String(form.get("category")),
      description: String(form.get("description")),
    });
  };
  return (
    <form className="admin-form" onSubmit={submit}>
      <label>
        Violation name
        <input
          name="name"
          required
          placeholder="e.g. Parking in a no-parking zone"
        />
      </label>
      <label>
        Unique code
        <input name="code" required placeholder="PARK-NP" />
      </label>
      <label>
        Category
        <input name="category" required placeholder="Road safety" />
      </label>
      <label className="wide">
        Description
        <input
          name="description"
          required
          placeholder="A clear explanation officers will see."
        />
      </label>
      <button className="admin-primary">Save violation type</button>
    </form>
  );
}
function FineRuleForm({
  violations,
  onSubmit,
}: {
  violations: Violation[];
  onSubmit: (value: {
    violationTypeId: string;
    amount: number;
    effectiveFrom: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      violationTypeId: String(form.get("violationTypeId")),
      amount: Number(form.get("amount")),
      effectiveFrom: String(form.get("effectiveFrom")),
    });
  };
  return (
    <form className="admin-form compact" onSubmit={submit}>
      <label>
        Violation type
        <select name="violationTypeId" required>
          {violations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Fine amount (INR)
        <input name="amount" type="number" min="1" required />
      </label>
      <label>
        Effective from
        <input name="effectiveFrom" type="date" required />
      </label>
      <button className="admin-primary">Create fine rule</button>
    </form>
  );
}
function ManagerForm({
  onSubmit,
}: {
  onSubmit: (value: { name: string; email: string }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      name: String(form.get("name")),
      email: String(form.get("email")),
    });
  };
  return (
    <form className="admin-form compact" onSubmit={submit}>
      <label>
        Full name
        <input name="name" required placeholder="Manager name" />
      </label>
      <label>
        Work email
        <input
          name="email"
          type="email"
          required
          placeholder="manager@tars.local"
        />
      </label>
      <p className="form-hint">
        The temporary password is <strong>Tars@2026</strong>; ask the manager to
        change it after first access.
      </p>
      <button className="admin-primary">Create account</button>
    </form>
  );
}
function AssignmentForm({
  managers,
  areas,
  onSubmit,
}: {
  managers: Manager[];
  areas: Area[];
  onSubmit: (value: {
    managerId: string;
    areaId: string;
    activeFrom: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      managerId: String(form.get("managerId")),
      areaId: String(form.get("areaId")),
      activeFrom: String(form.get("activeFrom")),
    });
  };
  return (
    <form className="admin-form compact" onSubmit={submit}>
      <label>
        Area manager
        <select name="managerId">
          {managers.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Assigned area
        <select name="areaId">
          {areas
            .filter((item) => item.isActive)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Active from
        <input
          name="activeFrom"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
      </label>
      <button className="admin-primary">Save assignment</button>
    </form>
  );
}
