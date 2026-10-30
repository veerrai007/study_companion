'use client'
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { UploadDocumentSchema } from "@/schema/UploadDocumentSchema"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import z from "zod"
import { useState } from "react"
import { toast } from "sonner"

// Max time to poll for processing completion (2 minutes)
const POLL_INTERVAL_MS = 4_000;
const POLL_MAX_ATTEMPTS = 30; // 30 × 4s = 120s = 2 minutes


interface UploadModalProps {
  onUploadSuccess?: (doc: unknown) => void;
  onProcessSuccess?: (doc: unknown) => void;
  text?: string;
  style?: string;
}

export default function UploadModal({ onUploadSuccess, onProcessSuccess, text, style }: UploadModalProps = {}) {

  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof UploadDocumentSchema>>({
    resolver: zodResolver(UploadDocumentSchema),
    defaultValues: {
      topic: "",
      subject: ""
    },
  })

  async function onSubmit(data: z.infer<typeof UploadDocumentSchema>) {

    setOpen(false);
    const formData = new FormData()
    formData.append("title", data.topic)
    formData.append("subject", data.subject)
    formData.append('document', data.document)

    try {
      const uploadToastId = toast.loading("Uploading Document...", { position: "top-right" });

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const result = await res.json() as { success: boolean; message?: string; data?: { _id: string } };

      if (!res.ok || !result?.success) {
        toast.error(result?.message || "Upload Failed", { id: uploadToastId });
        return;
      }

      toast.success(result?.message || "Document Uploaded", { id: uploadToastId });

      if (onUploadSuccess && result.data) {
        onUploadSuccess(result.data);
      }

      // ── Poll for processing status with a hard timeout ─────────────
      const docId = result.data?._id;
      if (docId) {
        const processToastId = toast.loading("Processing Document...", {
          position: "top-right",
          description: "This may take up to 2 minutes for large files.",
        });

        let attempts = 0;

        const pollInterval = setInterval(async () => {
          attempts++;

          // Hard stop after POLL_MAX_ATTEMPTS — never poll forever
          if (attempts > POLL_MAX_ATTEMPTS) {
            clearInterval(pollInterval);
            toast.error("Processing is taking longer than expected.", {
              id: processToastId,
              description: "Please refresh the page to check the document status.",
              duration: 8000,
            });
            return;
          }

          try {
            const statusRes = await fetch(`/api/status?id=${docId}`);
            const statusData = await statusRes.json() as {
              success: boolean;
              data?: {
                status: 'pending' | 'processing' | 'completed' | 'failed';
                isProcessed: boolean;
                processingError?: string;
                document?: unknown;
              };
            };

            const docStatus = statusData?.data?.status;

            if (docStatus === 'completed' && statusData?.data?.isProcessed) {
              clearInterval(pollInterval);
              toast.success("Document Processed Successfully!", {
                id: processToastId,
                duration: 5000,
              });
              if (onProcessSuccess && statusData.data.document) {
                onProcessSuccess(statusData.data.document);
              }
              return;
            }

            if (docStatus === 'failed') {
              clearInterval(pollInterval);
              toast.error("Document Processing Failed", {
                id: processToastId,
                description: statusData?.data?.processingError || "An error occurred while analyzing the document.",
                duration: 8000,
              });
              return;
            }

            // Still 'pending' or 'processing' — keep polling

          } catch {
            clearInterval(pollInterval);
            toast.error("Failed to check processing status.", { id: processToastId });
          }
        }, POLL_INTERVAL_MS);
      }

    } catch {
      toast.error("Error: Bad Request!", { position: "top-right" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <form id="upload-form" onSubmit={form.handleSubmit(onSubmit)}>
        <DialogTrigger asChild>
          <Button onClick={() => setOpen(true)} variant="outline" className={style}>{text}</Button>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Upload A Document</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Controller
              name="topic"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="upload-form-topic">
                    Topic
                  </FieldLabel>
                  <Input
                    {...field}
                    id="upload-form-topic"
                    aria-invalid={fieldState.invalid}
                    placeholder="Enter Topic Name"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="subject"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="upload-form-subject">
                    Subject
                  </FieldLabel>
                  <Input
                    {...field}
                    id="upload-form-subject"
                    aria-invalid={fieldState.invalid}
                    placeholder="Enter Subject Name"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="document"
              control={form.control}
              render={({ field: { onChange, onBlur, name, ref }, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="document">
                    Document
                  </FieldLabel>
                  <Input
                    type="file"
                    id="document"
                    name={name}
                    ref={ref}
                    onBlur={onBlur}
                    onChange={(e) => {
                      const files = e.target.files;
                      onChange(files?.[0]);
                    }}
                    aria-invalid={fieldState.invalid}
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" form="upload-form">Submit</Button>
          </DialogFooter>
        </DialogContent>
      </form>
    </Dialog>
  )
}
