import { useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CredentialsResult } from "@/lib/onboarding";

/**
 * Shown when a pharmacy was saved but the email with the login details could not be sent.
 * The super admin can hand the temporary password over another way.
 */
export default function CredentialsNotice({
  result,
  email,
  onClose,
}: {
  result: CredentialsResult | null;
  email?: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!result?.temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(result.temporaryPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* The password is on screen, so it can still be copied by hand. */
    }
  };

  return (
    <Dialog open={!!result} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-foreground">
            <AlertTriangle className="h-5 w-5 text-warning" aria-hidden />
            Saved, but the email did not go out
          </DialogTitle>
          <DialogDescription>{result?.message}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          {email && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Manager email</span>
              <span className="font-medium text-foreground">{email}</span>
            </div>
          )}
          <div>
            <p className="mb-1 text-muted-foreground">Temporary password</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md bg-muted px-3 py-2 font-mono text-sm text-foreground">
                {result?.temporaryPassword}
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={copy}
                aria-label="Copy password"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Share it privately. It is not shown again. Once email is working,
            use Resend login details to send a new one.
          </p>
        </div>

        <Button onClick={onClose}>Done</Button>
      </DialogContent>
    </Dialog>
  );
}
