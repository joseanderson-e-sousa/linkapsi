import Image from "next/image";
import Link from "next/link";

export function Brand() {
  return <Link href="/" aria-label="Linkapsi — início" className="inline-flex shrink-0 rounded-lk-sm p-1.5">
    <Image src="/brand/logos/logo-horizontal-principal.svg" alt="Linkapsi" width={180} height={56} priority />
  </Link>;
}
