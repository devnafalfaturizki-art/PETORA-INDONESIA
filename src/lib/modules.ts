import { prisma } from "@/lib/db";

export const MODULES = ["clinic", "petshop", "grooming", "inpatient"] as const;
export type ModuleName = (typeof MODULES)[number];

export async function getEnabledModules(): Promise<ReadonlySet<ModuleName>> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: "enabled_modules" },
  });
  if (!setting) return new Set(MODULES);
  const modules = setting.value as unknown;
  if (!Array.isArray(modules)) return new Set();
  return new Set(
    modules.filter(
      (module): module is ModuleName =>
        typeof module === "string" &&
        (MODULES as readonly string[]).includes(module),
    ),
  );
}

export async function isModuleEnabled(module: ModuleName): Promise<boolean> {
  return (await getEnabledModules()).has(module);
}

export async function requireModule(module: ModuleName) {
  if (!(await isModuleEnabled(module))) {
    throw new Error("MODULE_DISABLED");
  }
}
