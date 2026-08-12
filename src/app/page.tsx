import { redirect } from "next/navigation";
import { getPreferences } from "@/features/settings/queries";

export default async function RootPage() {
  const preferences = await getPreferences();
  redirect(`/${preferences.defaultView}`);
}
