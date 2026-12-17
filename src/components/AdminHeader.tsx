import { ROUTES } from "../config/routes";
function AdminHeader({ handleLogout }: { handleLogout: () => void }) {
  return (
    <header className="dashboard-header">
      <button
        type="button"
        className="logout-button"
        onClick={() => {
          window.location.href = ROUTES.home;
        }}>
        home
      </button>
      <div>
        <h1>Business Card Admin</h1>
        <p>Manage your business information</p>
      </div>

      <button type="button" className="logout-button" onClick={handleLogout}>
        Logout
      </button>
    </header>
  );
}

export default AdminHeader;
