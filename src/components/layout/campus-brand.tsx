import Link from "next/link";
import { Route } from "lucide-react";

export function CampusBrand() {
  return (
    <Link href="/" className="campus-brand" aria-label="Trang chủ CampusFind">
      <span className="brand-mark"><Route aria-hidden="true" /></span>
      CampusFind
    </Link>
  );
}
