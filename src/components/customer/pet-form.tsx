import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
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
    <Card>
      <h3 className="text-xl font-semibold text-text-primary">{title}</h3>
      <form action={action} className="mt-6 grid gap-5 sm:grid-cols-2">
        {pet && <input type="hidden" name="petId" value={pet.id} />}
        <FormField
          label="Nama hewan"
          htmlFor={`pet-name-${pet?.id ?? "new"}`}
          required
        >
          <Input
            id={`pet-name-${pet?.id ?? "new"}`}
            name="name"
            required
            defaultValue={pet?.name}
          />
        </FormField>
        <FormField
          label="Spesies"
          htmlFor={`pet-species-${pet?.id ?? "new"}`}
          required
        >
          <Input
            id={`pet-species-${pet?.id ?? "new"}`}
            name="species"
            required
            defaultValue={pet?.species}
            placeholder="Kucing, anjing, dan lain-lain"
          />
        </FormField>
        <FormField label="Ras" htmlFor={`pet-breed-${pet?.id ?? "new"}`}>
          <Input
            id={`pet-breed-${pet?.id ?? "new"}`}
            name="breed"
            defaultValue={pet?.breed ?? ""}
          />
        </FormField>
        <FormField
          label="Jenis kelamin"
          htmlFor={`pet-sex-${pet?.id ?? "new"}`}
        >
          <Select
            id={`pet-sex-${pet?.id ?? "new"}`}
            name="sex"
            defaultValue={pet?.sex ?? "UNKNOWN"}
          >
            <option value="UNKNOWN">Tidak diketahui</option>
            <option value="MALE">Jantan</option>
            <option value="FEMALE">Betina</option>
          </Select>
        </FormField>
        <FormField
          label="Tanggal lahir"
          htmlFor={`pet-birth-${pet?.id ?? "new"}`}
        >
          <Input
            id={`pet-birth-${pet?.id ?? "new"}`}
            name="birthDate"
            type="date"
            defaultValue={birthDate}
          />
        </FormField>
        <FormField
          label="Berat (kg)"
          htmlFor={`pet-weight-${pet?.id ?? "new"}`}
        >
          <Input
            id={`pet-weight-${pet?.id ?? "new"}`}
            name="weightKg"
            type="number"
            min="0.01"
            max="1000"
            step="0.01"
            defaultValue={pet?.weightKg?.toString()}
          />
        </FormField>
        <FormField label="Warna" htmlFor={`pet-color-${pet?.id ?? "new"}`}>
          <Input
            id={`pet-color-${pet?.id ?? "new"}`}
            name="color"
            defaultValue={pet?.color ?? ""}
          />
        </FormField>
        <FormField
          label="Microchip ID"
          htmlFor={`pet-microchip-${pet?.id ?? "new"}`}
        >
          <Input
            id={`pet-microchip-${pet?.id ?? "new"}`}
            name="microchipId"
            defaultValue={pet?.microchipId ?? ""}
          />
        </FormField>
        <FormField
          label="Alergi"
          htmlFor={`pet-allergies-${pet?.id ?? "new"}`}
          className="sm:col-span-2"
        >
          <Textarea
            id={`pet-allergies-${pet?.id ?? "new"}`}
            name="allergies"
            defaultValue={pet?.allergies ?? ""}
          />
        </FormField>
        <FormField
          label="Catatan khusus"
          htmlFor={`pet-notes-${pet?.id ?? "new"}`}
          className="sm:col-span-2"
        >
          <Textarea
            id={`pet-notes-${pet?.id ?? "new"}`}
            name="notes"
            defaultValue={pet?.notes ?? ""}
          />
        </FormField>
        <Button className="sm:col-span-2">
          {pet ? "Simpan perubahan" : "Tambah hewan"}
        </Button>
      </form>
    </Card>
  );
}
