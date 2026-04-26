import { useMemo, useState } from "react";
import { closestCorners, DndContext, type DragEndEvent, DragOverlay, PointerSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { cn } from "@/lib/utils";
import { createJob, deleteJob, listJobs, reorderJobs, type Job, type JobStatus } from "@/services/jobs";

const statuses: Array<{ value: JobStatus; label: string }> = [
  { value: "applied", label: "Applied" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
];

const statusTone: Record<JobStatus, string> = {
  applied: "bg-primary/10 text-foreground",
  interview: "bg-accent/10 text-foreground",
  offer: "bg-success/10 text-foreground",
  rejected: "bg-destructive/10 text-foreground",
};

function sortJobs(items: Job[]) {
  return [...items].sort((a, b) => a.board_position - b.board_position || a.updated_at.localeCompare(b.updated_at));
}

export function JobTracker() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | JobStatus>("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ company_name: "", role: "", location: "", notes: "", status: "applied" as JobStatus });

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => listJobs(),
    enabled: Boolean(user),
  });

  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesSearch = !term || [job.company_name, job.role, job.location ?? "", job.notes ?? ""].join(" ").toLowerCase().includes(term);
      const matchesFilter = filter === "all" || job.status === filter;
      return matchesSearch && matchesFilter;
    });
  }, [filter, jobs, search]);

  const activeJob = jobs.find((job) => job.id === activeJobId) ?? null;

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("You need to sign in before adding a job.");
      if (!form.company_name.trim() || !form.role.trim()) throw new Error("Company and role are required.");
      const nextPosition = jobs.filter((job) => job.status === form.status).length;
      return createJob({ user_id: user.id, ...form, board_position: nextPosition, location: form.location || null, notes: form.notes || null });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      setForm({ company_name: "", role: "", location: "", notes: "", status: "applied" });
      setShowForm(false);
      toast.success("Job saved", { description: "Added to your hiring pipeline." });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save job."),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Job removed");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not remove job."),
  });

  const reorderMutation = useMutation({
    mutationFn: reorderJobs,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update board."),
  });

  const jobsByStatus = useMemo(
    () => Object.fromEntries(statuses.map((status) => [status.value, sortJobs(filteredJobs.filter((job) => job.status === status.value))])) as Record<JobStatus, Job[]>,
    [filteredJobs],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveJobId(null);
    const { active, over } = event;
    if (!over) return;

    const currentJobs = sortJobs([...jobs]);
    const moved = currentJobs.find((job) => job.id === String(active.id));
    if (!moved) return;

    const overId = String(over.id);
    const sourceStatus = moved.status;
    const sourceColumn = sortJobs(currentJobs.filter((job) => job.status === sourceStatus && job.id !== moved.id));

    const targetJob = currentJobs.find((job) => job.id === overId);
    const targetStatus = (statuses.some((status) => status.value === overId) ? overId : targetJob?.status) as JobStatus | undefined;
    if (!targetStatus) return;

    const targetColumnBase = sortJobs(currentJobs.filter((job) => job.status === targetStatus && job.id !== moved.id));
    const targetIndex = statuses.some((status) => status.value === overId) ? targetColumnBase.length : Math.max(targetColumnBase.findIndex((job) => job.id === overId), 0);
    const targetColumn = [...targetColumnBase];
    targetColumn.splice(targetIndex, 0, { ...moved, status: targetStatus });

    const sourceUpdates = sourceColumn.map((job, index) => ({ id: job.id, status: sourceStatus, board_position: index }));
    const targetUpdates = targetColumn.map((job, index) => ({ id: job.id, status: targetStatus, board_position: index }));
    const deduped = Array.from(new Map([...sourceUpdates, ...targetUpdates].map((item) => [item.id, item])).values());

    reorderMutation.mutate(deduped);
  };

  return (
    <div className="space-y-6">
      <section className="glass rounded-[2rem] border border-border/60 p-6 shadow-elevated md:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-primary">Job tracker</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold text-foreground md:text-4xl">Manage your pipeline like a real deal desk</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
              Track every opportunity in a kanban board, filter what matters, and keep notes close to each stage of the process.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-[16rem]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company, role, notes..." className="pl-9" />
            </div>
            <Select value={filter} onValueChange={(value) => setFilter(value as "all" | JobStatus)}>
              <SelectTrigger className="w-[11rem] bg-card/60"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stages</SelectItem>
                {statuses.map((status) => <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" onClick={() => setShowForm((prev) => !prev)}>
              <Plus className="h-4 w-4" />
              Add job
            </Button>
          </div>
        </div>
      </section>

      {showForm ? (
        <section className="glass rounded-[1.75rem] border border-border/60 p-6 shadow-card">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Input placeholder="Company" value={form.company_name} onChange={(event) => setForm((prev) => ({ ...prev, company_name: event.target.value }))} />
            <Input placeholder="Role" value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))} />
            <Input placeholder="Location" value={form.location} onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))} />
            <Select value={form.status} onValueChange={(value) => setForm((prev) => ({ ...prev, status: value as JobStatus }))}>
              <SelectTrigger className="bg-card/60"><SelectValue /></SelectTrigger>
              <SelectContent>{statuses.map((status) => <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Textarea className="mt-4" rows={4} placeholder="Notes, recruiter info, next steps..." value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
          <div className="mt-4 flex justify-end">
            <Button className="gradient-bg rounded-xl text-primary-foreground shadow-elevated" onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Save opportunity
            </Button>
          </div>
        </section>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="glass h-72 animate-pulse rounded-[1.75rem] border border-border/60" />)}</div>
      ) : filteredJobs.length ? (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={(event) => setActiveJobId(String(event.active.id))} onDragEnd={handleDragEnd}>
          <div className="grid gap-4 xl:grid-cols-4">
            {statuses.map((status) => (
              <JobColumn key={status.value} id={status.value} title={status.label} jobs={jobsByStatus[status.value]}>
                {jobsByStatus[status.value].map((job) => (
                  <SortableJobCard key={job.id} job={job} onDelete={() => deleteMutation.mutate(job)} />
                ))}
              </JobColumn>
            ))}
          </div>
          <DragOverlay>
            {activeJob ? <JobCard job={activeJob} dragging /> : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <EmptyState
          icon={Briefcase}
          title="No jobs match your filters"
          description="Add an opportunity or clear your filters to see the full hiring pipeline."
        />
      )}
    </div>
  );
}

function JobColumn({ id, title, jobs, children }: { id: JobStatus; title: string; jobs: Job[]; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section ref={setNodeRef} className={cn("glass min-h-[28rem] rounded-[1.75rem] border border-border/60 p-4 shadow-card transition-colors", isOver && "border-primary/60 bg-primary/5")}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-heading text-xl font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{jobs.length} role{jobs.length === 1 ? "" : "s"}</p>
        </div>
      </div>
      <SortableContext items={jobs.map((job) => job.id)} strategy={rectSortingStrategy}>
        <div className="space-y-3">{children}</div>
      </SortableContext>
    </section>
  );
}

function SortableJobCard({ job, onDelete }: { job: Job; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: job.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <JobCard job={job} dragging={isDragging} onDelete={onDelete} />
    </div>
  );
}

function JobCard({ job, dragging = false, onDelete }: { job: Job; dragging?: boolean; onDelete?: () => void }) {
  return (
    <article className={cn("rounded-[1.4rem] border border-border/60 bg-card/70 p-4 shadow-card backdrop-blur transition-shadow", dragging && "shadow-elevated") }>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-foreground">{job.role}</p>
          <p className="mt-1 text-sm text-muted-foreground">{job.company_name}</p>
        </div>
        <span className={cn("rounded-full border border-border/60 px-2.5 py-1 text-xs font-medium", statusTone[job.status])}>{job.status}</span>
      </div>
      {job.location ? <p className="mt-3 text-sm text-muted-foreground">{job.location}</p> : null}
      {job.notes ? <p className="mt-3 line-clamp-4 text-sm leading-6 text-muted-foreground">{job.notes}</p> : null}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Drag to move</div>
        {onDelete ? (
          <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-destructive" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </article>
  );
}
