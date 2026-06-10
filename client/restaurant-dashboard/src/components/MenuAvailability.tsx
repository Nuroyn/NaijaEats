import type { MenuItem } from "../models/dashboard";

type MenuAvailabilityProps = {
  items: MenuItem[];
  onToggleItem: (itemId: string) => Promise<void> | void;
};

export function MenuAvailability({ items, onToggleItem }: MenuAvailabilityProps) {
  return (
    <section className="dashboard-panel" aria-labelledby="menu-heading">
      <div className="panel-heading">
        <div>
          <p>Menu control</p>
          <h2 id="menu-heading">Item availability</h2>
        </div>
        <span>{items.filter((item) => item.isAvailable).length} available</span>
      </div>

      <div className="menu-table">
        {items.map((item) => (
          <article key={item.id}>
            <div>
              <h3>{item.name}</h3>
              <p>
                {item.category} · {item.price} · {item.prepTime}
              </p>
            </div>
            <button
              className={item.isAvailable ? "toggle-on" : "toggle-off"}
              type="button"
              onClick={() => {
                void onToggleItem(item.id);
              }}
            >
              {item.isAvailable ? "Available" : "Unavailable"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
