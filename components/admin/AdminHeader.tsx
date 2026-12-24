import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { PRODUCT_NAME } from "@/lib/product";
import { EnvironmentMenu, SignOutButton } from "./HeaderActions";

type Props = { environments: { name: string; href: string; on: boolean }[]; status: ReactNode };

// Mobile: two rows (name + site + sign out, then this browser + last updated). Desktop: one, always in view.
export default function AdminHeader({ environments, status }: Props) {
  return (
    <header className="z-20 sm:sticky sm:top-0 border-b border-border bg-background">
      <div className="mx-auto flex max-w-[1352px] flex-wrap items-center gap-x-1 gap-y-3 px-4 py-3 sm:gap-x-3 sm:px-9 sm:py-4">
        <div className="mr-auto flex items-center gap-2 sm:gap-3">
          <Link href="/" aria-label={`${PRODUCT_NAME} home`} className="rounded-sm">
            <Logo className="size-8 text-shown-accent" />
          </Link>
          <h1 className="text-lg font-medium sm:text-xl text-foreground">Analytics</h1>
        </div>
        <div className="order-1 flex w-full flex-wrap items-center justify-between gap-2 sm:gap-3 lg:order-none lg:w-auto">{status}</div>
        <EnvironmentMenu options={environments} />
        <SignOutButton />
      </div>
    </header>
  );
}
