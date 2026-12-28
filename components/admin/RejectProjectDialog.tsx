"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { REJECTION_NOTE_MAX, REJECTION_REASONS, resolveRejection } from "@/lib/rejection-reasons";

interface RejectProjectDialogProps {
  /** The project being rejected; null keeps the dialog closed. */
  project: { id: string; name: string } | null;
  onClose: () => void;
  onRejected: (projectId: string) => void;
}

export function RejectProjectDialog({ project, onClose, onRejected }: RejectProjectDialogProps) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setCode("");
    setNote("");
  }, [project?.id]);

  const rejection = resolveRejection(code, note);

  const handleReject = async () => {
    if (!project || !rejection) return;
    setSending(true);
    try {
      const response = await fetch("/api/admin?action=approve-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          action: "reject",
          rejectionCode: code,
          rejectionNote: note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to reject project");

      if (data.data?.emailSent) {
        toast.success("Project rejected. Email sent to the owner.");
      } else {
        toast.error("Project rejected, but the email was not sent.");
      }
      onRejected(project.id);
      onClose();
    } catch (error) {
      console.error("Reject error:", error);
      toast.error(error.message || "Failed to reject project");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={!!project} onOpenChange={(open) => { if (!open && !sending) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Reject {project?.name}</DialogTitle>
          <DialogDescription>Pick a reason. The owner gets an email with it.</DialogDescription>
        </DialogHeader>

        <fieldset disabled={sending} className="space-y-2">
          <legend className="sr-only">Reason for rejection</legend>
          {REJECTION_REASONS.map((reason) => (
            <label
              key={reason.code}
              className="flex cursor-pointer items-center gap-3 rounded-[var(--radius)] border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input
                type="radio"
                name="rejection-reason"
                value={reason.code}
                checked={code === reason.code}
                onChange={() => setCode(reason.code)}
                className="accent-primary"
              />
              {reason.label}
            </label>
          ))}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="rejection-note">
            {code === "other" ? "Reason (sent to the owner)" : "Add a note to the email (optional)"}
          </Label>
          <Textarea
            id="rejection-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={REJECTION_NOTE_MAX}
            rows={3}
            disabled={sending}
          />
        </div>

        {rejection && (
          <div className="space-y-1 rounded-[var(--radius)] bg-muted p-3 text-sm">
            <p className="font-medium text-foreground">The owner will read:</p>
            <p className="whitespace-pre-line break-words text-muted-foreground">{rejection.text}</p>
            <p className="text-muted-foreground">
              {rejection.fixable
                ? `The email asks them to fix it and reply${rejection.showBadgeCode ? ", and includes the badge code" : ""}.`
                : "The email says we can't list this project."}
            </p>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={sending}>Cancel</Button>
          <Button variant="destructive" onClick={handleReject} disabled={sending || !rejection}>
            {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reject and send email
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
