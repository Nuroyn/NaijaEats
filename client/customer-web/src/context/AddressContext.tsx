import { createContext, type ReactNode, useContext, useMemo, useState } from "react";

import { getCustomerToken } from "../services/auth";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  makeDefaultCustomerAddress,
  updateCustomerAddress,
} from "../services/addresses";

export type CustomerAddress = {
  id: string;
  label: string;
  streetAddress: string;
  city: string;
  deliveryNote: string;
  isDefault: boolean;
};

export type AddressInput = Omit<CustomerAddress, "id" | "isDefault"> & {
  isDefault: boolean;
};

type AddressContextValue = {
  addresses: CustomerAddress[];
  defaultAddress: CustomerAddress | null;
  loading: boolean;
  error: string;
  loadAddresses: () => Promise<void>;
  addAddress: (address: AddressInput) => Promise<void>;
  updateAddress: (addressId: string, address: AddressInput) => Promise<void>;
  removeAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
};

const AddressContext = createContext<AddressContextValue | null>(null);

export function AddressProvider({ children }: { children: ReactNode }) {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadAddresses() {
    if (!getCustomerToken()) {
      setAddresses([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setAddresses(await fetchCustomerAddresses());
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load saved addresses.";
      setError(message);
      throw loadError;
    } finally {
      setLoading(false);
    }
  }

  async function addAddress(input: AddressInput) {
    await runMutation(async () => {
      await createCustomerAddress(input);
      setAddresses(await fetchCustomerAddresses());
    });
  }

  async function updateAddress(addressId: string, input: AddressInput) {
    await runMutation(async () => {
      await updateCustomerAddress(addressId, input);
      setAddresses(await fetchCustomerAddresses());
    });
  }

  async function removeAddress(addressId: string) {
    await runMutation(async () => {
      await deleteCustomerAddress(addressId);
      setAddresses(await fetchCustomerAddresses());
    });
  }

  async function setDefaultAddress(addressId: string) {
    await runMutation(async () => {
      await makeDefaultCustomerAddress(addressId);
      setAddresses(await fetchCustomerAddresses());
    });
  }

  async function runMutation(mutation: () => Promise<void>) {
    setLoading(true);
    setError("");

    try {
      await mutation();
    } catch (mutationError) {
      const message = mutationError instanceof Error ? mutationError.message : "Unable to update addresses.";
      setError(message);
      throw mutationError;
    } finally {
      setLoading(false);
    }
  }

  const value = useMemo<AddressContextValue>(
    () => ({
      addresses,
      defaultAddress: addresses.find((address) => address.isDefault) ?? addresses[0] ?? null,
      loading,
      error,
      loadAddresses,
      addAddress,
      updateAddress,
      removeAddress,
      setDefaultAddress,
    }),
    [addresses, loading, error],
  );

  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>;
}

export function useAddresses() {
  const addresses = useContext(AddressContext);

  if (!addresses) {
    throw new Error("useAddresses must be used within AddressProvider.");
  }

  return addresses;
}
