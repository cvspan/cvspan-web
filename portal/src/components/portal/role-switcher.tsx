"use client";

import { useTransition } from "react";
import { RiEyeLine } from "@remixicon/react";
import { ROLES, roleLabels, type Role } from "@/lib/roles";
import { setViewRole } from "@/app/actions/view-role";
import { useRole } from "./role-context";
import { Select } from "@/components/ui/select";

/** Super-admin preview: render the portal as a lower role, data included. */
export function RoleSwitcher() {
  const { role, canSwitch } = useRole();
  const [pending, startTransition] = useTransition();

  if (!canSwitch) return null;

  return (
    <label className="border-line-strong text-secondary hover:bg-raised mr-1 hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border pl-2.5 pr-1.5 text-body font-medium transition-colors sm:flex">
      <RiEyeLine size={15} className="text-muted" aria-hidden />
      <Select
        aria-label="View portal as role"
        value={role}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value as Role;
          startTransition(() => setViewRole(next));
        }}
        className="cursor-pointer bg-transparent pr-1 outline-none"
      >
        {ROLES.map((value) => (
          <option key={value} value={value}>
            {roleLabels[value]}
          </option>
        ))}
      </Select>
    </label>
  );
}
