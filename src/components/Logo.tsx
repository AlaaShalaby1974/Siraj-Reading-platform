/** Siraj's lantern (from the owner's logo). */
export function Logo({ className = "h-14 w-11" }: { className?: string }) {
  return <img src="/lantern.png" alt="شعار سراج" className={`object-contain ${className}`} />;
}
