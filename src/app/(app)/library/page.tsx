import { UploadIcon } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/common/layout";
import { ImageGallery } from "@/components/images/gallery";
import { UploadDialog } from "@/components/images/upload-dialog";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Image Library" };

export default function LibraryPage() {
  return (
    <>
      <PageHeader title="Image Library"><UploadDialog><Button><UploadIcon /> Upload images</Button></UploadDialog></PageHeader>
      <ImageGallery />
    </>
  );
}
