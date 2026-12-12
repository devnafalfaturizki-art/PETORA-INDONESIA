import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
            <h3 className="text-xl font-semibold text-forest">
              Buat pekerjaan grooming
            </h3>
            <form
              action={createGroomingAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Hewan
                <select
                  name="petId"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                >
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-forest">
                Layanan
                <input
                  name="serviceName"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Jadwal
                <input
                  name="scheduledAt"
                  type="datetime-local"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Catatan
                <textarea
                  name="notes"
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <Button className="sm:col-span-2">Buat grooming</Button>
            </form>
          </Card>

          {groomingJobs.map((job) => (
            <Card key={job.id}>
              <p className="font-semibold text-forest">
                {job.pet.name} · {job.serviceName} ·{" "}
                {groomingLabels[job.status]}
              </p>
              <form
                action={updateGroomingStatusAction}
                className="mt-4 flex gap-3"
              >
                <input type="hidden" name="id" value={job.id} />
                <select
                  name="status"
                  defaultValue={job.status}
                  className="min-h-11 rounded-xl border bg-white px-4"
                >
                  {Object.entries(groomingLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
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
            <h3 className="text-xl font-semibold text-forest">
              Admit rawat inap
            </h3>
            <form
              action={createInpatientAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Hewan
                <select
                  name="petId"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                >
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-forest">
                Kandang
                <input
                  name="kennel"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Catatan monitoring
                <textarea
                  name="monitoringNotes"
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <Button className="sm:col-span-2">Admit hewan</Button>
            </form>
          </Card>

          {inpatientStays.map((stay) => (
            <Card key={stay.id}>
              <p className="font-semibold text-forest">
                {stay.pet.name} · Kandang {stay.kennel} ·{" "}
                {inpatientLabels[stay.status]}
              </p>
              <form
                action={updateInpatientAction}
                className="mt-4 grid gap-4 sm:grid-cols-2"
              >
                <input type="hidden" name="id" value={stay.id} />
                <select
                  name="status"
                  defaultValue={stay.status}
                  className="min-h-11 rounded-xl border bg-white px-4"
                >
                  {Object.entries(inpatientLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <textarea
                  name="monitoringNotes"
                  defaultValue={stay.monitoringNotes ?? ""}
                  placeholder="Catatan monitoring"
                  className="min-h-24 rounded-xl border bg-white px-4 py-3"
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
