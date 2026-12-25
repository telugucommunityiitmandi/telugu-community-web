import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Notice } from "@/components/ui/Notice";

interface AuthErrorPageProps {
  searchParams: Promise<{ error?: string | string[] }>;
}

async function AuthErrorContent({ searchParams }: AuthErrorPageProps) {
  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const instituteEmailRequired = errorCode === "institute_email_required";

  return (
    <main className="mx-auto grid w-full max-w-4xl gap-7 px-5 py-12 sm:px-8 sm:py-16">
      <PageHeader
        eyebrow="Sign-in"
        title={instituteEmailRequired ? "Use your IIT Mandi account" : "Sign-in could not be completed"}
        description="Access to student and committee features is limited to verified IIT Mandi accounts."
      />
      <Notice tone="error">
        {instituteEmailRequired
          ? "Please sign in with your IIT Mandi email (…@students.iitmandi.ac.in or …@iitmandi.ac.in)"
          : "We could not complete sign-in. Please try again with your IIT Mandi Google account."}
      </Notice>
      <Link className="btn bp w-fit" href="/">
        Back to home
      </Link>
    </main>
  );
}

export default function AuthErrorPage(props: AuthErrorPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
          <PageHeader eyebrow="Sign-in" title="Sign-in could not be completed" />
        </main>
      }
    >
      <AuthErrorContent {...props} />
    </Suspense>
  );
}
