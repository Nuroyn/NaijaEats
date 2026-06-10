import { FormEvent, useEffect, useState } from "react";

import {
  fetchStaffMembers,
  getRestaurantAuth,
  inviteStaffMember,
  removeStaffMember,
  type StaffMember,
  updateStaffMemberAccess,
} from "../services/auth";

const roleOptions = ["owner", "manager", "kitchen", "cashier"];
const permissionOptions = ["Full access", "Orders and menu", "Orders only", "Menu only", "Reports only"];

const emptyInviteForm = {
  name: "",
  email: "",
  role: "kitchen",
  access: "Orders only",
};

export function StaffPage() {
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [isInvitingStaff, setIsInvitingStaff] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [inviteForm, setInviteForm] = useState(emptyInviteForm);
  const [editingStaffId, setEditingStaffId] = useState("");
  const [accessForm, setAccessForm] = useState({
    role: "kitchen",
    access: "Orders only",
  });
  const auth = getRestaurantAuth();

  useEffect(() => {
    let isMounted = true;

    fetchStaffMembers()
      .then((response) => {
        if (isMounted) {
          setStaffMembers(response.staff);
        }
      })
      .catch((fetchError) => {
        if (isMounted) {
          setError(fetchError instanceof Error ? fetchError.message : "Unable to load staff.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function updateInviteField(key: keyof typeof inviteForm, value: string) {
    setInviteForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  function startEditingStaff(member: StaffMember) {
    setEditingStaffId(member.id);
    setAccessForm({
      role: member.role.toLowerCase(),
      access: member.access,
    });
    setMessage("");
    setError("");
  }

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      name: inviteForm.name.trim(),
      email: inviteForm.email.trim(),
      role: inviteForm.role.trim(),
      access: inviteForm.access.trim(),
    };

    if (!payload.name || !payload.email || !payload.role || !payload.access) {
      setMessage("");
      setError("Fill in name, email, role, and permissions.");
      return;
    }

    try {
      setError("");
      setMessage("Inviting staff member...");
      const response = await inviteStaffMember(payload);
      setStaffMembers((currentMembers) => [response.staffMember, ...currentMembers]);
      setInviteForm(emptyInviteForm);
      setIsInvitingStaff(false);
      setMessage(`Staff invited. Invite link: ${window.location.origin}${response.invitePath}`);
    } catch (inviteError) {
      setMessage("");
      setError(inviteError instanceof Error ? inviteError.message : "Unable to invite staff member.");
    }
  }

  async function handleAccessSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingStaffId) {
      return;
    }

    try {
      setError("");
      setMessage("Updating staff permissions...");
      const response = await updateStaffMemberAccess(editingStaffId, accessForm);
      setStaffMembers((currentMembers) =>
        currentMembers.map((member) => (member.id === response.staffMember.id ? response.staffMember : member)),
      );
      setEditingStaffId("");
      setMessage("Staff permissions updated.");
    } catch (updateError) {
      setMessage("");
      setError(updateError instanceof Error ? updateError.message : "Unable to update staff permissions.");
    }
  }

  async function handleRemoveStaff(member: StaffMember) {
    const confirmed = window.confirm(`Remove ${member.name} from this restaurant?`);

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setMessage(`Removing ${member.name}...`);
      await removeStaffMember(member.id);
      setStaffMembers((currentMembers) => currentMembers.filter((currentMember) => currentMember.id !== member.id));
      setMessage(`${member.name} has been removed.`);
    } catch (removeError) {
      setMessage("");
      setError(removeError instanceof Error ? removeError.message : "Unable to remove staff member.");
    }
  }

  return (
    <main className="dashboard-main">
      <div className="page-heading">
        <p>Team</p>
        <h1>Staff management</h1>
      </div>

      {message ? <p className="auth-message auth-success">{message}</p> : null}
      {error ? <p className="auth-message auth-error">{error}</p> : null}

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <p>Access</p>
            <h2>Restaurant team</h2>
          </div>
          <button type="button" onClick={() => setIsInvitingStaff(true)}>
            Invite staff
          </button>
        </div>

        {isInvitingStaff ? (
          <form className="staff-form" onSubmit={handleInviteSubmit}>
            <label htmlFor="staff-name">
              Full name
              <input
                id="staff-name"
                onChange={(event) => updateInviteField("name", event.target.value)}
                type="text"
                value={inviteForm.name}
              />
            </label>

            <label htmlFor="staff-email">
              Email
              <input
                id="staff-email"
                onChange={(event) => updateInviteField("email", event.target.value)}
                type="email"
                value={inviteForm.email}
              />
            </label>

            <label htmlFor="staff-role">
              Role
              <select
                id="staff-role"
                onChange={(event) => updateInviteField("role", event.target.value)}
                value={inviteForm.role}
              >
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="staff-access">
              Permissions
              <select
                id="staff-access"
                onChange={(event) => updateInviteField("access", event.target.value)}
                value={inviteForm.access}
              >
                {permissionOptions.map((permission) => (
                  <option key={permission}>{permission}</option>
                ))}
              </select>
            </label>

            <div className="settlement-form-actions">
              <button type="button" onClick={() => setIsInvitingStaff(false)}>
                Cancel
              </button>
              <button type="submit">Send invite</button>
            </div>
          </form>
        ) : null}

        <div className="staff-table">
          <article>
            <div>
              <h3>{auth?.user.fullName ?? "Restaurant owner"}</h3>
              <p>owner{auth?.user.email ? ` · ${auth.user.email}` : ""}</p>
            </div>
            <span>Full access</span>
          </article>

          {staffMembers.map((member) => (
            <article key={member.id}>
              <div>
                <h3>{member.name}</h3>
                <p>
                  {member.role}
                  {member.email ? ` · ${member.email}` : ""}
                </p>
              </div>
              <span>
                {member.access}
                {member.status === "invited" ? " · Invited" : ""}
              </span>
              <div className="staff-row-actions">
                <button type="button" onClick={() => startEditingStaff(member)}>
                  Edit
                </button>
                <button className="danger-outline-button" type="button" onClick={() => handleRemoveStaff(member)}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>

        {editingStaffId ? (
          <form className="staff-form" onSubmit={handleAccessSubmit}>
            <label htmlFor="staff-edit-role">
              Role
              <select
                id="staff-edit-role"
                onChange={(event) => setAccessForm((currentForm) => ({ ...currentForm, role: event.target.value }))}
                value={accessForm.role}
              >
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="staff-edit-access">
              Permissions
              <select
                id="staff-edit-access"
                onChange={(event) => setAccessForm((currentForm) => ({ ...currentForm, access: event.target.value }))}
                value={accessForm.access}
              >
                {permissionOptions.map((permission) => (
                  <option key={permission}>{permission}</option>
                ))}
              </select>
            </label>

            <div className="settlement-form-actions">
              <button type="button" onClick={() => setEditingStaffId("")}>
                Cancel
              </button>
              <button type="submit">Update permissions</button>
            </div>
          </form>
        ) : null}
      </section>
    </main>
  );
}
