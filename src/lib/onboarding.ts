export interface PharmacyRequest {
  id: string;
  pharmacy: {
    id: string;
    name: string;
    location: string;
    contactEmail: string;
    contactPhone: string;
    status: string;
    rejectionReason?: string;
  };
  manager: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    status: string;
  };
  /** Name of the plan the client said they expect to move to after the trial. */
  intendedPlan: string | null;
  createdAt: string;
}

/** What the API returns after approving, creating or resending login details. */
export interface CredentialsResult {
  message: string;
  emailSent: boolean;
  /** Only present when the email could not be sent. */
  temporaryPassword?: string;
  pharmacy?: { id: string; name: string; status: string };
}

export const NO_TRIAL_PLAN = 'NO_TRIAL_PLAN';

/** The error code the API sent, for example NO_TRIAL_PLAN. */
export function errorCode(error: unknown): string | undefined {
  const code = (error as { response?: { data?: { code?: string } } })?.response
    ?.data?.code;
  return typeof code === 'string' ? code : undefined;
}
