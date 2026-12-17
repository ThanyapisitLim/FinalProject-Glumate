import { redirect } from "next/navigation";

/** "ตั้งค่า" opens on its first sub-page. */
export default async function Page({ params }: PageProps<"/doctor/patients/[id]/settings">) {
  const { id } = await params;
  redirect(`/doctor/patients/${id}/settings/info`);
}
