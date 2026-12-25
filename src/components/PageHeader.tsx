export default function PageHeader({ title, description }: { title: string, description: string }) {
  return (
    <section className="bg-primary text-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
        <div className="min-w-0">
          <h1 className="break-words font-serif text-2xl font-bold leading-tight [text-wrap:balance] sm:text-3xl lg:text-4xl">{title}</h1>
          <p className="mt-2 max-w-3xl break-words text-sm leading-relaxed text-white/80 sm:text-base">{description}</p>
        </div>
      </div>
    </section>
  );
}
