import LoadingSpinner from "@/components/ui/loading-spinner";

export default function PageLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-[60svh] w-full items-center justify-center p-8">
      <LoadingSpinner label={label} className="size-10 text-primary" />
    </div>
  );
}
