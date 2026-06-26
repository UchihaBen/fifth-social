import { Navbar } from "@/shared";

export default function MessengerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl p-4">{children}</main>
    </>
  );
}
