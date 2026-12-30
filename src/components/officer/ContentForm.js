// W3D5-FE: Officer add/edit fields, using the same rules as the existing APIs.
"use client";

import FormField from "@/components/FormField";
import ImageUpload from "@/components/ImageUpload";
import { FormProblem, SaveBar } from "@/components/projects/SaveForm";
import { CONTENT_LABELS, isRepeatedPacificTime } from "@/lib/officer-forms";
import { EVENT_TYPE_LABELS } from "@/lib/event-types";
import ProjectVisibility from "./ProjectVisibility";
import useOfficerForm from "./useOfficerForm";

export default function ContentForm({ kind, record, projects }) {
  const form = useOfficerForm(kind, record);
  const { field, saving } = form;
  const noun = CONTENT_LABELS[kind];
  const heading = `${record ? "Edit" : "Add"} ${noun}`;
  return (
    <section aria-labelledby="editor-heading" className="min-w-0">
      <h2 id="editor-heading" className="text-xl font-semibold tracking-tight">{heading}</h2>
      {kind === "projects" && (record
        ? <ProjectVisibility project={{ id: record.id, title: record.title, isPublic: record.isPublic }} />
        : <p className="mt-3 text-sm text-muted">New projects start private. You can publish it once it&apos;s created.</p>)}
      {kind === "activities" && <p className="mt-3 text-sm text-muted">Saved activities appear on the public activities page.</p>}
      {kind === "events" && <p className="mt-3 text-sm text-muted">All times are Pacific (America/Los_Angeles), regardless of your device&apos;s time zone. Saved events appear on the public calendar.</p>}
      {/* POST prevents a pre-hydration submission from putting field text in a URL. */}
      <form method="post" noValidate onSubmit={form.handleSubmit} className="mt-6 space-y-6">
        <FormProblem problem={form.problem} problemRef={form.problemRef} />
        <FormField label="Title" required {...field("title")} />
        {kind === "projects" && <>
          <FormField as="textarea" rows={5} label="Summary" required {...field("summary")} />
          <FormField label="Status" required hint="For example: Planning, Active or Completed." {...field("status")} />
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField label="Start date" type="date" hint="Optional." {...field("startDate")} />
            <FormField label="End date" type="date" hint="Optional." {...field("endDate")} />
          </div>
        </>}
        {kind === "activities" && <>
          <FormField as="textarea" rows={5} label="Description" required {...field("description")} />
          <FormField label="Date" type="date" required {...field("date")} />
        </>}
        {kind === "events" && <>
          <FormField as="select" label="Event type" required {...field("type")} disabled={saving}>
            {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </FormField>
          {["startsAt", "endsAt"].map((name) => (
            <div key={name} className="space-y-3">
              <FormField label={name === "startsAt" ? "Start time" : "End time"} type="datetime-local" required hint="Pacific time. The UTC offset is calculated for this date." {...field(name)} />
              {isRepeatedPacificTime(form.values[name]) && <FormField as="select" label={`${name === "startsAt" ? "Start" : "End"} time occurrence`} hint="This hour happens twice when Pacific clocks move back. Choose which time you mean." {...field(`${name}Occurrence`)} disabled={saving}>
                <option value="">Choose if this hour repeats</option>
                <option value="earlier">First occurrence (daylight time, PDT)</option>
                <option value="later">Second occurrence (standard time, PST)</option>
              </FormField>}
            </div>
          ))}
          <FormField label="Location" hint="Optional." {...field("location")} />
          <FormField as="select" label="Project" hint="Optional. Private project names stay hidden on the public calendar." {...field("projectId")} disabled={saving}>
            <option value="">No linked project</option>
            {/* A historical link can remain unchanged, but can't be newly selected. */}
            {record?.projectId && !projects.some((project) => Number(project.id) === record.projectId) && <option value={record.projectId}>Unavailable project (existing link)</option>}
            {projects.map((project) => <option key={project.id} value={project.id}>{project.title}{project.isPublic ? "" : " (private)"}</option>)}
          </FormField>
        </>}
        <SaveBar label={record ? "Save changes" : `Create ${noun}`} saving={saving} notice={form.notice} />
      </form>

      {kind !== "events" && <section aria-labelledby="photo-heading" className="mt-10 border-t border-line pt-8">
        <h3 id="photo-heading" className="text-lg font-semibold tracking-tight">Photo</h3>
        {record ? <div className="mt-4">
          <p className="mb-5 text-sm text-muted">Photo uploads save separately and keep any text changes in the form above.</p>
          <ImageUpload uploadUrl={`/api/${kind}/${record.id}/image`} currentImageUrl={record.imageUrl} imageAlt={`Photo of ${record.title}`} recordName={noun} />
        </div> : <p className="mt-3 text-sm text-muted">Create the {noun} first, then add a photo here.</p>}
      </section>}
    </section>
  );
}
