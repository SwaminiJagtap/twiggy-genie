
import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  MapPin,
  Wallet,
  Utensils,
  ShieldCheck,
  Heart,
  Pencil,
  ArrowLeft,
  Check,
  X,
  LoaderCircle,
  Sparkles,
  Plus,
  Home,
  Briefcase,
  MapPinned,
  Trash2,
  Star,
  Phone,
} from "lucide-react";

import {
  updateMyProfile,
  getMyAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  type User,
  type UserAddress
} from "../services/api";

interface ProfilePageProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

type AddressForm = {
  address_type: "Home" | "Office" | "Other";
  recipient_name: string;
  phone: string;
  house_number: string;
  building_name: string;
  street_area: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

const emptyAddressForm: AddressForm = {
  address_type: "Home",
  recipient_name: "",
  phone: "",
  house_number: "",
  building_name: "",
  street_area: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false
};

function ProfilePage({ user, onUserUpdated }: ProfilePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newAllergen, setNewAllergen] = useState("");

  const [form, setForm] = useState({
    name: user.name || "",
    city: user.city || "",
    budget: String(user.budget || 500),
    diet: user.diet || "veg",
    allergens: user.allergens || []
  });

  // Address state
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [addressSuccess, setAddressSuccess] = useState("");
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressForm, setAddressForm] =
    useState<AddressForm>(emptyAddressForm);

  async function loadAddresses() {
    try {
      setLoadingAddresses(true);
      setAddressError("");
      const data = await getMyAddresses();
      setAddresses(data);
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to load addresses."
      );
    } finally {
      setLoadingAddresses(false);
    }
  }

  useEffect(() => {
    setForm({
      name: user.name || "",
      city: user.city || "",
      budget: String(user.budget || 500),
      diet: user.diet || "veg",
      allergens: user.allergens || []
    });
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, []);

  function handleEdit() {
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  function handleCancel() {
    setForm({
      name: user.name || "",
      city: user.city || "",
      budget: String(user.budget || 500),
      diet: user.diet || "veg",
      allergens: user.allergens || []
    });
    setNewAllergen("");
    setError("");
    setIsEditing(false);
  }

  function addAllergen() {
    const value = newAllergen.trim();

    if (
      value &&
      !form.allergens.some(
        (item) => item.toLowerCase() === value.toLowerCase()
      )
    ) {
      setForm((prev) => ({
        ...prev,
        allergens: [...prev.allergens, value]
      }));
    }

    setNewAllergen("");
  }

  function removeAllergen(value: string) {
    setForm((prev) => ({
      ...prev,
      allergens: prev.allergens.filter((item) => item !== value)
    }));
  }

  async function handleSave() {
    setError("");
    setSuccess("");

    const budget = Number(form.budget);

    if (!form.name.trim() || !form.city.trim()) {
      setError("Please enter your name and delivery city.");
      return;
    }

    if (!Number.isInteger(budget) || budget <= 0) {
      setError("Please enter a valid positive whole-number budget.");
      return;
    }

    try {
      setSaving(true);

      const updatedUser = await updateMyProfile({
        name: form.name.trim(),
        city: form.city.trim(),
        budget,
        diet: form.diet,
        allergens: form.allergens
      });

      onUserUpdated(updatedUser);
      setIsEditing(false);
      setSuccess("Your profile has been updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  // Address management
  function openAddAddress() {
    setEditingAddressId(null);
    setAddressForm({
      ...emptyAddressForm,
      city: user.city || "",
      is_default: addresses.length === 0
    });
    setAddressError("");
    setAddressSuccess("");
    setAddressModalOpen(true);
  }

  function openEditAddress(address: UserAddress) {
    setEditingAddressId(address.id);

    setAddressForm({
      address_type: address.address_type,
      recipient_name: address.recipient_name,
      phone: address.phone,
      house_number: address.house_number,
      building_name: address.building_name || "",
      street_area: address.street_area,
      landmark: address.landmark || "",
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      is_default: address.is_default
    });

    setAddressError("");
    setAddressSuccess("");
    setAddressModalOpen(true);
  }

  async function handleAddressSave() {
    setAddressError("");
    setAddressSuccess("");

    const required = [
      addressForm.recipient_name,
      addressForm.phone,
      addressForm.house_number,
      addressForm.street_area,
      addressForm.city,
      addressForm.state,
      addressForm.pincode
    ];

    if (required.some((value) => !value.trim())) {
      setAddressError("Please complete all required address fields.");
      return;
    }

    if (!/^\d{10}$/.test(addressForm.phone.trim())) {
      setAddressError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!/^\d{6}$/.test(addressForm.pincode.trim())) {
      setAddressError("Please enter a valid 6-digit PIN code.");
      return;
    }

    try {
      setAddressSaving(true);

      const payload = {
        ...addressForm,
        recipient_name: addressForm.recipient_name.trim(),
        phone: addressForm.phone.trim(),
        house_number: addressForm.house_number.trim(),
        building_name: addressForm.building_name.trim() || null,
        street_area: addressForm.street_area.trim(),
        landmark: addressForm.landmark.trim() || null,
        city: addressForm.city.trim(),
        state: addressForm.state.trim(),
        pincode: addressForm.pincode.trim()
      };

      if (editingAddressId) {
        await updateAddress(editingAddressId, payload);
        setAddressSuccess("Address updated successfully!");
      } else {
        await addAddress(payload);
        setAddressSuccess("Address added successfully!");
      }

      await loadAddresses();
      setAddressModalOpen(false);
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to save address."
      );
    } finally {
      setAddressSaving(false);
    }
  }

  async function handleSetDefault(id: string) {
    try {
      setAddressError("");
      await setDefaultAddress(id);
      await loadAddresses();
      setAddressSuccess("Default delivery address updated!");
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to update default address."
      );
    }
  }

  async function handleDeleteAddress(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setAddressError("");
      await deleteAddress(id);
      await loadAddresses();
      setAddressSuccess("Address deleted successfully!");
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    }
  }

  const dietLabels: Record<string, string> = {
    veg: "Vegetarian",
    nonveg: "Non-Vegetarian",
    jain: "Jain",
    eggetarian: "Eggetarian"
  };

  function getAddressIcon(type: string) {
    if (type === "Home") return <Home size={21} />;
    if (type === "Office") return <Briefcase size={21} />;
    return <MapPinned size={21} />;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <span className="profile-eyebrow">YOUR ACCOUNT</span>
          <h1>{isEditing ? "Edit Profile" : "My Profile"}</h1>
          <p>
            Manage your personal information, addresses and food preferences.
          </p>
        </div>

        <div className="profile-header-icon">
          <UserRound size={25} />
        </div>
      </div>

      {success && (
        <div className="profile-success">
          <Check size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="profile-error">
          <X size={18} />
          {error}
        </div>
      )}

      {/* Profile information */}
      {isEditing ? (
        <>
          <section className="profile-card profile-main-card">
            <div className="profile-avatar">
              {form.name.charAt(0).toUpperCase() || "U"}
            </div>

            <div className="profile-user-details">
              <h2>{form.name || "Your Name"}</h2>
              <p>{user.email}</p>
              <span className="profile-member-badge">
                <ShieldCheck size={14} />
                Twiggy Genie Member
              </span>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Personal Information</h2>
              <span>Update your account details</span>
            </div>

            <div className="profile-edit-grid">
              <label className="profile-field">
                Full Name
                <div className="profile-input-wrap">
                  <UserRound size={18} />
                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    placeholder="Enter your name"
                  />
                </div>
              </label>

              <label className="profile-field">
                Email Address
                <div className="profile-input-wrap profile-disabled-input">
                  <Mail size={18} />
                  <input value={user.email} disabled />
                </div>
                <small>Email address cannot be changed here.</small>
              </label>

              <label className="profile-field">
                Delivery City
                <div className="profile-input-wrap">
                  <MapPin size={18} />
                  <input
                    value={form.city}
                    onChange={(e) =>
                      setForm({ ...form, city: e.target.value })
                    }
                    placeholder="Enter your city"
                  />
                </div>
              </label>

              <label className="profile-field">
                Food Budget (₹)
                <div className="profile-input-wrap">
                  <Wallet size={18} />
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.budget}
                    onChange={(e) =>
                      setForm({ ...form, budget: e.target.value })
                    }
                    placeholder="Enter your budget"
                  />
                </div>
              </label>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Food Preferences</h2>
              <span>Customize your food recommendations</span>
            </div>

            <label className="profile-field">
              Diet Preference
              <div className="profile-input-wrap">
                <Utensils size={18} />
                <select
                  value={form.diet}
                  onChange={(e) =>
                    setForm({ ...form, diet: e.target.value })
                  }
                >
                  <option value="veg">Vegetarian</option>
                  <option value="nonveg">Non-Vegetarian</option>
                  <option value="jain">Jain</option>
                  <option value="eggetarian">Eggetarian</option>
                </select>
              </div>
            </label>

            <div className="profile-field profile-allergy-field">
              Food Allergies
              <div className="profile-allergy-input">
                <input
                  value={newAllergen}
                  onChange={(e) => setNewAllergen(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAllergen();
                    }
                  }}
                  placeholder="Enter an allergy and click Add"
                />
                <button type="button" onClick={addAllergen}>Add</button>
              </div>

              <div className="profile-tags">
                {form.allergens.length ? (
                  form.allergens.map((allergen) => (
                    <span className="profile-tag" key={allergen}>
                      {allergen}
                      <button
                        type="button"
                        onClick={() => removeAllergen(allergen)}
                        aria-label={`Remove ${allergen}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="profile-no-allergies">
                    No allergies added
                  </span>
                )}
              </div>
            </div>
          </section>

          <div className="profile-edit-actions">
            <button
              className="profile-cancel-btn"
              type="button"
              onClick={handleCancel}
              disabled={saving}
            >
              <ArrowLeft size={17} />
              Cancel
            </button>

            <button
              className="profile-save-btn"
              type="button"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <LoaderCircle size={17} className="profile-spinner" />
              ) : (
                <Check size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </>
      ) : (
        <>
          <section className="profile-card profile-main-card">
            <div className="profile-avatar">
              {user.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <div className="profile-user-details">
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <span className="profile-member-badge">
                <ShieldCheck size={14} />
                Twiggy Genie Member
              </span>
            </div>

            <button className="profile-edit-btn" onClick={handleEdit}>
              <Pencil size={16} />
              Edit Profile
            </button>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Personal Information</h2>
              <span>Your account details</span>
            </div>

            <div className="profile-info-grid">
              <div className="profile-info-item">
                <div className="profile-info-icon"><UserRound size={19} /></div>
                <div>
                  <span>Full Name</span>
                  <strong>{user.name || "Not provided"}</strong>
                </div>
              </div>

              <div className="profile-info-item">
                <div className="profile-info-icon"><Mail size={19} /></div>
                <div>
                  <span>Email Address</span>
                  <strong>{user.email || "Not provided"}</strong>
                </div>
              </div>

              <div className="profile-info-item">
                <div className="profile-info-icon"><MapPin size={19} /></div>
                <div>
                  <span>Delivery City</span>
                  <strong>{user.city || "Not provided"}</strong>
                </div>
              </div>

              <div className="profile-info-item">
                <div className="profile-info-icon"><Wallet size={19} /></div>
                <div>
                  <span>Food Budget</span>
                  <strong>₹{user.budget}</strong>
                </div>
              </div>
            </div>
          </section>

          {/* Saved addresses */}
          <section className="profile-section address-section">
            <div className="profile-section-heading address-heading">
              <div>
                <h2>Saved Addresses</h2>
                <span>Manage your food delivery locations</span>
              </div>

              <button
                className="add-address-btn"
                onClick={openAddAddress}
              >
                <Plus size={17} />
                Add Address
              </button>
            </div>

            {addressSuccess && (
              <div className="profile-success">
                <Check size={17} />
                {addressSuccess}
              </div>
            )}

            {addressError && !addressModalOpen && (
              <div className="profile-error">
                <X size={17} />
                {addressError}
              </div>
            )}

            {loadingAddresses ? (
              <div className="address-loading">
                <LoaderCircle className="profile-spinner" size={25} />
                <span>Loading your saved addresses...</span>
              </div>
            ) : addresses.length === 0 ? (
              <div className="address-empty">
                <div className="address-empty-icon">
                  <MapPin size={30} />
                </div>
                <h3>No saved addresses yet</h3>
                <p>Add your home or office address to make checkout easier.</p>
                <button onClick={openAddAddress}>
                  <Plus size={16} />
                  Add Your First Address
                </button>
              </div>
            ) : (
              <div className="address-grid">
                {addresses.map((address) => (
                  <article className="address-card" key={address.id}>
                    <div className="address-card-top">
                      <div className="address-type-icon">
                        {getAddressIcon(address.address_type)}
                      </div>

                      <div className="address-type-title">
                        <h3>{address.address_type}</h3>
                        {address.is_default && (
                          <span className="default-address-badge">
                            <Star size={12} fill="currentColor" />
                            Default
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="address-card-content">
                      <strong>{address.recipient_name}</strong>
                      <p className="address-phone">
                        <Phone size={14} />
                        {address.phone}
                      </p>
                      <p>
                        {address.house_number}
                        {address.building_name
                          ? `, ${address.building_name}`
                          : ""}
                        , {address.street_area}
                        {address.landmark
                          ? `, Near ${address.landmark}`
                          : ""}
                        , {address.city}, {address.state} - {address.pincode}
                      </p>
                    </div>

                    <div className="address-card-actions">
                      {!address.is_default && (
                        <button
                          className="address-default-btn"
                          onClick={() => handleSetDefault(address.id)}
                        >
                          <Star size={14} />
                          Set Default
                        </button>
                      )}

                      <button
                        className="address-action-btn"
                        onClick={() => openEditAddress(address)}
                        aria-label="Edit address"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        className="address-delete-btn"
                        onClick={() => handleDeleteAddress(address.id)}
                        aria-label="Delete address"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Food preferences */}
          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Food Preferences</h2>
              <span>Help Genie understand your taste</span>
            </div>

            <div className="profile-preference-card">
              <div className="profile-preference-icon">
                <Utensils size={21} />
              </div>
              <div>
                <span>Diet Preference</span>
                <strong>
                  {dietLabels[user.diet] || user.diet || "Not specified"}
                </strong>
              </div>
            </div>

            <div className="profile-preference-card">
              <div className="profile-preference-icon allergy-icon">
                <Heart size={21} />
              </div>
              <div>
                <span>Food Allergies</span>
                <div className="profile-tags">
                  {user.allergens?.length ? (
                    user.allergens.map((allergen) => (
                      <span className="profile-tag" key={allergen}>
                        {allergen}
                      </span>
                    ))
                  ) : (
                    <strong>No allergies added</strong>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className="profile-note">
            <Sparkles size={19} />
            <p>
              Your food preferences help Genie recommend meals that match
              your taste and dietary needs.
            </p>
          </div>
        </>
      )}

      {/* Add/Edit Address Modal */}
      {addressModalOpen && (
        <div
          className="address-modal-overlay"
          onClick={() => !addressSaving && setAddressModalOpen(false)}
        >
          <div
            className="address-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="address-modal-header">
              <div>
                <span className="profile-eyebrow">DELIVERY DETAILS</span>
                <h2>
                  {editingAddressId ? "Edit Address" : "Add New Address"}
                </h2>
                <p>Where should we deliver your delicious food?</p>
              </div>

              <button
                className="address-modal-close"
                onClick={() => setAddressModalOpen(false)}
                disabled={addressSaving}
              >
                <X size={20} />
              </button>
            </div>

            {addressError && (
              <div className="profile-error">
                <X size={17} />
                {addressError}
              </div>
            )}

            <div className="address-type-picker">
              {(["Home", "Office", "Other"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={
                    addressForm.address_type === type ? "selected" : ""
                  }
                  onClick={() =>
                    setAddressForm({ ...addressForm, address_type: type })
                  }
                >
                  {getAddressIcon(type)}
                  {type}
                </button>
              ))}
            </div>

            <div className="address-form-grid">
              <label className="profile-field">
                Recipient Name *
                <input
                  value={addressForm.recipient_name}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      recipient_name: e.target.value
                    })
                  }
                  placeholder="Full name"
                />
              </label>

              <label className="profile-field">
                Phone Number *
                <input
                  value={addressForm.phone}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      phone: e.target.value
                    })
                  }
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="10-digit mobile number"
                />
              </label>

              <label className="profile-field">
                House / Flat Number *
                <input
                  value={addressForm.house_number}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      house_number: e.target.value
                    })
                  }
                  placeholder="Flat 101, House 12"
                />
              </label>

              <label className="profile-field">
                Building / Society
                <input
                  value={addressForm.building_name}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      building_name: e.target.value
                    })
                  }
                  placeholder="Building or society name"
                />
              </label>

              <label className="profile-field address-full-width">
                Street / Area *
                <input
                  value={addressForm.street_area}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      street_area: e.target.value
                    })
                  }
                  placeholder="Street name or area"
                />
              </label>

              <label className="profile-field address-full-width">
                Landmark
                <input
                  value={addressForm.landmark}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      landmark: e.target.value
                    })
                  }
                  placeholder="Nearby landmark (optional)"
                />
              </label>

              <label className="profile-field">
                City *
                <input
                  value={addressForm.city}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      city: e.target.value
                    })
                  }
                  placeholder="City"
                />
              </label>

              <label className="profile-field">
                State *
                <input
                  value={addressForm.state}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      state: e.target.value
                    })
                  }
                  placeholder="State"
                />
              </label>

              <label className="profile-field">
                PIN Code *
                <input
                  value={addressForm.pincode}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      pincode: e.target.value
                    })
                  }
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="6-digit PIN code"
                />
              </label>
            </div>

            <label className="address-default-checkbox">
              <input
                type="checkbox"
                checked={addressForm.is_default}
                onChange={(e) =>
                  setAddressForm({
                    ...addressForm,
                    is_default: e.target.checked
                  })
                }
              />
              Make this my default delivery address
            </label>

            <div className="address-modal-actions">
              <button
                className="profile-cancel-btn"
                onClick={() => setAddressModalOpen(false)}
                disabled={addressSaving}
              >
                Cancel
              </button>

              <button
                className="profile-save-btn"
                onClick={handleAddressSave}
                disabled={addressSaving}
              >
                {addressSaving ? (
                  <LoaderCircle size={17} className="profile-spinner" />
                ) : (
                  <Check size={17} />
                )}
                {addressSaving ? "Saving..." : "Save Address"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfilePage;
