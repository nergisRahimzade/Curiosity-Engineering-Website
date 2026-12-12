// W3D5-FE: Officer activity creation, editing and saved-record photo uploads.
import ContentPage from "@/components/officer/ContentPage";

export const metadata = { title: "Manage activities", robots: { index: false, follow: false } };

export default function ActivitiesPage({ searchParams }) {
  return <ContentPage kind="activities" searchParams={searchParams} />;
}
