export class PetOwnershipError extends Error {
  constructor() {
    super("Pet does not belong to the current customer");
    this.name = "PetOwnershipError";
  }
}

export function assertPetOwnership(
  petCustomerProfileId: string,
  currentCustomerProfileId: string,
) {
  if (petCustomerProfileId !== currentCustomerProfileId) {
    throw new PetOwnershipError();
  }
}
