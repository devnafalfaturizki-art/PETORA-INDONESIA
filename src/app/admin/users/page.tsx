import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { prisma } from "@/lib/db";
import {
  createRoleAction,
  createUserAction,
  deactivateUserAction,
  updateRoleAction,
  updateUserAction,
} from "@/features/users/actions";

export const instant = false;

const errors: Record<string, string> = {
  invalid: "Periksa input, role, dan permission.",
  system: "Operasi user management gagal.",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    created?: string;
    updated?: string;
    deactivated?: string;
    roleCreated?: string;
    roleUpdated?: string;
  }>;
}) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const params = await searchParams;
  const [users, roles, permissions] = await Promise.all([
    prisma.user.findMany({
      include: {
        roles: {
          include: { role: { select: { id: true, name: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.role.findMany({
      include: {
        permissions: {
          include: { permission: { select: { code: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({
      orderBy: { code: "asc" },
    }),
  ]);

  const error = params.error ? errors[params.error] : undefined;

  return (
    <PortalShell role="OWNER" permissions={session.permissions}>
      <section>
        <PageHeader
          eyebrow="User, Role & Permission"
          title="Manajemen akun dan hak akses"
          description="Kelola staf, role, dan permission sesuai tanggung jawab operasional."
        />

        {error && (
          <Alert variant="danger" className="mt-6">
            {error}
          </Alert>
        )}
        {(params.created ||
          params.updated ||
          params.deactivated ||
          params.roleCreated ||
          params.roleUpdated) && (
          <Alert variant="success" className="mt-6">
            Perubahan berhasil disimpan.
          </Alert>
        )}

        <section className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Buat akun
            </h3>
            <form
              action={createUserAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Nama" htmlFor="new-user-name" required>
                <Input id="new-user-name" name="name" required />
              </FormField>
              <FormField label="Email" htmlFor="new-user-email" required>
                <Input id="new-user-email" name="email" type="email" required />
              </FormField>
              <FormField
                label="Password awal"
                htmlFor="new-user-password"
                required
                className="sm:col-span-2"
              >
                <Input
                  id="new-user-password"
                  name="password"
                  type="password"
                  minLength={12}
                  required
                />
              </FormField>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-text-primary">
                  Role
                </legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {roles.map((role) => (
                    <label
                      key={role.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <Checkbox name="roleIds" value={role.id} />
                      {role.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Button className="sm:col-span-2">Buat akun</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Buat role
            </h3>
            <form
              action={createRoleAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField
                label="Nama role"
                htmlFor="new-role-name"
                required
                className="sm:col-span-2"
              >
                <Input id="new-role-name" name="name" required />
              </FormField>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-text-primary">
                  Permission
                </legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {permissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <Checkbox
                        name="permissionCodes"
                        value={permission.code}
                      />
                      {permission.code}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Button className="sm:col-span-2">Buat role</Button>
            </form>
          </Card>
        </section>

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-text-primary">
            Daftar akun
          </h3>
          {users.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="Belum ada akun"
              description="Buat akun staf untuk mulai mengatur akses portal."
            />
          ) : (
            <div className="mt-4 grid gap-4">
              {users.map((user) => (
                <Card key={user.id}>
                  <p className="font-semibold text-text-primary">
                    {user.name} · {user.active ? "Aktif" : "Nonaktif"}
                  </p>
                  <p className="mt-1 text-sm text-text-secondary">
                    {user.email}
                  </p>
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-semibold text-text-primary">
                      Edit akun
                    </summary>
                    <form
                      action={updateUserAction}
                      className="mt-4 grid gap-4 sm:grid-cols-2"
                    >
                      <input type="hidden" name="userId" value={user.id} />
                      <FormField
                        label="Nama"
                        htmlFor={`user-name-${user.id}`}
                        required
                      >
                        <Input
                          id={`user-name-${user.id}`}
                          name="name"
                          defaultValue={user.name}
                          required
                        />
                      </FormField>
                      <FormField
                        label="Email"
                        htmlFor={`user-email-${user.id}`}
                        required
                      >
                        <Input
                          id={`user-email-${user.id}`}
                          name="email"
                          type="email"
                          defaultValue={user.email}
                          required
                        />
                      </FormField>
                      <FormField
                        label="Status"
                        htmlFor={`user-active-${user.id}`}
                      >
                        <Select
                          id={`user-active-${user.id}`}
                          name="active"
                          defaultValue={user.active ? "true" : "false"}
                        >
                          <option value="true">Aktif</option>
                          <option value="false">Nonaktif</option>
                        </Select>
                      </FormField>
                      <fieldset>
                        <legend className="text-sm font-medium text-text-primary">
                          Role
                        </legend>
                        <div className="mt-3 grid gap-2">
                          {roles.map((role) => (
                            <label
                              key={role.id}
                              className="flex items-center gap-3 text-sm"
                            >
                              <Checkbox
                                name="roleIds"
                                value={role.id}
                                defaultChecked={user.roles.some(
                                  (userRole) => userRole.role.id === role.id,
                                )}
                              />
                              {role.name}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <Button className="sm:col-span-2">Simpan akun</Button>
                    </form>
                  </details>
                  {user.active && (
                    <form action={deactivateUserAction} className="mt-4">
                      <input type="hidden" name="userId" value={user.id} />
                      <Button variant="secondary" type="submit">
                        Nonaktifkan akun
                      </Button>
                    </form>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-text-primary">
            Daftar role
          </h3>
          <div className="mt-4 grid gap-4">
            {roles.map((role) => (
              <Card key={role.id}>
                <p className="font-semibold text-text-primary">{role.name}</p>
                <p className="mt-2 text-sm text-text-secondary">
                  {role.permissions
                    .map((item) => item.permission.code)
                    .join(", ") || "Tanpa permission"}
                </p>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-semibold text-text-primary">
                    Edit role
                  </summary>
                  <form
                    action={updateRoleAction}
                    className="mt-4 grid gap-4 sm:grid-cols-2"
                  >
                    <input type="hidden" name="roleId" value={role.id} />
                    <FormField
                      label="Nama role"
                      htmlFor={`role-name-${role.id}`}
                      required
                      className="sm:col-span-2"
                    >
                      <Input
                        id={`role-name-${role.id}`}
                        name="name"
                        defaultValue={role.name}
                        required
                      />
                    </FormField>
                    <fieldset className="sm:col-span-2">
                      <legend className="text-sm font-medium text-text-primary">
                        Permission
                      </legend>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {permissions.map((permission) => (
                          <label
                            key={permission.id}
                            className="flex items-center gap-3 text-sm"
                          >
                            <Checkbox
                              name="permissionCodes"
                              value={permission.code}
                              defaultChecked={role.permissions.some(
                                (item) =>
                                  item.permission.code === permission.code,
                              )}
                            />
                            {permission.code}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <Button className="sm:col-span-2">Simpan role</Button>
                  </form>
                </details>
              </Card>
            ))}
          </div>
        </section>
      </section>
    </PortalShell>
  );
}
