import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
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
        <p className="text-sm font-semibold text-forest/60">
          User, Role & Permission
        </p>
        <h2 className="mt-2 text-3xl font-semibold text-forest">
          Manajemen akun dan hak akses
        </h2>

        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {(params.created ||
          params.updated ||
          params.deactivated ||
          params.roleCreated ||
          params.roleUpdated) && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Perubahan berhasil disimpan.
          </p>
        )}

        <section className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h3 className="text-xl font-semibold text-forest">Buat akun</h3>
            <form
              action={createUserAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Nama
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Password awal
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-forest">
                  Role
                </legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {roles.map((role) => (
                    <label
                      key={role.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <input name="roleIds" type="checkbox" value={role.id} />
                      {role.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Button className="sm:col-span-2">Buat akun</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-forest">Buat role</h3>
            <form
              action={createRoleAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Nama role
                <input
                  name="name"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-forest">
                  Permission
                </legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {permissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <input
                        name="permissionCodes"
                        type="checkbox"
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
          <h3 className="text-xl font-semibold text-forest">Daftar akun</h3>
          {users.length === 0 ? (
            <Card className="mt-4">
              <p className="font-semibold text-forest">Belum ada akun</p>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4">
              {users.map((user) => (
                <Card key={user.id}>
                  <p className="font-semibold text-forest">
                    {user.name} · {user.active ? "Aktif" : "Nonaktif"}
                  </p>
                  <p className="mt-1 text-sm text-foreground/65">
                    {user.email}
                  </p>
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-semibold text-forest">
                      Edit akun
                    </summary>
                    <form
                      action={updateUserAction}
                      className="mt-4 grid gap-4 sm:grid-cols-2"
                    >
                      <input type="hidden" name="userId" value={user.id} />
                      <label className="text-sm font-medium text-forest">
                        Nama
                        <input
                          name="name"
                          defaultValue={user.name}
                          required
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Email
                        <input
                          name="email"
                          type="email"
                          defaultValue={user.email}
                          required
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        />
                      </label>
                      <label className="text-sm font-medium text-forest">
                        Status
                        <select
                          name="active"
                          defaultValue={user.active ? "true" : "false"}
                          className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                        >
                          <option value="true">Aktif</option>
                          <option value="false">Nonaktif</option>
                        </select>
                      </label>
                      <fieldset>
                        <legend className="text-sm font-medium text-forest">
                          Role
                        </legend>
                        <div className="mt-3 grid gap-2">
                          {roles.map((role) => (
                            <label
                              key={role.id}
                              className="flex items-center gap-3 text-sm"
                            >
                              <input
                                name="roleIds"
                                type="checkbox"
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
          <h3 className="text-xl font-semibold text-forest">Daftar role</h3>
          <div className="mt-4 grid gap-4">
            {roles.map((role) => (
              <Card key={role.id}>
                <p className="font-semibold text-forest">{role.name}</p>
                <p className="mt-2 text-sm text-foreground/65">
                  {role.permissions
                    .map((item) => item.permission.code)
                    .join(", ") || "Tanpa permission"}
                </p>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-semibold text-forest">
                    Edit role
                  </summary>
                  <form
                    action={updateRoleAction}
                    className="mt-4 grid gap-4 sm:grid-cols-2"
                  >
                    <input type="hidden" name="roleId" value={role.id} />
                    <label className="text-sm font-medium text-forest sm:col-span-2">
                      Nama role
                      <input
                        name="name"
                        defaultValue={role.name}
                        required
                        className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                      />
                    </label>
                    <fieldset className="sm:col-span-2">
                      <legend className="text-sm font-medium text-forest">
                        Permission
                      </legend>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {permissions.map((permission) => (
                          <label
                            key={permission.id}
                            className="flex items-center gap-3 text-sm"
                          >
                            <input
                              name="permissionCodes"
                              type="checkbox"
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
