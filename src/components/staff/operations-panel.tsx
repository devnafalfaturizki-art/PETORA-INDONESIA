import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { prisma } from "@/lib/db";
import {
  createGroomingAction,
  createInpatientAction,
  updateGroomingStatusAction,
  updateInpatientAction,
} from "@/features/operations/actions";

const groomingLabels = {
  REQUESTED: "Menunggu",
  CHECKED_IN: "Check-in",
  IN_PROGRESS: "Sedang dikerjakan",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

const inpatientLabels = {
  ADMITTED: "Dirawat",
  MONITORING: "Monitoring",
  DISCHARGED: "Pulang",
  CANCELLED: "Dibatalkan",
};

export async function OperationsPanel({
  role,
}: {
  role: "GROOMER" | "VETERINARIAN";
}) {
  const [pets, groomingJobs, inpatientStays] = await Promise.all([
    prisma.pet.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    role === "GROOMER"
      ? prisma.groomingJob.findMany({
          include: { pet: { select: { name: true } } },
          orderBy: { scheduledAt: "asc" },
        })
      : Promise.resolve([]),
    role === "VETERINARIAN"
      ? prisma.inpatientStay.findMany({
          include: { pet: { select: { name: true } } },
          orderBy: { admittedAt: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div className="mt-8 space-y-8">
      {role === "GROOMER" && (
        <>
          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Buat pekerjaan grooming
            </h3>
            <form
              action={createGroomingAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Hewan" htmlFor="grooming-pet" required>
                <Select id="grooming-pet" name="petId" required>
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Layanan" htmlFor="grooming-service" required>
                <Input id="grooming-service" name="serviceName" required />
              </FormField>
              <FormField label="Jadwal" htmlFor="grooming-schedule" required>
                <Input
                  id="grooming-schedule"
                  name="scheduledAt"
                  type="datetime-local"
                  required
                />
              </FormField>
              <FormField
                label="Catatan"
                htmlFor="grooming-notes"
                className="sm:col-span-2"
              >
                <Textarea id="grooming-notes" name="notes" />
              </FormField>
              <Button className="sm:col-span-2">Buat grooming</Button>
            </form>
          </Card>

          {groomingJobs.map((job) => (
            <Card key={job.id}>
              <p className="font-semibold text-text-primary">
                {job.pet.name} · {job.serviceName} ·{" "}
                {groomingLabels[job.status]}
              </p>
              <form
                action={updateGroomingStatusAction}
                className="mt-4 flex gap-3"
              >
                <input type="hidden" name="id" value={job.id} />
                <Select name="status" defaultValue={job.status}>
                  {Object.entries(groomingLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button variant="secondary" type="submit">
                  Perbarui
                </Button>
              </form>
            </Card>
          ))}
        </>
      )}

      {role === "VETERINARIAN" && (
        <>
          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Admit rawat inap
            </h3>
            <form
              action={createInpatientAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Hewan" htmlFor="inpatient-pet" required>
                <Select id="inpatient-pet" name="petId" required>
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Kandang" htmlFor="inpatient-kennel" required>
                <Input id="inpatient-kennel" name="kennel" required />
              </FormField>
              <FormField
                label="Catatan monitoring"
                htmlFor="inpatient-notes"
                className="sm:col-span-2"
              >
                <Textarea id="inpatient-notes" name="monitoringNotes" />
              </FormField>
              <Button className="sm:col-span-2">Admit hewan</Button>
            </form>
          </Card>

          {inpatientStays.map((stay) => (
            <Card key={stay.id}>
              <p className="font-semibold text-text-primary">
                {stay.pet.name} · Kandang {stay.kennel} ·{" "}
                {inpatientLabels[stay.status]}
              </p>
              <form
                action={updateInpatientAction}
                className="mt-4 grid gap-4 sm:grid-cols-2"
              >
                <input type="hidden" name="id" value={stay.id} />
                <Select name="status" defaultValue={stay.status}>
                  {Object.entries(inpatientLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Textarea
                  name="monitoringNotes"
                  defaultValue={stay.monitoringNotes ?? ""}
                  placeholder="Catatan monitoring"
                />
                <Button variant="secondary" type="submit">
                  Perbarui
                </Button>
              </form>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
