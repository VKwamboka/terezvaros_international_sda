import { Container, ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="py-24">
      <h1 className="text-4xl">This page doesn&apos;t exist</h1>
      <p className="mt-4 max-w-lg text-lg text-muted">
        It may have moved, or the address may have a typo. The homepage has this week&apos;s programme and upcoming events.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/">Go to the homepage</ButtonLink>
        <ButtonLink href="/visit" variant="secondary">
          Plan your visit
        </ButtonLink>
      </div>
    </Container>
  );
}
