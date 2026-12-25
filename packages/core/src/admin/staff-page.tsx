import type { Admin } from "../server/auth";
import { PageHead, Panel } from "./parts";
import { AddStaff, ChangePassword, RemoveStaff } from "./staff-forms";

export function StaffPage({ staff, admin, records }: { staff: { id: string; email: string }[]; admin: Admin; records: string }) {
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="Staff">Everyone here can see and change all {records}. Give each person their own login.</PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={staff.length === 1 ? "1 login" : `${staff.length} logins`}>
          <ul>{staff.map((s) => <li key={s.id} className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t py-2 first:border-t-0"><span className="font-medium break-all">{s.email}</span>{s.id === admin.id ? <span className="text-base text-muted-foreground">You</span> : <RemoveStaff id={s.id} email={s.email} />}</li>)}</ul>
        </Panel>
        <Panel title="Add a staff login"><AddStaff /></Panel>
        <Panel title="Change your password"><ChangePassword /></Panel>
      </div>
    </div>
  );
}
