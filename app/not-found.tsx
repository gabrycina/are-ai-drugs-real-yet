import Link from "next/link";

export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="font-display text-2xl font-medium">Page not found</h1>
      <p className="mt-4"><Link className="link tap" href="/">See all companies</Link></p>
    </div>
  );
}
