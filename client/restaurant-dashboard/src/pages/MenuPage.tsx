import { type DragEvent, type FormEvent, useMemo, useState } from "react";

import { MenuAvailability } from "../components/MenuAvailability";
import type { MenuCategory, MenuItem } from "../models/dashboard";

type MenuPageProps = {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  onAddCategory: (name: string) => Promise<void> | void;
  onAddItem: (item: Omit<MenuItem, "id" | "imageUrl" | "sortOrder">) => Promise<void> | void;
  onDeleteCategory: (categoryId: string) => Promise<void> | void;
  onDeleteItem: (itemId: string) => Promise<void> | void;
  onReorderItems: (itemIds: string[]) => Promise<void> | void;
  onToggleItem: (itemId: string) => Promise<void> | void;
  onUpdateItem: (item: MenuItem) => Promise<void> | void;
  onUploadPhoto: (itemId: string, file: File) => Promise<void> | void;
};

type MealForm = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: string;
  discountPrice: string;
  prepTime: string;
  isPopular: boolean;
  stockLimit: string;
  isAvailable: boolean;
  imageUrl: string;
  sortOrder: number;
};

const defaultCategories = ["Rice", "Soup", "Swallow", "Grills", "Sides", "Drinks"];
const apiAssetOrigin = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api").replace(/\/api\/?$/, "");

const emptyForm: MealForm = {
  id: "",
  name: "",
  category: "Rice",
  description: "",
  price: "",
  discountPrice: "",
  prepTime: "",
  isPopular: false,
  stockLimit: "",
  isAvailable: true,
  imageUrl: "",
  sortOrder: 0,
};

function getMealPhotoUrl(imageUrl: string) {
  if (!imageUrl) {
    return "";
  }

  return imageUrl.startsWith("http") ? imageUrl : `${apiAssetOrigin}${imageUrl}`;
}

export function MenuPage({
  categories,
  menuItems,
  onAddCategory,
  onAddItem,
  onDeleteCategory,
  onDeleteItem,
  onReorderItems,
  onToggleItem,
  onUpdateItem,
  onUploadPhoto,
}: MenuPageProps) {
  const [form, setForm] = useState<MealForm>(emptyForm);
  const [categoryName, setCategoryName] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [draggedItemId, setDraggedItemId] = useState("");
  const isEditing = Boolean(form.id);

  const categoryOptions = useMemo(() => {
    const categoryNames = [...defaultCategories, ...categories.map((category) => category.name), ...menuItems.map((item) => item.category)];
    return [...new Set(categoryNames.filter(Boolean))];
  }, [categories, menuItems]);

  function updateField<Key extends keyof MealForm>(key: Key, value: MealForm[Key]) {
    setForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  function handleEditItem(item: MenuItem) {
    setForm(item);
    setFormMessage(`Editing ${item.name}`);
  }

  function handleResetForm() {
    setForm(emptyForm);
    setFormMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const meal = {
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      price: form.price.trim(),
      discountPrice: form.discountPrice.trim(),
      prepTime: form.prepTime.trim(),
      isPopular: form.isPopular,
      stockLimit: form.stockLimit.trim(),
      isAvailable: form.isAvailable,
    };

    if (!meal.name || !meal.category || !meal.description || !meal.price || !meal.prepTime) {
      setFormMessage("Fill in meal name, category, description, price, and prep time.");
      return;
    }

    try {
      setFormMessage(isEditing ? `Saving ${meal.name}...` : `Adding ${meal.name}...`);

      if (isEditing) {
        await onUpdateItem({
          ...meal,
          id: form.id,
          imageUrl: form.imageUrl,
          sortOrder: form.sortOrder,
        });
        setFormMessage(`${meal.name} saved successfully.`);
      } else {
        await onAddItem(meal);
        setFormMessage(`${meal.name} saved successfully.`);
      }

      setForm(emptyForm);
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : "Unable to save menu item.");
    }
  }

  async function handlePhotoUpload(itemId: string, file: File | null) {
    if (!file) {
      return;
    }

    try {
      setFormMessage("Uploading meal photo...");
      await onUploadPhoto(itemId, file);
      setFormMessage("Meal photo uploaded.");
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : "Unable to upload meal photo.");
    }
  }

  async function handleAddCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!categoryName.trim()) {
      setFormMessage("Enter a category name.");
      return;
    }

    try {
      await onAddCategory(categoryName.trim());
      setForm((currentForm) => ({ ...currentForm, category: categoryName.trim() }));
      setCategoryName("");
      setFormMessage("Category added.");
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : "Unable to add category.");
    }
  }

  async function handleDeleteItem(item: MenuItem) {
    const confirmed = window.confirm(`Delete ${item.name} from your menu?`);

    if (!confirmed) {
      return;
    }

    try {
      await onDeleteItem(item.id);
      if (form.id === item.id) {
        setForm(emptyForm);
      }
      setFormMessage(`${item.name} has been deleted.`);
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : "Unable to delete menu item.");
    }
  }

  function handleDragStart(itemId: string) {
    setDraggedItemId(itemId);
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
  }

  async function handleDrop(targetItemId: string) {
    if (!draggedItemId || draggedItemId === targetItemId) {
      setDraggedItemId("");
      return;
    }

    const currentIndex = menuItems.findIndex((item) => item.id === draggedItemId);
    const targetIndex = menuItems.findIndex((item) => item.id === targetItemId);

    if (currentIndex === -1 || targetIndex === -1) {
      setDraggedItemId("");
      return;
    }

    const nextItems = [...menuItems];
    const [draggedItem] = nextItems.splice(currentIndex, 1);
    nextItems.splice(targetIndex, 0, draggedItem);
    setDraggedItemId("");

    await onReorderItems(nextItems.map((item) => item.id));
    setFormMessage("Menu order updated.");
  }

  return (
    <main className="dashboard-main">
      <div className="page-heading">
        <p>Menu</p>
        <h1>Add, update, and organize meals</h1>
      </div>

      <section className="menu-management-grid" aria-label="Meal management">
        <form className="dashboard-panel meal-form" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <div>
              <p>{isEditing ? "Update meal" : "New meal"}</p>
              <h2>{isEditing ? "Edit menu item" : "Add menu item"}</h2>
            </div>
            {isEditing ? (
              <button type="button" onClick={handleResetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>

          <label htmlFor="meal-name">
            Meal name
            <input
              id="meal-name"
              name="name"
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Party Jollof Rice & Chicken"
              type="text"
              value={form.name}
            />
          </label>

          <label htmlFor="meal-category">
            Category
            <select
              id="meal-category"
              name="category"
              onChange={(event) => updateField("category", event.target.value)}
              value={form.category}
            >
              {categoryOptions.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>

          <label htmlFor="meal-description">
            Description
            <textarea
              id="meal-description"
              name="description"
              onChange={(event) => updateField("description", event.target.value)}
              placeholder="Describe what customers will receive"
              rows={4}
              value={form.description}
            />
          </label>

          <div className="meal-form-row">
            <label htmlFor="meal-price">
              Price
              <input
                id="meal-price"
                name="price"
                onChange={(event) => updateField("price", event.target.value)}
                placeholder="₦4,800"
                type="text"
                value={form.price}
              />
            </label>

            <label htmlFor="meal-discount-price">
              Discount price
              <input
                id="meal-discount-price"
                name="discountPrice"
                onChange={(event) => updateField("discountPrice", event.target.value)}
                placeholder="₦4,200"
                type="text"
                value={form.discountPrice}
              />
            </label>
          </div>

          <div className="meal-form-row">
            <label htmlFor="meal-prep-time">
              Prep time
              <input
                id="meal-prep-time"
                name="prepTime"
                onChange={(event) => updateField("prepTime", event.target.value)}
                placeholder="25 min"
                type="text"
                value={form.prepTime}
              />
            </label>

            <label htmlFor="meal-stock-limit">
              Stock limit
              <input
                id="meal-stock-limit"
                min="0"
                name="stockLimit"
                onChange={(event) => updateField("stockLimit", event.target.value)}
                placeholder="20"
                type="number"
                value={form.stockLimit}
              />
            </label>
          </div>

          <div className="meal-checkbox-grid">
            <label className="meal-checkbox" htmlFor="meal-available">
              <input
                checked={form.isAvailable}
                id="meal-available"
                name="isAvailable"
                onChange={(event) => updateField("isAvailable", event.target.checked)}
                type="checkbox"
              />
              <span>Meal is available for customers</span>
            </label>

            <label className="meal-checkbox" htmlFor="meal-popular">
              <input
                checked={form.isPopular}
                id="meal-popular"
                name="isPopular"
                onChange={(event) => updateField("isPopular", event.target.checked)}
                type="checkbox"
              />
              <span>Mark as popular</span>
            </label>
          </div>

          {formMessage ? <p className="meal-form-message">{formMessage}</p> : null}

          <button className="meal-submit-button" type="submit">
            {isEditing ? "Save changes" : "Add meal"}
          </button>
        </form>

        <section className="dashboard-panel meal-tips">
          <div className="panel-heading">
            <div>
              <p>Categories</p>
              <h2>Menu sections</h2>
            </div>
          </div>

          <form className="category-form" onSubmit={handleAddCategory}>
            <input
              aria-label="Category name"
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Breakfast"
              type="text"
              value={categoryName}
            />
            <button type="submit">Add</button>
          </form>

          <div className="category-chip-list">
            {categories.map((category) => (
              <span key={category.id}>
                {category.name}
                <button
                  aria-label={`Delete ${category.name}`}
                  onClick={() => onDeleteCategory(category.id)}
                  type="button"
                >
                  x
                </button>
              </span>
            ))}
          </div>
        </section>
      </section>

      <MenuAvailability items={menuItems} onToggleItem={onToggleItem} />

      <section className="dashboard-panel" aria-labelledby="editable-menu-heading">
        <div className="panel-heading">
          <div>
            <p>Edit meals</p>
            <h2 id="editable-menu-heading">Current menu</h2>
          </div>
          <span>{menuItems.length} meals</span>
        </div>

        <div className="editable-menu-list">
          {menuItems.map((item) => (
            <article
              draggable
              key={item.id}
              onDragOver={handleDragOver}
              onDragStart={() => handleDragStart(item.id)}
              onDrop={() => handleDrop(item.id)}
            >
              <div className="meal-photo-preview">
                {item.imageUrl ? <img alt="" src={getMealPhotoUrl(item.imageUrl)} /> : <span>No photo</span>}
              </div>

              <div>
                <h3>
                  {item.name}
                  {item.isPopular ? <small>Popular</small> : null}
                </h3>
                <p>{item.description}</p>
                <span>
                  {item.category} · {item.discountPrice || item.price}
                  {item.discountPrice ? ` before ${item.price}` : ""} · {item.prepTime}
                  {item.stockLimit ? ` · ${item.stockLimit} left` : ""}
                </span>
              </div>

              <div className="editable-menu-actions">
                <label>
                  Photo
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => handlePhotoUpload(item.id, event.target.files?.[0] ?? null)}
                    type="file"
                  />
                </label>
                <button type="button" onClick={() => handleEditItem(item)}>
                  Edit
                </button>
                <button className="danger-outline-button" type="button" onClick={() => handleDeleteItem(item)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
