import { redirect } from "next/navigation";

export default function VendorRichProfilePage() {
  redirect("/vendor/profile?tab=rich");
}
