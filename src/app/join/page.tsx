import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";
import { JoinForm } from "@/components/forms";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Join our community",
  description:
    "New to Terézváros International SDA Church in Budapest? Share your details and we will keep you in touch with church life.",
  path: "/join",
});

export default function JoinPage() {
  return (
    <>
      <PageIntro image="evening-social" kicker="Come as you are"
        title="Join our community"
        lead="Students, working professionals, families: tell us a little about yourself and we will keep you in touch with what is happening at church."
      />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <JoinForm />
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
              <Photo name="evening-social" alt="Young adults from the church gathered for an evening together" fill sizes="(min-width:1024px) 30vw, 100vw" />
            </div>
            <h2 className="mt-8 text-xl">What happens next</h2>
            <p className="mt-2 text-[0.9375rem] text-muted">
              You get a confirmation email, and someone from the church may reach out in the way you prefer. We only use
              your details to stay in touch with you, and you can ask us to delete them at any time.
            </p>
          </aside>
        </Container>
      </section>
    </>
  );
}
