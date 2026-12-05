export default function PageHeader({ title, description }: { title: string, description: string }) {
  return (
    <section className="bg-primary text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:py-14">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-white/80">{description}</p>
      </div>
    </section>
  );
}