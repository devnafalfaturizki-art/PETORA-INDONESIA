import { Button } from "@/components/ui/button";
import { createPetAction, updatePetAction } from "@/features/pets/actions";

type PetFormValues = {
  id?: string;
  name: string;
  species: string;
  breed?: string | null;
  sex: "MALE" | "FEMALE" | "UNKNOWN";
  birthDate?: Date | null;
  weightKg?: { toString(): string } | null;
  color?: string | null;
  microchipId?: string | null;
  allergies?: string | null;
  notes?: string | null;
};

export function PetForm({
  pet,
  title,
}: {
  pet?: PetFormValues;
  title: string;
}) {
  const action = pet ? updatePetAction : createPetAction;
  const birthDate = pet?.birthDate
    ? pet.birthDate.toISOString().slice(0, 10)
    : "";

  return (
    <section className="rounded-2xl border bg-paper p-6">
      <h3 className="text-xl font-semibold text-forest">{title}</h3>
      <form action={action} className="mt-6 grid gap-5 sm:grid-cols-2">
        {pet && <input type="hidden" name="petId" value={pet.id} />}
        <label className="text-sm font-medium text-forest">
          Nama hewan
          <input
            name="name"
            required
            defaultValue={pet?.name}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Spesies
          <input
            name="species"
            required
            defaultValue={pet?.species}
            placeholder="Kucing, anjing, dan lain-lain"
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Ras
          <input
            name="breed"
            defaultValue={pet?.breed ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Jenis kelamin
          <select
            name="sex"
            defaultValue={pet?.sex ?? "UNKNOWN"}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          >
            <option value="UNKNOWN">Tidak diketahui</option>
            <option value="MALE">Jantan</option>
            <option value="FEMALE">Betina</option>
          </select>
        </label>
        <label className="text-sm font-medium text-forest">
          Tanggal lahir
          <input
            name="birthDate"
            type="date"
            defaultValue={birthDate}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Berat (kg)
          <input
            name="weightKg"
            type="number"
            min="0.01"
            max="1000"
            step="0.01"
            defaultValue={pet?.weightKg?.toString()}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Warna
          <input
            name="color"
            defaultValue={pet?.color ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest">
          Microchip ID
          <input
            name="microchipId"
            defaultValue={pet?.microchipId ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
          />
        </label>
        <label className="text-sm font-medium text-forest sm:col-span-2">
          Alergi
          <textarea
            name="allergies"
            defaultValue={pet?.allergies ?? ""}
            className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
          />
        </label>
        <label className="text-sm font-medium text-forest sm:col-span-2">
          Catatan khusus
          <textarea
            name="notes"
            defaultValue={pet?.notes ?? ""}
            className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
          />
        </label>
        <Button className="sm:col-span-2">
          {pet ? "Simpan perubahan" : "Tambah hewan"}
        </Button>
      </form>
    </section>
  );
}
