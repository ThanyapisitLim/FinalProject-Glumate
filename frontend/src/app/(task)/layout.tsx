/** Full-screen task pages (record a value, write a message): no tab bar / sidebar. */
export default function TaskLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col bg-surface">{children}</div>;
}
