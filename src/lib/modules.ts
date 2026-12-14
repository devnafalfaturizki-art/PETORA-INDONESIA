import { prisma } from "@/lib/db";

export const MODULES = ["clinic", "petshop", "grooming", "inpatient"] as const;
export type ModuleName = (typeof MODULES)[number];

export async function isModuleEnabled(module: ModuleName): Promise<boolean> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: "enabled_modules" },
  });
  if (!setting) return true;
  const modules = setting.value as unknown;
  if (!Array.isArray(modules)) return false;
  return modules.includes(module);
}

export async function requireModule(module: ModuleName) {
  if (!(await isModuleEnabled(module))) {
    throw new Error("MODULE_DISABLED");
  }
}
